from fastapi import APIRouter, Depends, HTTPException

from app.api.dependencies import get_rag_pipeline
from app.rag.pipeline import RAGPipeline
from app.schemas.answer import ChatRequest, AnswerResponse


router = APIRouter(
    prefix="/chat",
    tags=["Chat"],
)


@router.post(
    "",
    response_model=AnswerResponse,
)
async def chat(
    payload: ChatRequest,
    pipeline: RAGPipeline = Depends(get_rag_pipeline),
):

    try:
        response = await pipeline.ask(
            question=payload.question,
            repository=payload.repository.strip(),
        )

        return response

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )
