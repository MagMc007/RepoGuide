from pydantic import BaseModel, Field

class SourceReference(BaseModel):
    id: int
    file: str
    url: str
    score: float = Field(ge=0, le=1)

class AnswerResponse(BaseModel):
    answer: str
    sources: list[SourceReference] = Field(default_factory=list)

class ChatRequest(BaseModel):
    repository: str = Field(
        min_length=1,
        description="GitHub repository in owner/name format",
    )

    question: str = Field(
        min_length=1,
        description="Question about the repository",
    )