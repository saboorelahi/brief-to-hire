"""Matching search keywords against skill names, shared by the Bench and Candidate searches."""

import re

from api.sample_data import Skill


def _words(text: str) -> set[str]:
    """Lower-case words, split on spaces and dots, without a "js" word: "Node.js" -> {"node"},
    "ASP.NET Core" -> {"asp", "net", "core"}, "C++" -> {"c++"}."""
    words = set(re.split(r"[\s/,().-]+", text.lower()))
    return {re.sub(r"[^a-z0-9#+]", "", word) for word in words} - {"", "js"}


def skill_matches(keyword: str, skill_name: str) -> bool:
    """True when every word of `keyword` is in `skill_name`: "Django" finds "Django REST
    Framework", but "React Native" doesn't find "React" and "SQL" doesn't find "PostgreSQL"."""
    keyword_words = _words(keyword)
    return bool(keyword_words) and keyword_words <= _words(skill_name)


def matched_skills(skills: list[Skill], keywords: list[str]) -> list[str]:
    """Names of the `skills` that any of the `keywords` finds."""
    return [skill.name for skill in skills if any(skill_matches(k, skill.name) for k in keywords)]
