"""
SKILLMAP TN - Supported career roles

Links each career role to one job category of the classifier (Member 3).
Several roles share a category (Data Analyst and Data Scientist are both
"Data & BI"), so a role may also define a `focus` pattern: only the offers of
the category that mention it are analyzed, when there are enough of them.
"""

import re

# Below this number of focused offers, the whole category is used instead.
MIN_FOCUSED_OFFERS = 15

# role: (category, names recognized in a request, focus pattern or None)
ROLES = {
    "Machine Learning Engineer": (
        "Data & BI",
        ["machine learning engineer", "ml engineer", "ai engineer",
         "ingenieur machine learning", "ingénieur machine learning", "ingénieur ia"],
        r"machine learning|deep learning|mlops|\bllm|computer vision|\bnlp\b|apprentissage",
    ),
    "Data Scientist": (
        "Data & BI",
        ["data scientist", "data science"],
        r"data scien|machine learning|deep learning|pr[ée]dicti|apprentissage automatique",
    ),
    "Data Engineer": (
        "Data & BI",
        ["data engineer", "data engineering", "ingénieur data"],
        r"data engineer|\betl\b|\belt\b|pipelines? de donn|data pipeline|entrep[ôo]t de donn|data warehouse",
    ),
    "Data Analyst": (
        "Data & BI",
        ["data analyst", "bi analyst", "bi developer", "analyste de données", "analyste bi",
         "business intelligence"],
        r"data analy|analyse de donn|\bbi\b|business intelligence|d[ée]cisionnel|reporting|"
        r"tableaux? de bord|dashboard",
    ),
    "Mobile Developer": (
        "Software Development",
        ["mobile developer", "android developer", "ios developer", "développeur mobile", "developpeur mobile"],
        r"\bmobiles?\b|android|\bios\b|flutter|react native",
    ),
    "Software Developer": (
        "Software Development",
        ["software developer", "software engineer", "full stack developer", "full-stack developer",
         "fullstack developer", "web developer", "backend developer", "frontend developer",
         "développeur", "developpeur"],
        None,
    ),
    "Cybersecurity Analyst": (
        "Cloud / DevOps / Cybersecurity",
        ["cybersecurity", "cyber security", "security analyst", "soc analyst", "pentester",
         "cybersécurité", "cybersecurite"],
        r"s[ée]curit|cyber|pentest|\bsoc\b|\bsiem\b",
    ),
    "DevOps / Cloud Engineer": (
        "Cloud / DevOps / Cybersecurity",
        ["devops", "cloud engineer", "ingénieur cloud"],
        r"devops|\bcloud\b|ci/cd",
    ),
    "Network & Systems Engineer": (
        "Systems & Networks",
        ["network engineer", "systems engineer", "system administrator", "network administrator",
         "network & systems engineer", "administrateur réseau", "administrateur système"],
        None,
    ),
    "Embedded & IoT Engineer": (
        "Embedded & IoT",
        ["embedded", "iot engineer", "iot", "systèmes embarqués"],
        None,
    ),
}

NOT_IDENTIFIED = "Not identified"


def supported_roles():
    """Role names, in alphabetical order."""
    return sorted(ROLES)


def identify_role(text):
    """Supported role mentioned in `text`, or NOT_IDENTIFIED."""
    for role, (_, names, _) in ROLES.items():
        for name in [role, *names]:
            if re.search(rf"(?<!\w){re.escape(name)}(?!\w)", text or "", re.IGNORECASE):
                return role
    return NOT_IDENTIFIED


def select_offers(role, jobs, categories):
    """
    Offers relevant to `role`.

    Returns (offers, scope) where scope explains how they were selected:
    {"category", "category_offers", "focused", "offers", "note"}.
    """
    category, _, focus = ROLES[role]
    category_by_id = {item["job_id"]: item["category"] for item in categories}
    offers = [job for job in jobs if category_by_id.get(job["job_id"]) == category]
    scope = {"category": category, "category_offers": len(offers), "focused": False, "note": ""}

    if focus:
        pattern = re.compile(focus, re.IGNORECASE)
        focused = [job for job in offers
                   if pattern.search(f"{job['title']} {job['description']}")]
        if len(focused) >= MIN_FOCUSED_OFFERS:
            offers, scope["focused"] = focused, True
        else:
            scope["note"] = (
                f"Only {len(focused)} offers specifically match {role}, which is too few. "
                f"This analysis covers all the {category} offers instead, "
                "so it is less specific to this role."
            )

    scope["offers"] = len(offers)
    return offers, scope
