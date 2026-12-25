# SKILLMAP TN

SKILLMAP TN helps students see which skills they miss for the career they want. It analyzes real job and
internship offers in Tunisia, compares them with the skills of the student and proposes a learning route.

![Home page of SKILLMAP TN](docs/images/home.jpg)

Master 2 Data Science team project, FSEG Tunis, 2026.

## What it does

- **Analyzes the offers:** 725 offers cleaned, classified and searched for skills.
- **Talks with the student:** Mappy, the career coach, collects the skills, the career goal and the time available.
- **Finds the skill gap:** each missing skill comes with its evidence, such as "Power BI, in 19 of 37 offers".
- **Builds a learning route:** ordered steps and weeks. The student can change it before approving it.
- **Helps the faculty:** the courses are compared with the skills most requested in internship offers.

All the figures come from Python code that counts the offers, never from the LLM.

![Conversation with Mappy in the Skill Scanner](docs/images/skill_scanner.jpg)

## Quick start

Python 3.11 or 3.12, from the root of the repository (Windows PowerShell):

```powershell
python -m venv .venv311
.\.venv311\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m src.machine_learning.train --model linear_svm --with-test
```

The training step is required once: the model file is not stored in Git.

### Web application (main interface)

```powershell
python -m src.api
```

Then open http://localhost:8000. No other installation is needed.

| Page | Content | Access |
|---|---|---|
| Overview | 3D city of the professions, market overview, next step | Everyone |
| Career Radar | Most requested skills by field or profession | Everyone |
| Skillverse Map | Skills by profession; the personal route needs an account | Everyone |
| Skill Scanner | Conversation with Mappy or form, profile and diagnosis | Student, administrator |
| My Journey | Saved routes, learned skills, achievements | Student |
| My Courses | Most requested skills in internship offers, compared with the courses | Faculty |
| Administration | Accounts, group totals, model and agent journal | Administrator |

Students create their own account. To create the first administrator, run `python -m src.api.create_admin`.
The administrator then creates the faculty accounts. See [`web/README.md`](web/README.md) to change the pages.

### Streamlit application (technical pages)

```powershell
python -m streamlit run app/main.py
```

Then open http://localhost:8501.

| Page | Content |
|---|---|
| Career advisor | Student profile, diagnosis and route approved by the student |
| Market explorer | University view: job categories and most requested skills |
| Skill extraction | Skills of a job offer, with the evidence |
| Classification | Classifier demo and evaluation |
| Job monitor | Collection, import and export of offers |

## How it works

![Architecture](docs/images/diagram_architecture.png)

An orchestrator calls three agents in a fixed order. There is no autonomous loop.

| Agent | Question | Tools |
|---|---|---|
| Job Intelligence | What does the market ask for? | `get_job_data`, `classify_jobs`, `extract_job_skills`, `analyze_market` |
| Career Diagnosis | Which skills are missing? | `calculate_skill_gap` |
| Career Planning | In which order, and how long? | Uses the results of the two others |

The workflow stops and says so when the career is not supported or when there are not enough offers.
The LLM is optional. It reads the message of the student and words the explanation. A text with a figure or a skill
that is not in the results is rejected.

More diagrams: [use cases](docs/images/diagram_use_cases.png), [sequence](docs/images/diagram_sequence.png),
[accounts database](docs/images/diagram_database_accounts.png), [offers database](docs/images/diagram_database_offers.png).

## Results

| Module | Test | Result |
|---|---|---|
| Classification (Linear SVM, 6 categories) | 100 offers never seen in training | Accuracy 0.82, Macro F1 0.76 |
| Skill extraction | 30 annotated offers, first measurement | F1 88.0% |
| Agents | 15 scenarios | 15 succeeded |

The final model is then trained on all 560 labelled offers. The scores above come from the version trained on 460.

## Data

The application uses the first available source, and the page always shows which one:

1. The SQLite database
2. The exported CSV files
3. `data/processed/combined_jobs.csv`: 725 offers, shared by the team outside Git
4. The 560 labelled offers stored in Git

To collect or import offers, see [`src/data_engineering/README.md`](src/data_engineering/README.md).

## Limits

- Most offers are final-year internship subjects from one source. They do not represent the whole Tunisian market.
- The categories of the 560 labelled offers were produced by an LLM.
- Two categories have fewer than 10 test offers, so their scores are unstable.
- A learning route is a proposal. It does not guarantee a job.

## Privacy

An account has only a username and a protected password: no real name and no email. Administrators cannot open the
route of a student. The faculty sees group totals only, from 3 students for each choice.

## Optional settings

Copy `.env.example` to `.env` (never commit `.env`).

- **LLM:** set `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY` for any provider with an OpenAI-compatible API.
  Without them, the application uses fixed rules.
- **spaCy blocked by Windows:** set `SKILLMAP_USE_SPACY=0`. The search gives the same results.

## Tests

```powershell
python -m pytest tests -q
python -m src.agents.evaluate_agents
```

## Project structure

| Folder | Content |
|---|---|
| `src/data_engineering/` | Collection, cleaning, duplicates, SQLite |
| `src/nlp/` | Skill extraction and taxonomy |
| `src/machine_learning/` | Training, evaluation and classifier |
| `src/analysis/` | Market demand and skill gap |
| `src/agents/` | LangGraph workflow, conversation, learning route, LLM |
| `src/api/` | FastAPI, accounts and the built web application |
| `web/` | Source of the React application |
| `app/` | Streamlit application |
| `tests/` | Automated tests |

## Technologies

- **Data and AI:** Python, Pandas, NumPy, scikit-learn, spaCy, LangGraph
- **Web:** FastAPI, SQLite, React, Vite, Three.js, Streamlit, Plotly

## Team

| Member | Module |
|---|---|
| Ahlem Ben Abdallah | Agentic AI, integration and web application |
| Rayen Ouerteni | Data Engineering |
| Fatma Hmissi | NLP and skill extraction |
| Adem Fathalli | Machine Learning |
| Doua Ghidaoui | Market analysis and skill gap |

The team used CRISP-DM for the Data Science work and Scrum for its organization.

## Documentation

- [Architecture](docs/architecture.md)
- [Data dictionary](docs/data_dictionary.md)
- [Integration guide](docs/integration_guide.md)
- [Compliance with the specification (French)](docs/conformite_cahier_des_charges.md)
- [Skill gap method (French)](docs/methodologie_skill_gap.md)
- Modules: [data](src/data_engineering/README.md), [skill extraction](src/nlp/README.md),
  [classification](src/machine_learning/README.md), [agents](src/agents/README.md), [web](web/README.md)
