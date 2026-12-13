import httpx

from fastapi import APIRouter, Depends, HTTPException

from app.api.dependencies import get_repository_service
from app.schemas.repository import (
    RepositoryIngestRequest,
    RepositoryIngestResponse,
    RepositoryDeleteResponse
)
from app.services.repository_services import RepositoryService


router = APIRouter(
    prefix="/repositories",
    tags=["Repositories"],
)


@router.post(
    "/ingest",
    response_model=RepositoryIngestResponse,
)
async def ingest_repository(
    payload: RepositoryIngestRequest,
    service: RepositoryService = Depends(get_repository_service),
):

    try:
        result = await service.ingest_repository(
            str(payload.url)
        )

        return RepositoryIngestResponse(**result)

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except httpx.HTTPStatusError as exc:
        status_code = (
            404 if exc.response.status_code == 404 else 502
        )

        raise HTTPException(
            status_code=status_code,
            detail="GitHub API request failed.",
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to GitHub.",
        )


@router.delete(
    "/{owner}/{name}",
    response_model=RepositoryDeleteResponse,
)
async def delete_repository(
    owner: str,
    name: str,
    service: RepositoryService = Depends(get_repository_service),
):
    try:
        result = await service.delete_repository(owner, name)
        return RepositoryDeleteResponse(**result)

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )
