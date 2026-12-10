from urllib.parse import urlparse

import httpx

from app.core.config import settings
from app.schemas.repository import (
    RepositoryReference,
    RepositoryMetadata,
)


class GitHubService:
    BASE_URL = "https://api.github.com"
    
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

    async def get_repository_from_url(
        self,
        url: str,
    ) -> RepositoryMetadata:

        reference = self.parse_repository_url(url)

        return await self.get_repository(
            owner=reference.owner,
            repo=reference.name,
        )
