import asyncio

from app.services.github_service import GitHubService


async def main():
    github = GitHubService()

    result = await github.ingest_repository(
        "https://github.com/magmc007/myRag"
    )

    print("Repository:", result.owner, result.name)
    print("Markdown files:", len(result.files))
    print("Issues:", len(result.issues))

    print("\nFirst Markdown file:")
    if result.files:
        print("Path:", result.files[0].path)
        print("Content:", result.files[0].content[:500])

    print("\nFirst issue:")
    if result.issues:
        print("Title:", result.issues[0].title)
        print("URL:", result.issues[0].html_url)


if __name__ == "__main__":
    asyncio.run(main())
