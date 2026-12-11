from langchain_core.documents import Document

from app.rag.vector_store import QdrantService


class RetrieverService:

    def __init__(self, vector_store: QdrantService):
        self.vector_store = vector_store

        
    """ Retrieves relevant data for a certain threshold """
    async def retrieve(
        self,
        question: str,
        repository: str,
        top_k: int = 5,
        score_threshold: float = 0.35,
    ) -> list[tuple[Document, float]]:

        if not question.strip():
            raise ValueError("Question cannot be empty.")

        if not repository.strip():
            raise ValueError("Repository cannot be empty.")

        if top_k <= 0:
            raise ValueError("top_k must be positive.")

        if not 0 <= score_threshold <= 1:
            raise ValueError(
                "score_threshold must be between 0 and 1."
            )

        return await self.vector_store.search(
            query=question,
            repository=repository,
            limit=top_k,
            score_threshold=score_threshold,
        )