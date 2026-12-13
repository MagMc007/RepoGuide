from app.services.github_service import GitHubService
from app.services.document_service import DocumentService
from app.rag.splitter import DocumentSplitter
from app.rag.vector_store import QdrantService


class RepositoryService:

    def __init__(self, vector_store: QdrantService):
        self.github_service = GitHubService()
        self.document_service = DocumentService()
        self.document_splitter = DocumentSplitter()
        self.vector_store = vector_store

    async def ingest_repository(self, url: str) -> dict:

        # 1. Fetch repository content from GitHub
        repository = await self.github_service.ingest_repository(url)

        repository_name = (
            f"{repository.owner}/{repository.name}"
        )

        # 2. Convert repository content into Documents
        documents = self.document_service.process_repository(
            repository
        )

        if not documents:
            raise ValueError(
                "No usable documents found in this repository."
            )

        # 3. Split documents into chunks
        chunks = self.document_splitter.split_documents(documents)

        if not chunks:
            raise ValueError(
                "No document chunks were generated."
            )

        # 5. Store chunks and their embeddings in Qdrant
        await self.vector_store.add_documents(chunks)

        return {
            "repository": repository_name,
            "status": "completed",
            "files_processed": len(repository.files),
            "issues_processed": len(repository.issues),
            "chunks_created": len(chunks),
        }


    async def delete_repository(self, owner: str, name: str) -> dict:
        repository_name = f"{owner}/{name}"

        await self.vector_store.delete_repository(repository_name)

        return {
            "repository": repository_name,
            "status": "deleted",
        }
