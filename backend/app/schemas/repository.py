from pydantic import BaseModel, HttpUrl, Field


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


class RepositoryFile(BaseModel):
    path: str
    url: HttpUrl
    content: str
    sha: str


class RepositoryIssue(BaseModel):
    number: int
    title: str
    body: str | None = None
    html_url: HttpUrl
    state: str
    created_at: str
    updated_at: str


class RepositoryContent(BaseModel):
    owner: str
    name: str
    files: list[RepositoryFile]
    issues: list[RepositoryIssue]


class RepositoryIngestRequest(BaseModel):
    url: HttpUrl


class RepositoryIngestResponse(BaseModel):
    repository: str
    status: str
    files_processed: int
    issues_processed: int
    chunks_created: int


class RepositoryDeleteResponse(BaseModel):
    repository: str
    status: str
