"""Skill extraction (Member 2): skills of a text, with the evidence."""
import pandas as pd
import streamlit as st

from src.nlp.skill_extractor import engine_name, extract_job_skills

st.title("Skill extraction")
st.write("Paste a job offer in French or English. A skill is listed only if it is written in the text.")

with st.form("offer"):
    title = st.text_input("Title", value="Stage PFE : tableau de bord des ventes")
    text = st.text_area("Description", height=200, value=(
        "Missions : Concevoir des tableaux de bord PowerBI et automatiser les rapports. "
        "Profil recherché : Compétences et outils : Python, SQL Server, scikit learn, Git"))
    submitted = st.form_submit_button("Extract the skills", type="primary")

if submitted:
    if not title.strip() and not text.strip():
        st.warning("There is no text to analyze.")
        st.stop()
    result = extract_job_skills(title, text)
    if not result["skills"]:
        st.info("No skill of the dictionary was found in this text.")
        st.stop()
    st.subheader(f"{len(result['skills'])} skills found")
    st.dataframe(pd.DataFrame([{
        "Skill": e["skill"], "Type": e["category"], "Written as": e["matched"], "Context": e["context"],
    } for e in result["evidence"]]), hide_index=True, width="stretch")
    if result["unmapped_listed"]:
        st.info(f"Listed in the offer but not in our dictionary: {', '.join(result['unmapped_listed'])}.")
    st.caption(f"Search engine: {engine_name()}.")
