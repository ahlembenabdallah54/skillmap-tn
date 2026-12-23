"""
SKILLMAP TN - Figures of the home page, over a period.

Every figure is counted in the offers. An offer without a publication date cannot be placed
in a period: it only counts in "all", and the answer says how many offers have a date.
"""

import csv
import re
from datetime import date, timedelta
from functools import lru_cache

from src.agents import tools
from src.nlp.preprocessing import extract_company, normalize_text

PERIODS = {"all": None, "7": 7, "30": 30, "90": 90, "365": 365}

# "Au sein de son équipe Réseaux, ..." is the start of a sentence, not a company
_NOT_A_NAME = re.compile(r"^(au|dans|ce|cette|le département|l’équipe|un|une)\b", re.IGNORECASE)
_PREFIX = re.compile(r"^(le |la )?(groupe|société) ", re.IGNORECASE)


def company_of(description):
    """Company named at the start of the offer, or None."""
    name = extract_company(normalize_text(description))
    return None if not name or _NOT_A_NAME.match(name) else _PREFIX.sub("", name).casefold()


def _dates():
    """Publication date of the offers that have one. The agents do not need it, so it is read here."""
    dates = {}
    for path in tools.CSV_FILES:
        if path.exists():
            with open(path, newline="", encoding="utf-8-sig") as file:
                for row in csv.DictReader(file):
                    try:
                        dates.setdefault(row.get("job_id"), date.fromisoformat((row.get("posted_date") or "")[:10]))
                    except ValueError:
                        continue
    return dates


@lru_cache(maxsize=1)
def _offers():
    dates = {} if tools.use_mock() else _dates()
    return [{"date": dates.get(job["job_id"]), "company": company_of(job["description"]),
             "skills": set(tools.extract_job_skills([job]))} for job in tools.get_job_data()]


def _count(offers):
    return {"offers": len(offers),
            "skills": len(set().union(*(offer["skills"] for offer in offers))),
            "companies": len({offer["company"] for offer in offers if offer["company"]})}


def overview(period, today=None):
    offers, today = _offers(), today or date.today()
    dated = [offer for offer in offers if offer["date"]]
    days = PERIODS[period]
    if days:
        start = today - timedelta(days=days)
        dated = [offer for offer in dated if start <= offer["date"] <= today]
    kept = dated if days else offers
    # Running totals, one point per day of publication
    series = [{"date": day.isoformat(), **_count([offer for offer in dated if offer["date"] <= day])}
              for day in sorted({offer["date"] for offer in dated})]
    return {"period": period, "total": len(offers), "with_date": sum(1 for offer in offers if offer["date"]),
            **_count(kept), "without_company": sum(1 for offer in kept if not offer["company"]), "series": series}
