from uuid import uuid5, NAMESPACE_URL

from langchain_core.documents import Document
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams,
    PointStruct,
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


    """ Connects to the qdrant cloud cluster and creates a collection """
    async def connect(self):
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

        await self.client.upsert(
            collection_name=self.COLLECTION_NAME,
            points=points,
            wait=True,
        )

    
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
