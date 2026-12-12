import asyncio
from app.services.github_service import GitHubService


async def main() -> None:
  git = GitHubService()
  content = await git.ingest_repository("https://github.com/MagMc007/Contacts-Book")

  print(content)


if __name__ == "__main__":
  asyncio.run(main())