# SKILLMAP TN — Team Integration Guide

## 1. Purpose

This guide defines how the five team members collaborate, organize their code, exchange data, and integrate their contributions into the SKILLMAP TN project.

The objective is to develop one coherent application through independent but connected modules.

**Important principles:**
- Each member is responsible for one main module.
- All members must follow the shared project architecture and data contracts.
- Modules must be testable independently.
- Integration must happen progressively, not only at the end.
- The team must maintain one unified application.

## 2. Team Responsibilities

| Member | Responsibility | Main folder |
|---|---|---|
| Member 1 | Data Engineering | `src/data_engineering/` |
| Member 2 | NLP & Skill Extraction | `src/nlp/` |
| Member 3 | Machine Learning | `src/machine_learning/` |
| Member 4 | Market Analysis & Skill Gap | `src/analysis/` |
| Member 5 | Agentic AI & LangGraph | `src/agents/` |

### Member 1 — Data Engineering

**Responsibilities:**
- Collect job offers from authorized sources.
- Clean and normalize job descriptions.
- Validate required fields.
- Remove duplicate offers.
- Prepare the dataset for downstream processing.

**Expected output:**
`data/processed/cleaned_jobs.csv`

### Member 2 — NLP & Skill Extraction

**Responsibilities:**
- Preprocess job descriptions.
- Perform text cleaning, tokenization, and lemmatization where appropriate.
- Identify technical skills using dictionaries, matching techniques, and NLP.
- Handle French and English skill variations and synonyms.
- Normalize extracted skills into canonical names.
- Preserve evidence supporting extracted skills.

**Expected output:**
`data/processed/jobs_with_skills.csv`

### Member 3 — Machine Learning

**Responsibilities:**
- Prepare and inspect the classification dataset.
- Define and validate the six job categories.
- Train and evaluate suitable classification models.
- Compare model performance.
- Save the selected model and evaluation results.

**Expected categories:**
1. Data & BI
2. Software Development
3. Systems & Networks
4. Cloud / DevOps / Cybersecurity
5. Embedded & IoT
6. Non-IT

**Expected output:**
A classified dataset containing a `predicted_category` field, together with model evaluation results.

### Member 4 — Market Analysis & Skill Gap

**Responsibilities:**
- Calculate technical skill demand from the processed dataset.
- Analyze the distribution of job categories.
- Identify the most demanded skills.
- Compare student-declared skills with the requirements of a selected target profile.
- Calculate skill gaps and generate data-based recommendations.

**Expected output:**
Structured market analysis and skill-gap results that can be consumed by the application and agent workflow.

### Member 5 — Agentic AI & LangGraph

**Responsibilities:**
- Design the LangGraph workflow.
- Integrate the Python functions developed by the other members as tools.
- Coordinate the execution of the analysis workflow.
- Generate explanations based on calculated results.
- Produce a personalized career development roadmap.

**Expected output:**
An integrated agent workflow that calls the existing project tools and returns structured results.

**Important:** The agent must not invent skill frequencies, classification metrics, or skill-gap scores. These values must come from deterministic Python functions.

## 3. Shared Data Workflow

The project follows this general processing sequence:

```text
Authorized Job Sources
        |
        v
Member 1: Data Engineering
        |
        v
cleaned_jobs.csv
        |
        v
Member 2: NLP & Skill Extraction
        |
        v
jobs_with_skills.csv
        |
        v
Member 3: Machine Learning
        |
        v
Classified Job Offers
        |
        v
Member 4: Market Analysis & Skill Gap
        |
        v
Market Insights + Skill Gap Results
        |
        v
Member 5: Agentic AI & LangGraph
        |
        v
Personalized Career Roadmap
        |
        v
Unified Streamlit Application
```

This is the logical workflow. Some operations may run independently when their inputs are available, but all modules must respect the shared data contracts.

## 4. Shared Dataset Contracts

All members must use consistent column names and data formats.

### 4.1 Cleaned Job Offers

**Produced by:** Member 1

**File:** `data/processed/cleaned_jobs.csv`

| Column | Description |
|---|---|
| `job_id` | Unique identifier for the offer |
| `source` | Source of the offer |
| `source_url` | Original offer URL, when available and permitted |
| `title` | Job title |
| `description` | Cleaned job description |
| `location` | Job location |
| `posted_date` | Publication date, when reliable |

### 4.2 Job Offers with Extracted Skills

**Produced by:** Member 2

**File:** `data/processed/jobs_with_skills.csv`

Contains the cleaned job fields and:

| Column | Description |
|---|---|
| `skills` | Extracted and normalized technical skills |

The `skills` field must use a consistent representation, preferably a JSON-style list of canonical skill names.

### 4.3 Classified Job Offers

**Produced by:** Member 3

Contains the previous dataset fields and:

| Column | Description |
|---|---|
| `predicted_category` | Predicted professional category |

Model evaluation results must be stored separately from the job dataset.

### 4.4 Analysis Results

**Produced by:** Member 4

The analysis module must expose structured results for:
- Skill frequencies and demand.
- Job category distributions.
- Market insights.
- Student skill-gap calculations.
- Recommendations supported by the analysis.

The exact output schema must be agreed upon before integration.

## 5. Module Development Rules

Every member must:

1. Work inside their assigned module folder.
2. Keep functions focused and reusable.
3. Avoid hardcoding local file paths.
4. Document important functions and expected inputs/outputs.
5. Handle missing or invalid data.
6. Add tests for important processing logic.
7. Avoid modifying another member's module without coordination.
8. Communicate changes to shared data contracts before implementing them.

### Suggested module structure

```text
src/
├── data_engineering/
│   ├── __init__.py
│   ├── collector.py
│   ├── cleaner.py
│   ├── validator.py
│   └── deduplicator.py
│
├── nlp/
│   ├── __init__.py
│   ├── preprocessing.py
│   ├── skill_extractor.py
│   └── skill_normalizer.py
│
├── machine_learning/
│   ├── __init__.py
│   ├── preprocessing.py
│   ├── classifier.py
│   └── evaluation.py
│
├── analysis/
│   ├── __init__.py
│   ├── market_analysis.py
│   └── skill_gap.py
│
└── agents/
    ├── __init__.py
    ├── graph.py
    └── tools.py
```

This is a suggested structure. Members may adapt filenames as implementation becomes clearer, while keeping the main module responsibilities stable.

## 6. Git Collaboration Workflow

### 6.1 Main branches

- `main`: stable project version.
- `chore/shared-project-structure-from-main`: shared integration branch for the current development phase.
- Feature branches: temporary branches for individual tasks.

Do not push experimental work directly to `main`.

### 6.2 Create a feature branch

Before starting a new task, synchronize your local integration branch:

```bash
git checkout chore/shared-project-structure-from-main
git pull origin chore/shared-project-structure-from-main
```

Create a branch for your task:

```bash
git checkout -b feat/member-2-skill-extraction
```

Replace the branch name with one matching your member number and task.

### 6.3 Commit your work

Review your changes:

```bash
git status
git diff
```

Stage and commit:

```bash
git add .
git commit -m "feat(nlp): implement skill extraction"
```

### 6.4 Push your feature branch

```bash
git push -u origin feat/member-2-skill-extraction
```

### 6.5 Open a Pull Request

Open a Pull Request on GitHub targeting:

`chore/shared-project-structure-from-main`

Before merging:
- Verify the changes are related to the task.
- Check that no secrets or unnecessary files are included.
- Run relevant tests.
- Resolve merge conflicts with the responsible members.
- Request a review from the team.

Only approved and tested changes should be integrated.

## 7. Commit Message Convention

Use the following prefixes:

| Prefix | Purpose | Example |
|---|---|---|
| `feat` | New functionality | `feat(nlp): add skill extraction` |
| `fix` | Bug fix | `fix(data): handle missing descriptions` |
| `docs` | Documentation | `docs: update integration guide` |
| `refactor` | Code restructuring | `refactor(analysis): simplify gap calculation` |
| `test` | Tests | `test(ml): add classifier tests` |
| `chore` | Project maintenance | `chore: update dependencies` |

Keep commit messages short, descriptive, and written in English.

## 8. Testing and Integration

Each member must test their module before requesting integration.

Recommended test location:

```text
tests/
├── test_data_engineering.py
├── test_nlp.py
├── test_machine_learning.py
├── test_analysis.py
└── test_agents.py
```

The team should progressively verify:

1. Data Engineering produces valid cleaned records.
2. NLP processes those records and extracts skills.
3. Machine Learning classifies job offers.
4. Analysis calculates market demand and skill gaps.
5. LangGraph orchestrates the existing functions correctly.
6. Streamlit displays the integrated results.

Use the actual available dataset for validation. Do not create fabricated results to demonstrate successful analysis.

## 9. Application Integration

The team will develop one unified Streamlit application.

- Each member provides reusable Python functions.
- The application imports those functions instead of duplicating their logic.
- Streamlit pages should be coordinated through the shared `app/` directory.
- Shared configuration and data paths should be centralized.
- The agent workflow should call existing Python functions through clearly defined tools.

Avoid building separate, disconnected applications for each member.

## 10. Data and Security Rules

- Use only authorized data sources.
- Respect source terms and applicable restrictions.
- Do not commit `.env` files, API keys, passwords, or private credentials.
- Do not commit virtual environments or temporary files.
- Keep raw and processed datasets out of Git unless the team explicitly agrees that a particular small, permitted sample should be version-controlled.
- Use `.gitkeep` files to preserve empty data directories.
- Document dataset limitations and missing information honestly.

## 11. Team Integration Checklist

Before considering a module ready for integration:

- [ ] The assigned functionality is implemented.
- [ ] Inputs and outputs follow the agreed contracts.
- [ ] Important functions are reusable and documented.
- [ ] Relevant tests have been executed.
- [ ] No secrets or unnecessary files are included.
- [ ] Changes have been committed to a feature branch.
- [ ] A Pull Request has been opened.
- [ ] The module has been reviewed and integrated.
- [ ] The integrated workflow has been tested.

## 12. Final Principle

SKILLMAP TN is one collaborative project, not five independent projects.

Every member must understand how their contribution connects to the complete workflow. Consistent interfaces, regular communication, tested modules, and progressive integration are essential to delivering a functional MVP within the available time.