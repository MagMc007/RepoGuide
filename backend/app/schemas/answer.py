from pydantic import BaseModel, Field

class SourceReference(BaseModel):
    id: int
    file: str
    url: str
    score: float = Field(ge=0, le=1)

class AnswerResponse(BaseModel):
    answer: str
    sources: list[SourceReference] = Field(default_factory=list)
