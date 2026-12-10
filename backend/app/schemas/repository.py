from pydantic import BaseModel, HttpUrl


class RepositoryReference(BaseModel):
    owner: str
    name: str
    url: HttpUrl


class RepositoryMetadata(BaseModel):
    id: int
    name: str
    full_name: str
    html_url: HttpUrl
    description: str | None = None
    default_branch: str
    private: bool
    language: str | None = None
    stargazers_count: int
    forks_count: int
