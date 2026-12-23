# Conformité au cahier des charges

État du MVP par rapport au cahier des charges v2.0. À relire et à compléter par l'équipe avant la soutenance.

## Exigences fonctionnelles

| ID | Exigence | État | Où |
|---|---|---|---|
| EF01 | Importer un corpus conforme | Fait | Page Job monitor, `src/data_engineering/` |
| EF02 | Nettoyer et dédupliquer | Fait | Page Job monitor (annonces stockées, uniques, doublons, rejets) |
| EF03 | Extraire les compétences | Fait | Page Skill extraction, `src/nlp/` |
| EF04 | Classer une annonce | Fait | Page Classification, `src/machine_learning/` |
| EF05 | Consulter les indicateurs | Fait | Pages Market explorer (Streamlit) et Career Radar (web) (filtre par catégorie, effectifs, source) |
| EF06 | Créer un profil étudiant | Fait | Page Career advisor (formulaire ou texte libre à confirmer) |
| EF07 | Diagnostic de compétences | Fait | Pages Career advisor et Skill Scanner, `src/analysis/skill_gap.py` |
| EF08 | Plan de progression | Fait | `src/agents/roadmap.py`, page Skillverse Map, plan approuvé par l'étudiant |
| EF09 | Orchestrer le workflow | Fait | `src/agents/graph.py`, journal dans `logs/agent_calls.jsonl` |
| EF10 | Vue université | Fait | Pages Market explorer et Faculty, indicateurs agrégés seulement |
| EF11 | Gérer erreurs et manque de données | Fait | Rôle non reconnu, données insuffisantes, modèle absent, LLM indisponible |

## Règles de contrôle des agents

| Règle | Mise en œuvre |
|---|---|
| Un orchestrateur, trois rôles, pas de boucle | Sous-graphes Job Intelligence, Career Diagnosis et Career Planning, appelés dans un ordre fixe |
| Outils des modules | Outils `@tool` dans `src/agents/agent_tools.py` |
| Aucune statistique inventée | Calculs en Python ; une explication du LLM contenant un nombre ou une compétence absents des résultats est rejetée |
| Recommandation traçable | Nombre d'annonces, total, proportion, catégorie, source |
| Validation de l'utilisateur | Le profil lu dans un texte libre est à confirmer ; le plan reste une proposition jusqu'à son approbation |
| Journalisation | Outil, agent, statut et durée de chaque appel, sans le contenu du profil |
| Fournisseur LLM configurable | `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY` dans `.env` ; sans réglage, l'application fonctionne avec des règles |

## Utilisateurs (application web)

| Utilisateur | Accès |
|---|---|
| Visiteur | Pages publiques seulement (indicateurs, carte des domaines). Aucune analyse sans compte |
| Étudiant | Compte personnel, analyse de ses compétences, routes enregistrées, progression, suppression du compte |
| Université | Compte « Faculty » créé par un administrateur : compétences les plus demandées dans les offres de stage comparées aux cours, totaux des étudiants à partir de 3 étudiants par choix |
| Équipe projet | Administration : comptes, modèle, évaluation, journal des agents. L'import du corpus reste dans Streamlit (Job monitor) |

Données personnelles : un pseudonyme, un mot de passe protégé (scrypt) et les routes approuvées. Ni nom, ni email.

## Écarts à expliquer

| Cahier des charges | Projet | Explication |
|---|---|---|
| 4 catégories | 6 catégories (+ Embedded & IoT, Non-IT) | Le corpus contient beaucoup d'offres hors de ces 4 catégories |
| spaCy PhraseMatcher | spaCy, avec repli en Python | Windows bloque spaCy sur certains PC ; aucune différence constatée sur les 560 annonces étiquetées |
| Le LLM coordonne les outils | Ordre fixé dans LangGraph | Le LLM comprend la demande et formule l'explication ; un ordre fixe évite les appels inutiles |
| Annonces d'emploi | Principalement des sujets de PFE | Source unique : pfebooks. À présenter comme une limite |
| Interface Streamlit, FastAPI hors périmètre | Streamlit + application web React/FastAPI | Extension ajoutée après le MVP. Streamlit reste complet ; l'API n'ajoute aucun calcul |

## Évaluation

| Composant | Commande |
|---|---|
| Extraction NLP | `python -m src.nlp.evaluate_extractor` |
| Classification | `python -m src.machine_learning.evaluate` puis `python -m src.machine_learning.evaluate_holdout` |
| Agents | `python -m src.agents.evaluate_agents` |
| Application et modules | `python -m pytest tests -q` |

Le contrôle « grounding » des agents recompte les annonces avec le même extracteur : il vérifie que l'agent
n'altère pas les chiffres, pas que l'extraction est exacte (mesurée séparément par le module NLP).

## Reste à faire par l'équipe

- [ ] **Autorisation de la source** : `src/data_engineering/config/sources.json` indique `confirmed: true`, mais la
      référence est encore « A COMPLETER ». Le scraping sans autorisation explicite est hors périmètre.
- [ ] **Annotation** : le cahier des charges prévoit une annotation par les membres. L'historique Git indique des
      étiquettes produites par un LLM : les faire vérifier par l'équipe, ou le déclarer comme limite.
- [ ] **Scénarios des agents** : les 15 scénarios de `evaluate_agents.py` sont une base. Chaque membre doit relire
      ou remplacer les 3 siens.
- [ ] **Recommandation** : revue qualitative de quelques profils fictifs.
- [ ] **Versions des bibliothèques** : `python -m pip freeze > requirements-lock.txt` sur un PC où les tests passent.
- [ ] **Corpus complet** : refaire les mesures avec `data/raw/skillmap.db`.
- [ ] **Rapport final, présentation et scénario de démonstration.**
