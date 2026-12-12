from fastapi import Request

from app.rag.pipeline import RAGPipeline
from app.services.repository_services import RepositoryService

def get_rag_pipeline(request: Request) -> RAGPipeline:
    return request.app.state.rag_pipeline


def get_repository_service(request: Request) -> RepositoryService:
    return RepositoryService(
        vector_store=request.app.state.rag_pipeline.vector_store
    )