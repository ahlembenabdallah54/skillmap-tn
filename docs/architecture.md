# SKILLMAP TN — System Architecture

## 1. Project Overview

SKILLMAP TN is an Agentic AI platform designed to analyze the Tunisian IT job market, extract demanded technical skills, classify professional profiles, identify student skill gaps, and generate personalized career roadmaps.

The system follows a modular architecture composed of five technical modules coordinated through a shared workflow.

## 2. System Modules

### Module 1 — Data Engineering
- Collect job offers from authorized sources.
- Clean, validate, normalize, and deduplicate job records.
- Prepare the dataset for downstream processing.

**Output:** `cleaned_jobs.csv`

### Module 2 — NLP & Skill Extraction
- Preprocess job descriptions.
- Extract technical skills using NLP techniques and skill dictionaries.
- Normalize synonyms and variations.
- Preserve evidence supporting extracted skills.

**Input:** `cleaned_jobs.csv`

**Output:** `jobs_with_skills.csv`

### Module 3 — Machine Learning
- Prepare and validate labeled data.
- Train and evaluate classification models.
- Classify job offers into six categories:
  1. Data & BI
  2. Software Development
  3. Systems & Networks
  4. Cloud / DevOps / Cybersecurity
  5. Embedded & IoT
  6. Non-IT

**Output:** Classified job dataset and model evaluation results.

### Module 4 — Market Analysis & Skill Gap
- Calculate skill demand from the collected dataset.
- Analyze market trends and demanded competencies.
- Compare student-declared skills with target-job requirements.
- Identify missing and partially acquired skills.

**Output:** Market analysis and skill-gap results.

### Module 5 — Agentic AI & LangGraph
- Coordinate the analytical workflow using LangGraph.
- Integrate existing Python functions as tools.
- Manage the sequence of analysis tasks.
- Generate explanations and personalized career roadmaps.

**Output:** Integrated agentic workflow and career roadmap.

## 3. Data Flow

The main processing pipeline follows this sequence:

1. Data Engineering prepares the cleaned job dataset.
2. Machine Learning classifies job offers.
3. NLP extracts and normalizes the skills of the offers matching the target role.
4. Market Analysis calculates demand and identifies skill gaps.
5. Agentic AI coordinates the tools and generates explanations.

## 4. Data and AI Principles

- Analytical results must be calculated using actual dataset records.
- The system must not fabricate job offers, skill frequencies, or model metrics.
- LLMs explain and coordinate results; deterministic Python functions perform quantitative calculations.
- Dataset limitations and model evaluation results must be documented.
- All modules must use shared data contracts and consistent field names.

## 5. Application Layer

The Streamlit application provides a unified interface for:
- Job market exploration.
- Skill demand analysis.
- Professional category classification.
- Student skill-gap analysis.
- Personalized career roadmaps.

The application integrates the outputs of the five technical modules.

## 6. Repository Organization

- `data/`: raw, processed, and annotated datasets.
- `src/`: implementation of the five technical modules.
- `app/`: Streamlit application and pages.
- `notebooks/`: experiments and exploratory analysis.
- `tests/`: automated tests.
- `docs/`: project methodology, architecture, and technical documentation.