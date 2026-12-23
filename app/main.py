"""SKILLMAP TN application. Run from the root: python -m streamlit run app/main.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))   # repository root -> import src.*

import streamlit as st
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")   # LLM settings

st.set_page_config(page_title="SKILLMAP TN", layout="wide")

st.navigation({
    "SKILLMAP TN": [
        st.Page("views/career_advisor.py", title="Career advisor", icon=":material/route:", default=True),
        st.Page("views/market_explorer.py", title="Market explorer", icon=":material/bar_chart:"),
    ],
    "Modules": [
        st.Page("views/skill_extraction.py", title="Skill extraction", icon=":material/text_fields:"),
        st.Page("ml_classification.py", title="Classification", icon=":material/category:"),
        st.Page("job_monitor.py", title="Job monitor", icon=":material/database:"),
    ],
}).run()
