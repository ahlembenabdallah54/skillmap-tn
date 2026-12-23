"""
skill_extractor.py - Etape 5 : extraction de competences (Member 2).

Extraction en 2 passes, avec PREUVE pour chaque competence :
  Passe 1 : liste explicite ("Competences et outils : Python, Docker, ...") -> haute precision.
  Passe 2 : PhraseMatcher spaCy sur le reste du texte (missions, profil, sujet, titre) pour rattraper
            les competences non listees.

Regles anti faux-positifs (voir skills_taxonomy.json, champ `scope`) :
  - list_only : sigles ambigus (R, C, Go, SD...) acceptes seulement dans une liste de competences ;
  - no_sujet  : ignores dans la section "Le sujet" (ex. "IAM" = specialite du cabinet, pas du stage) ;
  - si une competence est strictement contenue dans une plus longue d'une AUTRE competence
    ("SQL" dans "SQL Server"), la plus courte est ecartee.
Rien n'est devine : une competence n'est retournee que si un alias figure dans le texte.

Sortie principale : extract_job_skills(title, description) -> dict
Compatibilite    : extract_skills(text, with_evidence=False), meme signature que src/nlp/skills_extractor.py.
"""
from __future__ import annotations
import logging
import os
import re
from functools import lru_cache

from .preprocessing import (find_skills_lines, flatten, fold, normalize_text, section_of,
                            split_items, split_sections, tokenize)
from .skill_normalizer import alias_key, load_taxonomy

_SECTION_RANK = {"missions": 0, "profil": 1, "texte": 2, "sujet": 3, "titre": 4}
_CONTEXT = 40  # caracteres de contexte autour de la preuve


class _PhraseIndex:
    """Recherche de suites de tokens en Python pur : memes resultats que le PhraseMatcher de spaCy."""

    def __init__(self):
        self.by_first = {}                    # premier token -> {(tokens, competence)}

    def add(self, name, token_lists):
        for tokens in token_lists:
            if tokens:
                self.by_first.setdefault(tokens[0], set()).add((tuple(tokens), name))

    def __call__(self, words):
        for i, word in enumerate(words):
            for tokens, name in self.by_first.get(word, ()):
                if tuple(words[i:i + len(tokens)]) == tokens:
                    yield name, i, i + len(tokens)


class _Engine:
    """Moteur de repli, sans spaCy : certains PC Windows bloquent les DLL de spaCy."""

    def __init__(self):
        self.ci = _PhraseIndex()              # insensible a la casse
        self.cs = _PhraseIndex()              # sensible a la casse
        tax = load_taxonomy()
        self.meta = {}
        for s in tax["skills"]:
            self.meta[s["name"]] = {"category": s["category"], "scope": s.get("scope", "any"),
                                    "it": tax["categories"][s["category"]]["it"]}
            self._add(self.ci, s["name"], [alias_key(a).split() for a in s["aliases"]])
            self._add(self.cs, s["name"], [self._tokens(fold(a)) for a in s["case_sensitive_aliases"]])

    @staticmethod
    def _tokens(text):
        return [text[a:b] for a, b in tokenize(text)]

    def _add(self, matcher, name, token_lists):
        matcher.add(name, token_lists)

    def _matches(self, words):
        yield from self.ci([w.lower() for w in words])
        yield from self.cs(words)

    def find(self, text):
        """[(competence, debut, fin)] en offsets de `text`."""
        folded = fold(text)
        spans = tokenize(folded)
        if not spans:
            return []
        found = {(name, spans[a][0], spans[b - 1][1])
                 for name, a, b in self._matches([folded[a:b] for a, b in spans])}
        return sorted(found, key=lambda m: (m[1], m[2]))


class _SpacyEngine(_Engine):
    """Meme recherche avec le PhraseMatcher de spaCy (moteur par defaut)."""

    def __init__(self):
        import spacy
        from spacy.matcher import PhraseMatcher
        from spacy.tokens import Doc

        self.Doc = Doc
        self.vocab = spacy.blank("fr").vocab  # pas de modele a telecharger
        super().__init__()
        self.ci, py_ci = PhraseMatcher(self.vocab, attr="LOWER"), self.ci
        self.cs, py_cs = PhraseMatcher(self.vocab, attr="ORTH"), self.cs
        for matcher, index in ((self.ci, py_ci), (self.cs, py_cs)):
            for phrases in index.by_first.values():
                for tokens, name in phrases:
                    matcher.add(name, [Doc(self.vocab, words=list(tokens))])

    def _matches(self, words):
        doc = self.Doc(self.vocab, words=words)
        for matcher in (self.ci, self.cs):
            for mid, a, b in matcher(doc):
                yield self.vocab.strings[mid], a, b


@lru_cache(maxsize=1)
def _engine() -> _Engine:
    """spaCy PhraseMatcher ; repli en Python pur (memes resultats) si spaCy ne se charge pas."""
    if os.getenv("SKILLMAP_USE_SPACY") == "0":
        return _Engine()
    try:
        return _SpacyEngine()
    except Exception as erreur:   # DLL bloquee : ImportError, puis KeyError aux essais suivants
        logging.getLogger(__name__).warning(
            "spaCy indisponible (%s) : recherche en Python pur. Mettre SKILLMAP_USE_SPACY=0 dans .env "
            "pour ne plus essayer de le charger.", type(erreur).__name__)
        return _Engine()


def engine_name() -> str:
    return "spaCy PhraseMatcher" if isinstance(_engine(), _SpacyEngine) else "Python"


def _in_spans(pos, spans):
    return any(s <= pos < e for s, e in spans)


def _drop_contained(matches):
    """Ecarte une competence strictement contenue dans une plus longue d'une AUTRE competence."""
    kept = []
    for n, s, e in matches:
        inner = any(n2 != n and s2 <= s and e <= e2 and (e2 - s2) > (e - s) for n2, s2, e2 in matches)
        if not inner:
            kept.append((n, s, e))
    return kept

_DEGREE_RE = re.compile(r"(?i)\b(bac\s*\+\s*\d|master|mast[eè]re|m2|ing[ée]nieur|licence|cycle|[ée]l[eè]ve|[ée]tudiant|formation|sp[ée]cialit[ée])\b")
_SKILL_CUE_RE = re.compile(r"(?i)connaissance|ma[iî]trise|exp[ée]rience|comp[ée]tence|outil|technolog|stack|plus")


def _is_degree_context(norm, start):
    """Vrai si la competence apparait dans un intitule de diplome ('Bac+5 en Data Science, BI')."""
    i = norm.rfind(" . ", 0, start)
    seg = max(i + 3 if i != -1 else 0, norm.rfind("\n", 0, start) + 1, start - 70)
    window = norm[seg:start]
    last = None
    for m in _DEGREE_RE.finditer(window):
        last = m
    return bool(last) and not _SKILL_CUE_RE.search(window[last.end():])

def _scope_ok(scope, in_list, section):
    if scope == "list_only":
        return in_list
    if scope == "no_sujet":
        return in_list or section != "sujet"
    return True


def extract_job_skills(title="", description="") -> dict:
    """Extrait les competences d'une annonce.

    Retourne {
      skills: [noms canoniques],
      evidence: [{skill, category, matched, source(liste|texte|titre), section, context}],
      skills_line: texte de la liste explicite, unmapped_listed: items listes mais absents de la taxonomie,
      has_skills: bool, is_it: bool }
    """
    eng = _engine()
    norm = normalize_text(description)
    tnorm = normalize_text(title)
    sections = split_sections(norm) if norm else []
    list_spans = find_skills_lines(norm)

    cands = []   # (source_rank, section_rank, start, evidence_dict)
    kept_desc = []
    for n, s, e in eng.find(norm) if norm else []:
        section = section_of(s, sections)
        in_list = _in_spans(s, list_spans)
        if _scope_ok(eng.meta[n]["scope"], in_list, section) and not (
                not in_list and section == "profil" and _is_degree_context(norm, s)):
            kept_desc.append((n, s, e, in_list, section))
    survivors = set(_drop_contained([(n, s, e) for n, s, e, _, _ in kept_desc]))
    for n, s, e, in_list, section in kept_desc:
        if (n, s, e) not in survivors:
            continue
        ctx = flatten(norm[max(0, s - _CONTEXT):e + _CONTEXT])
        ev = {"skill": n, "category": eng.meta[n]["category"], "matched": norm[s:e],
              "source": "liste" if in_list else "texte", "section": "liste" if in_list else section,
              "context": ctx}
        cands.append((0 if in_list else 1, _SECTION_RANK.get(section, 2), s, ev))

    title_matches = [(n, s, e) for n, s, e in (eng.find(tnorm) if tnorm else [])
                     if _scope_ok(eng.meta[n]["scope"], False, "titre") and eng.meta[n]["scope"] != "list_only"]
    for n, s, e in _drop_contained(title_matches):
        ev = {"skill": n, "category": eng.meta[n]["category"], "matched": tnorm[s:e],
              "source": "titre", "section": "titre", "context": tnorm}
        cands.append((2, 4, s, ev))

    cands.sort(key=lambda c: (c[0], c[1], c[2]))
    best = {}
    for _, _, _, ev in cands:
        best.setdefault(ev["skill"], ev)
    evidence = list(best.values())
    skills = [ev["skill"] for ev in evidence]

    # items de la liste explicite qui ne correspondent a aucune competence connue
    matched_starts = [s for n, s, e, in_list, _ in kept_desc if in_list and (n, s, e) in survivors]
    unmapped = []
    for a, b, txt in split_items(norm, list_spans):
        t = txt.strip(" .;:-")
        if 2 <= len(t) <= 45 and not any(a <= p < b for p in matched_starts) and t not in unmapped:
            unmapped.append(t)

    return {
        "skills": skills,
        "evidence": evidence,
        "skills_line": " | ".join(flatten(norm[s:e]) for s, e in list_spans),
        "unmapped_listed": unmapped,
        "has_skills": bool(skills),
        "is_it": any(eng.meta[n]["it"] for n in skills),
    }


def extract_skills(text: str, with_evidence: bool = False):
    """Compatible avec src/nlp/skills_extractor.extract_skills (liste de noms, ou dicts avec preuve)."""
    if not text:
        return []
    res = extract_job_skills("", text)
    if with_evidence:
        return [{"skill": e["skill"], "category": e["category"], "matched": e["matched"]}
                for e in res["evidence"]]
    return res["skills"]