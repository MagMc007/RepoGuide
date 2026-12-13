import httpx
import asyncio
import base64

from urllib.parse import urlparse

from app.core.config import settings
from app.schemas.repository import (
    RepositoryReference,
    RepositoryMetadata,
    RepositoryFile,
    RepositoryIssue,
    RepositoryContent,
)


class GitHubService:
    BASE_URL = "https://api.github.com"
    MAX_CONCURRENT_REQUESTS = 10

    def __init__(self):
        self.headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }

        if settings.github_token:
            self.headers["Authorization"] = (
                f"Bearer {settings.github_token}"
            )
    
    """ Parse URL and validate if it really is from github """
    @staticmethod
    def parse_repository_url(url: str) -> RepositoryReference:
        parsed = urlparse(url.strip())

        if parsed.scheme not in ("https", "http"):
            raise ValueError("Only HTTP(S) GitHub URLs are supported.")

        if parsed.hostname != "github.com":
            raise ValueError("URL must belong to github.com.")

        parts = [part for part in parsed.path.split("/") if part]

        if len(parts) != 2:
            raise ValueError("Expected a URL in the format: github.com/owner/repo")

        owner, repo = parts

        if repo.endswith(".git"):
            repo = repo[:-4]

        if not owner or not repo:
            raise ValueError("Invalid repository URL.")

        return RepositoryReference(
            owner=owner,
            name=repo,
            url=f"https://github.com/{owner}/{repo}",
        )
    
    
    """ fetches the repository metadata based on owner and repo name """
    async def get_repository(
        self,
        owner: str,
        repo: str,
    ) -> RepositoryMetadata:

        headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }

        if settings.github_token:
            headers["Authorization"] = (
                f"Bearer {settings.github_token}"
            )

        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(
                f"{self.BASE_URL}/repos/{owner}/{repo}",
                headers=headers,
            )

        if response.status_code == 404:
            raise ValueError("Repository not found or inaccessible.")

        if response.status_code == 403:
            raise RuntimeError(
                "GitHub API rate limit exceeded or access forbidden."
            )

        response.raise_for_status()

        return RepositoryMetadata.model_validate(response.json())
    
    
    """  parse and fetch repo """
    async def get_repository_from_url(
        self,
        url: str,
    ) -> RepositoryMetadata:

        reference = self.parse_repository_url(url)

        return await self.get_repository(
            owner=reference.owner,
            repo=reference.name,
        )

   
    """ Fetchers for different files """
    async def get_markdown_files(
        self,
        client: httpx.AsyncClient,
        owner: str,
        repo: str,
        branch: str,
    ) -> list[dict]:
        
        # get the repo encoded in base64
        response = await client.get(
            f"{self.BASE_URL}/repos/{owner}/{repo}/git/trees/{branch}",
            params={"recursive": "1"},
        )

        response.raise_for_status()

        tree_data = response.json()

        if tree_data.get("truncated"):
            raise RuntimeError(
                "GitHub returned a truncated Git tree. "
                "A recursive tree traversal is required."
            )

        return [
        item
        for item in tree_data["tree"]
        if item["type"] == "blob"
        and item["path"].lower().endswith((
            ".md",
            ".mdx",
            ".py",
            ".js",
            ".jsx",
            ".ts",
            ".tsx",
            ".go",
            ".json",
            ".yaml",
            ".yml",
            ".toml",
            ".txt",
        ))
        and not item["path"].lower().endswith(("-lock.json", ".lock"))
]

    async def fetch_file(
        self,
        client: httpx.AsyncClient,
        owner: str,
        repo: str,
        file: dict,
        branch: str,
        semaphore: asyncio.Semaphore,
    ) -> RepositoryFile:

        async with semaphore:
            response = await client.get(
                f"{self.BASE_URL}/repos/{owner}/{repo}/git/blobs/{file['sha']}"
            )
            response.raise_for_status()

            blob = response.json()

            if blob.get("encoding") != "base64":
                raise ValueError(
                    f"Unsupported encoding for {file['path']}"
                )

            content = base64.b64decode(
                blob["content"]
            ).decode("utf-8", errors="replace")

            return RepositoryFile(
                path=file["path"],
                url=f"https://github.com/{owner}/{repo}/blob/{branch}/{file['path']}",
                content=content,
                sha=file["sha"],
            )

    async def get_issues(
        self,
        client: httpx.AsyncClient,
        owner: str,
        repo: str,
    ) -> list[RepositoryIssue]:

        issues = []
        page = 1

        while True:
            response = await client.get(
                f"{self.BASE_URL}/repos/{owner}/{repo}/issues",
                params={
                    "state": "all",
                    "per_page": 100,
                    "page": page,
                },
            )
            response.raise_for_status()

            batch = response.json()

            if not batch:
                break

            for item in batch:
                # Exclude pull requests.
                if "pull_request" in item:
                    continue

                issues.append(
                    RepositoryIssue(
                        number=item["number"],
                        title=item["title"],
                        body=item.get("body"),
                        html_url=item["html_url"],
                        state=item["state"],
                        created_at=item["created_at"],
                        updated_at=item["updated_at"],
                    )
                )

            if "next" not in response.links:
                break

            page += 1

        return issues


    """ dowloads repository files and issues """
    async def ingest_repository(
        self,
        url: str,
    ) -> RepositoryContent:

        reference = self.parse_repository_url(url)

        async with httpx.AsyncClient(
            headers=self.headers,
            timeout=30.0,
        ) as client:

            repository = await self.get_repository(
                reference.owner,
                reference.name,
            )

            files = await self.get_markdown_files(
                client,
                reference.owner,
                reference.name,
                repository.default_branch, # keep it to default branch
            )

            semaphore = asyncio.Semaphore(
                self.MAX_CONCURRENT_REQUESTS
            )

            # runs concerrently
            file_results = await asyncio.gather(
                *[
                    self.fetch_file(
                        client,
                        reference.owner,
                        reference.name,
                        file,
                        repository.default_branch,
                        semaphore,
                    )
                    for file in files
                ]
            )

            issues = await self.get_issues(
                client,
                reference.owner,
                reference.name,
            )

        return RepositoryContent(
            owner=reference.owner,
            name=reference.name,
            files=file_results,
            issues=issues,
        )