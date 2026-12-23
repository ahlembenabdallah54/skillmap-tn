"""Elements shared by the pages of the application."""
import subprocess
import sys

import plotly.express as px
import streamlit as st

from src.agents.tools import DATA_SOURCES
from src.machine_learning.config import ROOT

HAVE, LEARN = "You have it", "To learn"


def show_source(source):
    """Always tell the user which offers are analyzed."""
    show = {"sample": st.warning, "combined": st.warning, "mock": st.error}.get(source, st.caption)
    show(f"**Data:** {DATA_SOURCES[source]}")


def offer_training():
    """The model is not in Git: let the user train it from the page."""
    st.warning("The job classifier is not trained on this computer yet. It takes a few seconds.")
    if st.button("Train the classifier", type="primary"):
        with st.spinner("Training..."):
            done = subprocess.run(
                [sys.executable, "-m", "src.machine_learning.train", "--model", "linear_svm", "--with-test"],
                cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if done.returncode == 0:
            st.rerun()
        st.error("Training failed.")
        st.code(done.stderr[-2000:])


def demand_chart(rows, owned=None):
    """Horizontal bars: share of offers requesting each skill."""
    data = {
        "Skill": [r["skill"] for r in rows],
        "Share": [r["share"] for r in rows],
        "Offers": [f"{r['offers']} of {r['total']}" for r in rows],
    }
    options = {}
    if owned is not None:
        data["Status"] = [HAVE if r["skill"] in owned else LEARN for r in rows]
        options = {"color": "Status", "color_discrete_map": {HAVE: "#2a9d8f", LEARN: "#e07a3f"}}
    figure = px.bar(data, x="Share", y="Skill", orientation="h", text="Offers",
                    hover_data={"Share": ":.0%"}, **options)
    figure.update_yaxes(categoryorder="array", categoryarray=data["Skill"][::-1], title=None)
    figure.update_xaxes(tickformat=".0%", title="Share of the analyzed offers", rangemode="tozero")
    figure.update_traces(textposition="outside", cliponaxis=False)
    figure.update_layout(height=90 + 32 * len(rows), margin=dict(l=0, r=50, t=10, b=0),
                         legend=dict(orientation="h", y=1.08, title=None))
    st.plotly_chart(figure, width="stretch")
