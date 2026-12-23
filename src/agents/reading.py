"""
SKILLMAP TN - Reading of a student's message with fixed rules (English and French)

Each sentence is cut at the words that change its meaning ("know", "never used", "want to
learn", "become"...). A skill takes the meaning of the part where it is written, so a skill
that is unknown or wanted is never read as a skill the student has.
"""

import re
from dataclasses import dataclass, field

from src.agents.roles import ROLES
from src.nlp.skill_extractor import extract_job_skills

MAX_HOURS = 60

_VERB = (r"(?:\s+(?:really|ever|yet|actually|even|been|had|any|too|very|much|to))*"
         r"(?:\s+(?:know|knew|used?|using|work(?:ed|ing)?|have|had|learn(?:ed|t)?|stud(?:y|ied)|master(?:ed)?|understand|good|"
         r"familiar|comfortable|experienced?|cod(?:e|ed)|tried|touch(?:ed)?|connais|sais|ma[iî]trise|utilis[ée]e?|"
         r"travaill[ée]|appris))?(?:\s+(?:at|in|with|on|experience|avec|sur))*")
# The first pattern that matches at a place wins, and consumes its words
_CUES = [
    ("reject", r"\b(?:do|does|would) not (?:want|like|wish)\b(?:\s+to\s+(?:be(?:come)?|work|learn)\b)?|\bno longer\b|\bne veux (?:pas|plus)\b"),
    ("forget", r"\b(?:remove|delete|forget|drop|take (?:out|off)|enl[eè]ve|retire|supprime|oublie)\b"),
    ("unknown", rf"\b(?:do|does|did|have|has|can|am|is|was|are|ai|suis)\s+(?:\w+\s+)?(?:not|never|pas|jamais)\b(?!\s+only){_VERB}"
                rf"|\bne\s+(?:connais|sais|ma[iî]trise|comprends)\s+(?:pas|rien)?|\b(?:never|jamais)\b{_VERB}|\bnot\b(?!\s+only){_VERB}|\bpas\b(?!\s+seulement)"
                r"|\bwithout\b|\bsans\b|\bno\s+(?:experience|knowledge|skills?|idea)\b(?:\s+(?:in|with|of|about))?|\bunfamiliar with\b|\bexcept\b|\bsauf\b"
                r"|\b(?:beginner|weak|bad|new)\s+(?:in|at|to)\b|\b(?:i|je)\s+(?:lack|miss)\b"),
    ("want", r"\b(?:want|like|need|hope|plan|going|love|wish|trying|have|ready)\s+(?:\w+\s+)?to\s+(?:\w+\s+)?(?:learn|improve|study|master|discover|practi[cs]e|know)\b"
             r"|\b(?:learn|learning|studying|discover)\b|\b(?:veux|voudrais|aimerais|dois|souhaite)\s+(?:\w+\s+)?(?:apprendre|ma[iî]triser|d[ée]couvrir)\b|\bapprendre\b"),
    ("goal", r"\b(?:become|becoming|to be an?|work(?:ing)? (?:as|in)|(?:want|like) to (?:do|go|work)|want an?|career|destination|goal|target|dream|"
             r"interested in|switch(?:ing)?(?: to)?|change|prefer|aim(?:ing)?|instead|devenir|objectif|pr[ée]f[èe]re|"
             r"int[ée]ress[ée]e? par|travailler (?:comme|dans|en))\b"),
    ("known", r"\b(?:i|je|we)\s+(?:(?:already|also|really|can|do|just|now|have|ai|d[ée]j[àa])\s+)*(?:know|used?|using|master(?:ed)?|learn(?:ed|t)|work(?:ed)?|"
              r"program|cod(?:e|ed)|studied|understand|built|connais|ma[iî]trise|sais|programme|travaille|appris|utilis[ée])\b"
              r"|\b(?:good|strong|skilled|fluent|experienced?|bon(?:ne)?|exp[ée]rience)\s+(?:at|in|with|en|avec)\b|\b(?:familiar|comfortable)\s+with\b"
              r"|\b(?:know|connais|learned|learnt|appris)\b"),
    ("turn", r"\b(?:but|however|though|mais|par contre)\b"),
]
_CUE = re.compile("|".join(f"(?P<{name}>{pattern})" for name, pattern in _CUES), re.IGNORECASE)

# Words that name a career only when the student talks about a goal
_GOAL_WORDS = {
    "DevOps / Cloud Engineer": r"cloud|ci/cd|infrastructure", "Mobile Developer": r"mobile(?: apps?)?|android|ios",
    "Cybersecurity Analyst": r"security|hacking|s[ée]curit[ée]", "Network & Systems Engineer": r"networks?|networking|r[ée]seaux?",
    "Software Developer": r"software|web(?: development| dev)?|programming|full.?stack|d[ée]veloppement", "Machine Learning Engineer": r"machine learning|\bml\b|\bai\b|\bia\b|deep learning",
    "Embedded & IoT Engineer": r"robotics|robotique|electronics|embarqu[ée]s?",
}

_NUMBERS = {word: i + 1 for i, word in enumerate(
    "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split())}
_NUMBERS |= {"thirty": 30, "forty": 40}
_NUMBER = rf"\d{{1,3}}(?:[.,]\d+)?|{'|'.join(sorted(_NUMBERS, key=len, reverse=True))}"
_HOURS = re.compile(rf"(?<![\w.])({_NUMBER})\s*(?:(?:-|–|to|or|à|ou)\s*(?:{_NUMBER})\s*)?(?:h|hrs?|hours?|heures?)\b"
                    r"(?:\s*(?:of \w+\s*)?(?:a|an|per|each|every|/|par|of)?\s*(day|jour|month|mois)\b)?", re.IGNORECASE)
_BARE = re.compile(rf"(?<![\w.])({_NUMBER})(?![\w]|\s*(?:years?|ans?|months?|mois|%))", re.IGNORECASE)

_RECOMMEND = re.compile(r"\b(?:which|what)\s+(?:\w+\s+)?(?:career|job|role|profession|field)s?\b(?!.*\bneeds?\b)|\bsuits?\s+me\b|\brecommend\b|"
                        r"\bhelp me (?:choose|decide)\b|\bquel(?:le)?\s+(?:m[ée]tier|carri[èe]re)\b", re.IGNORECASE)
_BEGINNER = re.compile(r"\b(?:beginner|d[ée]butante?|from (?:zero|scratch)|no (?:skills?|experience) (?:yet|at all)|nothing yet)\b", re.IGNORECASE)
_NOTHING = re.compile(r"^\W*(?:none|nothing|no|not (?:yet|really)|zero|rien|aucune?)\b", re.IGNORECASE)


@dataclass
class Reading:
    """What one message says. `known`, `unknown`, `wanted` and `forgotten` are skills of the dictionary."""
    known: list = field(default_factory=list)
    unknown: list = field(default_factory=list)
    wanted: list = field(default_factory=list)
    forgotten: list = field(default_factory=list)
    role: str | None = None
    hours: int | None = None
    per_day: bool = False
    out_of_range: bool = False
    beginner: bool = False
    recommend: bool = False
    asks_about: str | None = None                 # role of a question such as "What does a Data Engineer need?"
    source: str = "rules"

    def label(self, skill):
        return next((name for name in ("known", "unknown", "wanted", "forgotten") if skill in getattr(self, name)), None)

    def is_empty(self):
        return not (self.known or self.unknown or self.wanted or self.forgotten or self.role or self.hours or self.out_of_range
                    or self.beginner or self.recommend or self.asks_about)


def mentioned_skills(text):
    # Written as an explicit list, so that short names such as "R" or "C" are accepted
    return extract_job_skills("", f"Compétences et outils : {text}")["skills"]


_SHORT_FORMS = [
    (r"\b(?:can't|cant|cannot)\b", "can not"), (r"\bwon't\b", "will not"),
    (r"\b(do|does|did|have|has|had|is|are|was|would|could|should)n'?t\b", r"\1 not"),
    (r"\bi've\b", "I have"), (r"\bi'm\b", "I am"), (r"\bi'd\b", "I would"), (r"\bn'(?=[aeiouyéh])", "ne "),
]


def plain(text):
    """Same text with simple apostrophes and without contractions."""
    text = text.replace("\u2019", "'")
    for pattern, words in _SHORT_FORMS:
        text = re.sub(pattern, words, text, flags=re.IGNORECASE)
    return text


def _roles_in(text, goal=False):
    """Roles named in the text: [(position of the end, role)]. The names of the roles come first, then the words of a goal."""
    found = [(match.end(), role) for role, (_, names, _) in ROLES.items() for name in [role, *names]
             for match in re.finditer(rf"(?<!\w){re.escape(name)}s?(?!\w)", text, re.IGNORECASE)]
    if not found and goal:
        found = [(match.end(), role) for role, words in _GOAL_WORDS.items() for match in re.finditer(rf"(?<!\w)(?:{words})(?!\w)", text, re.IGNORECASE)]
    return sorted(found)


def without_roles(text):
    """Text without the names of the roles: "DevOps" as a goal is not a declared skill."""
    for role, (_, names, _) in ROLES.items():
        for name in [role, *names]:
            text = re.sub(rf"(?<!\w){re.escape(name)}s?(?!\w)", " ", text, flags=re.IGNORECASE)
    return text


def _parts(sentence):
    """[(meaning, text)] of a sentence. The first part has the meaning "bare" when no word gives one before it."""
    parts, start, meaning = [], 0, "bare"
    for match in _CUE.finditer(sentence):
        parts.append((meaning, sentence[start:match.start()]))
        cue = match.lastgroup
        if cue == "turn":                          # "not SQL but Python"
            cue = "known" if meaning == "unknown" else meaning
        meaning, start = cue, match.end()
    parts.append((meaning, sentence[start:]))
    # "Docker, never used it": the skill comes before the words that explain it
    if len(parts) > 1 and mentioned_skills(parts[0][1]) and not mentioned_skills(parts[1][1]) and parts[1][0] in ("unknown", "known", "wanted", "forget"):
        parts[0] = (parts[1][0], parts[0][1])
    return parts


def read_hours(text, asked=None):
    """(hours a week or None, True when it was given per day)"""
    match = _HOURS.search(text)
    if not match and asked == "hours":
        match = _BARE.search(text)
    if not match:
        return None, False
    raw = match.group(1).lower()
    hours = _NUMBERS.get(raw) or float(raw.replace(",", "."))
    unit = match.group(2) if match.re is _HOURS else None
    if unit and unit.lower() in ("month", "mois"):
        return max(1, round(hours / 4)), False
    per_day = bool(unit)
    return round(hours * 7 if per_day else hours), per_day


def read_message(text, asked=None):
    """Reading of one message. `asked` is the last question: "role", "skills", "hours" or None."""
    text = plain(text)
    reading = Reading()
    goals, named = [], []
    for sentence in re.split(r"(?<=[.!?;])\s+|\n+", text):
        question = sentence.rstrip().endswith("?")
        for meaning, part in _parts(sentence):
            if meaning == "goal":
                roles = _roles_in(part, goal=True)
                goals += roles
                if not roles:                      # "I am interested in Docker"
                    reading.wanted += [skill for skill in mentioned_skills(part) if skill not in reading.wanted]
                continue
            if meaning == "reject":
                continue
            if meaning == "bare":
                if question:
                    named += [("question", role) for _, role in _roles_in(sentence)]
                    continue
                if asked != "skills":
                    named += [("bare", role) for _, role in _roles_in(part, goal=asked == "role")]
                    part = without_roles(part)
                    if asked == "role" and named:
                        continue
            target = {"known": reading.known, "bare": reading.known, "unknown": reading.unknown,
                      "want": reading.wanted, "forget": reading.forgotten}[meaning]
            target += [skill for skill in mentioned_skills(part) if skill not in target]

    # The last career named is the one the student wants: "not data analyst, data engineer"
    bare = [role for kind, role in named if kind == "bare"]
    reading.role = goals[-1][1] if goals else bare[-1] if bare else None
    if not reading.role:
        reading.asks_about = next((role for kind, role in named if kind == "question"), None)
    # In one message, what is known wins over what is wanted, and a "no" wins over both
    reading.wanted = [s for s in reading.wanted if s not in reading.known and s not in reading.unknown]
    reading.known = [s for s in reading.known if s not in reading.unknown and s not in reading.forgotten]

    hours, reading.per_day = read_hours(text, asked)
    if hours is not None:
        if 1 <= hours <= MAX_HOURS:
            reading.hours = hours
        else:
            reading.out_of_range = True
    nothing = not (reading.known or reading.unknown or reading.wanted)
    reading.beginner = nothing and bool(_BEGINNER.search(text) or (asked == "skills" and _NOTHING.search(text)))
    reading.recommend = bool(_RECOMMEND.search(text)) and not reading.role
    return reading
