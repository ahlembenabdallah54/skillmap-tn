"""The Career advisor page runs from the form to the roadmap (mock tools, no network)."""
from pathlib import Path

from streamlit.testing.v1 import AppTest

MAIN = Path(__file__).resolve().parents[1] / "app" / "main.py"


def test_career_advisor_page():
    app = AppTest.from_file(str(MAIN), default_timeout=60).run()
    assert not app.exception

    app.multiselect[0].set_value(["Python"])
    next(b for b in app.button if b.label == "Build my roadmap").click().run()

    assert not app.exception
    assert {m.label: m.value for m in app.metric}["Top skills you have"] == "1 of 2"
    assert "MOCK DATA" in app.error[0].value

    # The student approves the plan
    next(b for b in app.button if b.label == "Approve my plan").click().run()
    assert not app.exception
    assert "Your approved roadmap" in [s.value for s in app.subheader]


def test_free_text_request_fills_the_profile():
    app = AppTest.from_file(str(MAIN), default_timeout=60).run()
    app.text_input[0].set_value("I know Python and Excel and I want to become a data scientist")
    next(b for b in app.button if b.label == "Fill in my profile").click().run()
    assert not app.exception
    assert app.selectbox[0].value == "Data Scientist" and app.multiselect[0].value == ["Python", "Excel"]
