from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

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
        # take the streaming response and return it
        response = await pipeline.ask(
            question=payload.question,
            repository=payload.repository.strip(),
        )

        return StreamingResponse(response, media_type="text/markdown")

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )
