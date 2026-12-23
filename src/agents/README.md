
# Member 5 — Agentic AI & LangGraph

## 1. Responsibilities

- Design and implement the agentic workflow using LangGraph.
- Integrate Python functions developed by Members 1, 2, 3 and 4.
- Coordinate the execution of the analysis workflow.
- Manage communication between workflow nodes through a shared state.
- Generate explanations and personalized career recommendations.
- Produce a structured career development roadmap based on market analysis and student skill gaps.
- Test and validate the complete workflow.

## 2. Main Deliverable

An integrated agentic workflow using LangGraph and deterministic Python analysis tools.

The workflow orchestrates the different project components and generates career recommendations based on actual job-market data and student skills.

## 3. Proposed Integration Contracts

The following interfaces are provisional and must be validated against the implementations delivered by Members 1–4.

| Member | Function | Input | Expected output |
|---|---|---|---|
| Member 1 | `get_job_data()` | None | List of job dictionaries |
| Member 2 | `extract_job_skills(jobs)` | Job dictionaries | Extracted skills and frequencies |
| Member 3 | `classify_jobs(jobs)` | Job dictionaries | Job IDs and predicted categories |
| Member 4 | `analyze_market(skills)` | Extracted skills | Market demand statistics |
| Member 4 | `calculate_skill_gap(student_skills, demanded_skills)` | Student skills and demanded skills | Missing and matched skills |

These contracts may be adjusted during integration.

## 4. Workflow Architecture

```text
Orchestrator: analyze_request
  -> Job Intelligence:  retrieve_jobs -> classify_jobs -> select_target_jobs -> extract_skills -> analyze_market
  -> Career Diagnosis:  calculate_gap -> career_advisor
  -> Career Planning:   build_roadmap
Orchestrator: assemble_response
```

The order is fixed: there is no autonomous loop. The plan is a proposal until the student approves it.

- **Unknown role:** the workflow stops and lists the supported roles.
- **Not enough offers:** the workflow says so instead of inventing a result.
- Offers are classified before skill extraction, so the demand is measured only on offers matching the role.

| File | Role |
|---|---|
| `roles.py` | Supported roles, link with the job categories, selection of the offers |
| `tools.py` | Calls and validates the functions of Members 1 to 4 |
| `agent_tools.py` | LangChain `@tool` functions and journal (`logs/agent_calls.jsonl`) |
| `nodes.py`, `graph.py`, `state.py` | Orchestrator and three agents |
| `llm.py` | Optional LLM: reads the request, words the explanation, checks the answer |
| `evaluate_agents.py` | 15 test scenarios |
| `roadmap.py` | Orders the skills (demand and prerequisites) and plans the weeks |
| `learning_catalog.py` | Learning action, project, prerequisites and indicative hours per skill |
| `main.py` | Command line |
| `mock_tools.py` | Mock functions, used only with `SKILLMAP_MOCK=1` |

```bash
python -m src.agents.main "I want to become a Data Analyst" --skills Python Excel --hours 10
```

## 5. Technical Architecture

- **Orchestration:** LangGraph
- **Programming Language:** Python
- **Workflow State:** TypedDict
- **Analysis:** Deterministic Python functions
- **Testing:** Pytest

The LangGraph workflow coordinates the execution of Python tools.

Statistical calculations, skill frequencies, job classification and skill-gap results must come from the corresponding project functions.

The career advisor uses these verified results to generate explanations and recommendations.

An optional LLM reads the request and words the explanation. It never replaces the calculations.

## 6. Development and Testing Strategy

- Develop and test the workflow independently using temporary mock functions.
- Define integration contracts with Members 1–4.
- Replace mock implementations with real project functions when available.
- Validate inputs and outputs between workflow nodes.
- Test individual nodes and the complete LangGraph workflow.
- Handle missing or invalid data.
- Verify that career recommendations are consistent with analysis results.

## 7. Current Development Status

- [x] LangGraph workflow, shared state and conditional routing.
- [x] Integration with Members 1, 2, 3 and 4.
- [x] Market analysis specific to the target role.
- [x] Recommendations with priority, evidence and learning actions.
- [x] Personalized career roadmap.
- [x] Integration in the Streamlit application.
- [ ] Validation on the complete corpus (the database is not versioned in Git).

## 8. Limitations

- Without the database or a CSV export, the agent uses the 560 labelled offers stored in Git.
  Part of them was selected on purpose to train the classifier: the percentages do not represent the whole market.
- When fewer than 15 offers match a role, the whole job category is analyzed and the user is told.
- Hours, prerequisites and projects are written by the team. They are not measured from the offers.
- The LLM is optional and does not choose the tools. Its explanation is rejected if it contains a number or a
  known skill absent from the results, names the wrong "most requested" skill or promises an effect. After two
  rejections, the rules write the text. Other wording errors are still possible.
