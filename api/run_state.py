"""The Run state: held by the browser and sent whole with each request (ADR 0001)."""

from pydantic import BaseModel, Field

from api.agents.project_reader import ProjectReading

BRIEF_MAX_CHARS = 20_000


class Brief(BaseModel):
    text: str = Field(min_length=1, max_length=BRIEF_MAX_CHARS)


class Run(BaseModel):
    brief: Brief
    project_reading: ProjectReading | None = None
