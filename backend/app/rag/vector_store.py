from uuid import uuid5, NAMESPACE_URL

from langchain_core.documents import Document
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams,
    PointStruct,
    PayloadSchemaType,
    Filter,
    FieldCondition,
    MatchValue,
    FilterSelector,
)

from app.core.config import settings
from app.rag.embeddings import EmbeddingService


class QdrantService:

    COLLECTION_NAME = "repository_chunks"

    def __init__(self):
        self.client = AsyncQdrantClient(
            url=settings.qdrant_url,
            api_key=settings.qdrant_api_key,
        )

        self.embedding_service = EmbeddingService()


    """ Connects to the qdrant cloud cluster and ensures collection is created """
    async def ensure_collection(self):
        exists = await self.client.collection_exists(
            collection_name=self.COLLECTION_NAME
        )

        if not exists:
            await self.client.create_collection(
                collection_name=self.COLLECTION_NAME,
                vectors_config=VectorParams(
                    size=self.embedding_service.get_dimension(),
                    distance=Distance.COSINE,
                ),
            )

            # indexing based on the repository name
            await self.client.create_payload_index(
                collection_name=self.COLLECTION_NAME,
                field_name="repository",
                field_schema=PayloadSchemaType.KEYWORD,
                wait=True,
            )

    async def connect(self):
        await self.ensure_collection()

            
    """ adds embeddings into the cluster collection """
    async def add_documents(
        self,
        documents: list[Document],
    ) -> None:

        if not documents:
            return

        # get the pages contents
        texts = [
            document.page_content
            for document in documents
        ]

        # embed the page contents
        vectors = self.embedding_service.embed_documents(texts)

        points = []

        for document, vector in zip(documents, vectors):
            repository = document.metadata["repository"]
            source = document.metadata.get("source", "")

            point_id = uuid5(
                NAMESPACE_URL,
                f"{repository}:{source}:{document.page_content}",
            )

            payload = {
                "page_content": document.page_content,
                **document.metadata,
            }

            points.append(
                PointStruct(
                    id=str(point_id),
                    vector=vector,
                    payload=payload,
                )
            )

        # ensure collection exists, if not create it
        await self.ensure_collection()

        await self.client.upsert(
            collection_name=self.COLLECTION_NAME,
            points=points,
            wait=True,
        )

    """ searches for a closest matching vector for query - uses cosine similarity """
    async def search(
        self,
        query: str,
        limit: int,
        repository: str | None = None,
        score_threshold: float | None = None
    ) -> list[tuple[Document, float]]:

        query_vector = self.embedding_service.embed_query(query)

        query_filter = None

        if repository:
            query_filter = Filter(
                must=[
                    FieldCondition(
                        key="repository",
                        match=MatchValue(value=repository),
                    )
                ]
            )

        results = await self.client.query_points(
            collection_name=self.COLLECTION_NAME,
            query=query_vector,
            query_filter=query_filter,
            limit=limit,
            score_threshold=score_threshold,
            with_payload=True,
        )

        documents = []

        for point in results.points:
            payload = point.payload or {}

            page_content = payload.pop("page_content", "")

            documents.append(
                (
                    Document(
                        page_content=page_content,
                        metadata=payload,
                    ),
                    point.score,
                )
            )

        return documents

    
    """ deletes all points in a repository """
    async def delete_repository(
        self,
        repository: str,
    ) -> None:

        await self.client.delete(
            collection_name=self.COLLECTION_NAME,
            points_selector=FilterSelector(
                filter=Filter(
                    must=[
                        FieldCondition(
                            key="repository",
                            match=MatchValue(value=repository),
                        )
                    ]
                )
            ),
            wait=True,
        )

    async def close(self):
        await self.client.close()
