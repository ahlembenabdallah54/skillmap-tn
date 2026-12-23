"""Career advisor (Member 5): student profile -> diagnosis -> plan approved by the student."""
import pandas as pd
import streamlit as st

from src.agents import llm
from src.agents.graph import run_analysis
from src.agents.nodes import LIMITS, approve_plan
from src.agents.roles import ROLES, supported_roles
from src.agents.tools import NoJobDataError
from src.machine_learning.classifier import ModelNotFoundError, load_model
from src.nlp.skill_normalizer import load_taxonomy, normalize_skill
from views.common import demand_chart, offer_training, show_source

ROLE_LIST = supported_roles()
st.session_state.setdefault("role", "Data Analyst")
st.session_state.setdefault("skills", [])

st.title("Career advisor")
st.write("Choose the role you want and the skills you already have. "
         "The advisor compares them with real job offers and proposes a learning roadmap.")
if llm.is_configured():
    st.caption("An external AI service words the explanations. It receives your request, your target role "
               "and your skills. Do not write personal information.")

with st.expander("Describe your goal in your own words"):
    request = st.text_input("Your request", placeholder="I know Python and Excel and I want to become a data analyst")
    if st.button("Fill in my profile") and request.strip():
        found = llm.understand_request(request)
        if found["target_role"] in ROLES:
            st.session_state["role"] = found["target_role"]
        else:
            st.warning("I did not recognize a supported role. Choose one in the list below.")
        st.session_state["skills"] = found["skills"]
        st.info("Check your profile below. Remove any skill you do not have, then build your roadmap.")

with st.form("profile"):
    left, right = st.columns([2, 1])
    left.selectbox("Target role", ROLE_LIST, key="role")
    hours = right.number_input("Study hours per week", min_value=1, max_value=60, value=8)
    st.multiselect(
        "Skills you already have", sorted((s["name"] for s in load_taxonomy()["skills"]), key=str.casefold),
        accept_new_options=True, placeholder="Choose or type a skill", key="skills")
    submitted = st.form_submit_button("Build my roadmap", type="primary")

if submitted:
    st.session_state["submitted_profile"] = (st.session_state["role"], list(st.session_state["skills"]), int(hours))
    st.session_state.pop("analysis", None)
    st.session_state.pop("approved", None)
if "submitted_profile" not in st.session_state:
    st.stop()

role, skills, hours = st.session_state["submitted_profile"]
if "analysis" not in st.session_state:
    try:
        with st.spinner("Analyzing the job offers..."):
            st.session_state["analysis"] = run_analysis(skills, target_role=role, hours_per_week=hours)
    except ModelNotFoundError:
        offer_training()
        st.stop()
    except NoJobDataError as error:
        st.error(str(error))
        st.stop()
result = st.session_state["analysis"]

st.divider()
st.header(role)
show_source(result["data_source"])
if result["scope"]["note"]:
    st.info(result["scope"]["note"])
if "skill_gap" not in result:
    st.warning(result["final_response"])
    st.stop()

unknown = [s for s in skills if normalize_skill(s) is None]
if unknown:
    st.info(f"Not in our skill dictionary, so not compared with the offers: {', '.join(unknown)}.")

market, gap = result["market_analysis"], result["skill_gap"]
a, b, c = st.columns(3)
a.metric("Offers analyzed", market["total_jobs"])
b.metric("Top skills you have", f"{len(gap['matched_skills'])} of {len(market['skill_demand'])}")
c.metric("Proposed roadmap", f"{result['roadmap'][-1]['end_week']} weeks" if result["roadmap"] else "Complete")
st.write(result["explanation"])

st.subheader("What the offers ask for")
demand_chart(market["skill_demand"], owned=gap["matched_skills"])
st.caption(f"Share of the {result['scope']['category']} offers selected for this role that mention each skill.")

approved = st.session_state.get("approved")
if not result["roadmap"]:
    st.success(result["recommendations"][0])
else:
    st.subheader("Your approved roadmap" if approved else "Your proposed roadmap")
    plan = approved["roadmap"] if approved else result["roadmap"]
    st.caption("Ordered by market demand, with prerequisites first. "
               "Durations are indicative estimates, not values measured from the offers.")
    table = pd.DataFrame([{
        "Keep": True, "Skill": s["skill"], "Priority": s["priority"], "Offers": f"{s['offers']} of {s['total']}",
        "Hours": s["hours"], "Weeks": f"{s['start_week']} to {s['end_week']}",
    } for s in plan])
    if approved:
        st.dataframe(table.drop(columns="Keep"), hide_index=True, width="stretch")
        if st.button("Change my plan"):
            st.session_state.pop("approved")
            st.rerun()
    else:
        st.write("You decide: untick the skills you do not want, then approve your plan.")
        edited = st.data_editor(table, hide_index=True, width="stretch",
                                disabled=[column for column in table if column != "Keep"])
        kept = edited.loc[edited["Keep"], "Skill"].tolist()
        if st.button("Approve my plan", type="primary", disabled=not kept):
            st.session_state["approved"] = approve_plan(result, kept)
            st.rerun()
    for number, s in enumerate(plan, start=1):
        with st.expander(f"{number}. {s['skill']}", expanded=number == 1):
            st.markdown(f"**Learn:** {s['action']}\n\n**Practice project:** {s['project']}")
            if s["check_first"]:
                st.markdown(f"**Check first that you know:** {', '.join(s['check_first'])}")

report = (approved or result)["final_response"]
st.download_button("Download my report", report.encode("utf-8-sig"),
                   file_name="skillmap_roadmap.txt", mime="text/plain")
st.caption(LIMITS)

with st.expander("How this result was produced"):
    st.dataframe(pd.DataFrame([{"Agent": e["agent"], "Tool": e["tool"], "Status": e["status"], "Time (ms)": e["ms"]}
                               for e in result["trace"]]), hide_index=True, width="stretch")
    try:
        meta = load_model()[1]
        st.caption(f"Classifier: {meta.get('model', '?')}, trained on {meta.get('n_samples', '?')} offers "
                   f"on {str(meta.get('trained_at', '?'))[:10]}.")
    except ModelNotFoundError:
        pass
    st.caption("Explanation worded by an LLM and checked against the results."
               if result["explanation_source"] == "llm" else "Explanation written by fixed rules, without an LLM.")
