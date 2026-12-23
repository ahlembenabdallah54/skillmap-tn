"""Market explorer: job categories and most demanded skills."""
import pandas as pd
import streamlit as st

from src.agents.tools import (NoJobDataError, analyze_market, classify_jobs, extract_job_skills,
                              get_data_source, get_job_data)
from src.machine_learning.classifier import ModelNotFoundError
from src.machine_learning.config import IT_CATEGORIES
from views.common import demand_chart, offer_training, show_source


@st.cache_data(ttl=600, show_spinner="Classifying the job offers...")
def load_offers():
    jobs = get_job_data()
    return jobs, [item["category"] for item in classify_jobs(jobs)], get_data_source(jobs)


@st.cache_data(ttl=600, show_spinner="Extracting the skills...")
def market(selected):
    return analyze_market(extract_job_skills(selected), total_jobs=len(selected))


st.title("Market explorer")
try:
    jobs, categories, source = load_offers()
except ModelNotFoundError:
    offer_training()
    st.stop()
except NoJobDataError as error:
    st.error(str(error))
    st.stop()

st.caption("University view: aggregated indicators only, no personal data.")
show_source(source)

st.subheader("Offers by category")
st.caption(f"{len(jobs)} offers, categories predicted by the classifier.")
counts = pd.Series(categories).value_counts()
st.dataframe(pd.DataFrame({"Category": counts.index, "Offers": counts.values,
                           "Share": [f"{n / len(jobs):.0%}" for n in counts.values]}),
             hide_index=True, width="stretch")

st.subheader("Most demanded skills")
choice = st.selectbox("Category", ["All IT categories", *IT_CATEGORIES])
kept = IT_CATEGORIES if choice == "All IT categories" else [choice]
selected = [job for job, category in zip(jobs, categories) if category in kept]
rows = market(selected)["skill_demand"] if selected else []
if rows:
    demand_chart(rows)
    st.caption("A skill counts once per offer. Broad terms such as \"Intelligence artificielle\" are left out.")
else:
    st.info("Not enough offers in this category.")
