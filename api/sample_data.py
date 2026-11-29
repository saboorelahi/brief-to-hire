"""The made-up sample data in data/: sample Briefs, the Bench and Candidates."""

import json
from datetime import date
from functools import cache
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, TypeAdapter

from api.domain_types import TechnologyStatus

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


class SampleBrief(BaseModel):
    id: str
    title: str
    technology: TechnologyStatus
    # Product details (a project description) or technical details only (a role posting).
    brief_kind: Literal["product", "technical"]
    # The staffing outcome the sample shows: a Bench Member, or hiring a Candidate.
    staffing_path: Literal["bench", "hiring"]
    text: str


class Skill(BaseModel):
    name: str
    level: Literal["basic", "working", "expert"]


class BenchMember(BaseModel):
    id: str
    name: str
    title: str
    seniority: Literal["junior", "mid", "senior"]
    skills: list[Skill]
    available_from: date
    current_project: str


class _BenchFile(BaseModel):
    note: str
    bench_members: list[BenchMember]


class Candidate(BaseModel):
    id: str
    # Personal details: shown to the user, never given to the Candidate Finder for ranking.
    name: str
    location: str
    # What the Candidate Finder ranks on.
    headline: str
    years_experience: int
    skills: list[Skill]
    experience_summary: str


class _CandidatesFile(BaseModel):
    note: str
    candidates: list[Candidate]


def _read(name: str) -> object:
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


@cache
def load_sample_briefs() -> list[SampleBrief]:
    return TypeAdapter(list[SampleBrief]).validate_python(_read("sample_briefs.json"))


@cache
def load_bench() -> list[BenchMember]:
    return _BenchFile.model_validate(_read("bench.json")).bench_members


@cache
def load_candidates() -> list[Candidate]:
    return _CandidatesFile.model_validate(_read("candidates.json")).candidates


def candidate_by_id(candidate_id: str) -> Candidate | None:
    return next(
        (candidate for candidate in load_candidates() if candidate.id == candidate_id), None
    )


def bench_member_by_id(bench_member_id: str) -> BenchMember | None:
    return next((member for member in load_bench() if member.id == bench_member_id), None)
