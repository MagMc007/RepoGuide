import asyncio

from app.services.github_service import GitHubService
from app.services.document_service import DocumentService


async def main():
    github = GitHubService()
    document_service = DocumentService()

    # Fetch repository content
    repository = await github.ingest_repository(
        "https://github.com/magmc007/myRag"
    )

    # Convert raw content into LangChain documents
    documents = document_service.process_repository(repository)

    print("Total documents:", len(documents))

    for document in documents[:5]:
        print("\n----------------------------")
        print("Content:", document.page_content[:300])
        print("Metadata:", document.metadata)


if __name__ == "__main__":
    asyncio.run(main())
