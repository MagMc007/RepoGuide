import asyncio

from langchain_core.documents import Document

from app.rag.vector_store import QdrantService
from app.rag.retriever import RetrieverService


async def main():

    repository = "repoguide/retriever-test"

    vector_store = QdrantService()
    retriever = RetrieverService(vector_store)

    documents = [
        Document(
            page_content=(
                "Flask supports session-based authentication "
                "using signed cookies."
            ),
            metadata={
                "repository": repository,
                "source": "authentication.md",
                "source_type": "documentation",
                "url": "https://github.com/example/repo/blob/main/authentication.md",
            },
        ),
        Document(
            page_content=(
                "PostgreSQL connections can be configured "
                "using a database connection URL."
            ),
            metadata={
                "repository": repository,
                "source": "database.md",
                "source_type": "documentation",
                "url": "https://github.com/example/repo/blob/main/database.md",
            },
        ),
    ]

    try:
        await vector_store.connect()

        await vector_store.add_documents(documents)

        results = await retriever.retrieve(
            question="How does Flask handle authentication?",
            repository=repository,
            top_k=3,
            score_threshold=0.35,
        )

        print("\nRetrieved documents:")

        for document, score in results:
            print("\nContent:", document.page_content)
            print("Source:", document.metadata["source"])
            print("URL:", document.metadata["url"])
            print("Score:", score)

        assert len(results) > 0

        assert all(
            document.metadata["repository"] == repository
            for document, score in results
        )

        assert all(
            score >= 0.35
            for document, score in results
        )

        print("\nAll retrieval tests passed!")

    finally:
        await vector_store.delete_repository(repository)
        await vector_store.close()


if __name__ == "__main__":
    asyncio.run(main())