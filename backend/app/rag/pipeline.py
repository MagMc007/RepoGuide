from app.rag.vector_store import QdrantService
from app.rag.retriever import RetrieverService
from app.rag.generator import AnswerGenerator
from app.schemas.answer import AnswerResponse, SourceReference

class RAGPipeline:
    def __init__(self):

        # create the quadrant service
        self.vector_store = QdrantService()

        """
        takes in the store - retrieves and returns document chunks relavant to query
        """
        self.retriever = RetrieverService(
            vector_store=self.vector_store
        )

        """ Generates a plausible response to user using AI model """
        self.generator = AnswerGenerator()

    """ calls the connect method to connect to the qdrant cloud """
    async def initialize(self):
        await self.vector_store.connect()

    async def ask(
        self,
        question: str,
        repository: str,
        top_k: int = 5,
        score_threshold: float = 0.35,
    ) -> AnswerResponse:

        if not question.strip():
            raise ValueError("Question cannot be empty.")

        if not repository.strip():
            raise ValueError("Repository cannot be empty.")

        # 1. Retrieve relevant documents
        results = await self.retriever.retrieve(
            question=question,
            repository=repository,
            top_k=top_k,
            score_threshold=score_threshold,
        )

        # 2. Extract retrieved documents
        documents = [
            document
            for document, score in results
        ]

        # 3. Generate an answer
        answer = await self.generator.generate(
            question=question,
            documents=documents,
        )

        # 4. Build source references
        sources = [
            SourceReference(
                id=index,
                file=document.metadata.get("source", "Unknown"),
                url=document.metadata.get("url", ""),
                score=score,
            )

            for index, (document, score) in enumerate(
                results,
                start=1,
            )
        ]

        # 5. Return structured response
        return AnswerResponse(
            answer=answer,
            sources=sources,
        )

    async def close(self):
        await self.vector_store.close()
