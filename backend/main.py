from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.rag.pipeline import RAGPipeline
from app.core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):

    rag_pipeline = RAGPipeline()
    await rag_pipeline.initialize()

    app.state.rag_pipeline = rag_pipeline

    yield

    await rag_pipeline.close()


app = FastAPI(
    title="RepoGuide API",
    description="AI-powered GitHub repository knowledge assistant.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(api_router)