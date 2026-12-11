import asyncio

from langchain_core.documents import Document
from app.rag.vector_store import QdrantService


async def main():
    vector_store = QdrantService()

    test_repository = "repoguide/test-repository"

    documents = [
        Document(
            page_content="Flask supports session-based authentication.",
            metadata={
                "repository": test_repository,
                "source": "authentication.md",
                "source_type": "documentation",
                "url": "https://github.com/example/test-repository/blob/main/authentication.md",
            },
        ),
        Document(
            page_content="PostgreSQL can be configured using a database connection URL.",
            metadata={
                "repository": test_repository,
                "source": "database.md",
                "source_type": "documentation",
                "url": "https://github.com/example/test-repository/blob/main/database.md",
            },
        ),
    ]

    try:
        await vector_store.connect()

        await vector_store.add_documents(documents)

        results = await vector_store.search(
            query="How does Flask authentication work?",
            repository=test_repository,
            limit=2,
        )

        print("\nSearch results:")

        for document, score in results:
            print("\nContent:", document.page_content)
            print("Source:", document.metadata["source"])
            print("Score:", score)

        assert len(results) > 0
        assert results[0][0].metadata["repository"] == test_repository

        print("\nQdrant tests passed!")

    finally:
        # await vector_store.delete_repository(test_repository)
        await vector_store.close()


if __name__ == "__main__":
    asyncio.run(main())
