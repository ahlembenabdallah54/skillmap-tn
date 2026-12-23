# SKILLMAP TN

Agentic AI platform for job market analysis,
skill gap identification and personalized
career roadmaps in Tunisia.

## Objectives

- Analyze Tunisian job market data
- Extract demanded skills from job offers
- Classify professional profiles
- Identify students' skill gaps
- Generate personalized career roadmaps
- Use Agentic AI to orchestrate the analysis

## Technologies

- Python
- Streamlit
- Pandas & NumPy
- Scikit-learn
- spaCy
- LangGraph
- SQLite
- Plotly

## Team
Ahlem Ben Abdallah
Adem fathalli
Doua Ghidaoui
Fatma Hmissi 
Rayen Ouerteni

## Quick start

Python 3.11 or 3.12, from the root of the repository (Windows PowerShell):

```powershell
python -m venv .venv311
.\.venv311\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m src.machine_learning.train --model linear_svm --with-test
python -m streamlit run app/main.py
```

The training step is required once: the model file is not stored in Git.

| Page | Content |
|---|---|
| Career advisor | Student profile, diagnosis and roadmap approved by the student |
| Market explorer | University view: job categories and most demanded skills |
| Skill extraction | Skills of a job offer, with the evidence (NLP module) |
| Classification | Classifier demo and evaluation (Machine Learning module) |
| Job monitor | Collection, import and export of offers (Data Engineering module) |

## Web application (React)

The Skillverse, our main interface, uses the same Python code through a small API. It needs no other installation:

```powershell
python -m src.api
```

Then open http://localhost:8000.

| Page | Content |
|---|---|
| Overview | Interactive 3D city of the professions, market overview, next step |
| Career Radar | Most requested skills by field or profession |
| Skill Scanner | Conversation with Mappy or form, student profile and diagnosis |
| Skillverse Map | The roadmap as a metro line, approved by the student |
| My Journey | Saved routes, learned skills, achievements |
| My Courses (faculty) | Most requested skills in the internship offers, compared with the courses |
| Administration | Accounts, group totals, model and agent journal |

To open the administration, first run
`python -m src.api.create_admin`. See [`web/README.md`](web/README.md) for the accounts and to change the pages.

## Optional settings

Copy `.env.example` to `.env` (never commit `.env`).

- **LLM:** set `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY` for any provider with an OpenAI-compatible API.
  Without them, the application uses fixed rules. All the figures come from Python code in both cases.
- **spaCy blocked by Windows:** set `SKILLMAP_USE_SPACY=0`. The search gives the same results.

Run the tests with `python -m pytest tests -q`.

## Data

The application uses the first available source: the SQLite database, then the exported CSV files,
then `data/processed/combined_jobs.csv` (725 offers, shared by the team outside Git),
then the 560 labelled offers stored in Git. The page always shows which one is used.
To collect or import offers, see [`src/data_engineering/README.md`](src/data_engineering/README.md).

## Documentation

- [Compliance with the specification (French)](docs/conformite_cahier_des_charges.md)
- [Architecture](docs/architecture.md)
- [Agent workflow](src/agents/README.md)
- [Classification](src/machine_learning/README.md)
- [Skill extraction](src/nlp/README.md)
- [Skill gap method (French)](docs/methodologie_skill_gap.md)
