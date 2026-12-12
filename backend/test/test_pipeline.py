
import asyncio

from app.rag.pipeline import RAGPipeline


async def main():

    pipeline = RAGPipeline()

    try:
        await pipeline.initialize()

        response = await pipeline.ask(
            question="How does authentication work in this repository?",
            repository="OWNER/REPOSITORY",
            top_k=5,
            score_threshold=0.35,
        )

        print("\nANSWER:\n")
        print(response.answer)

        print("\nSOURCES:\n")

        for source in response.sources:
            print(f"[{source.id}] {source.file}")
            print("URL:", source.url)
            print("Score:", source.score)
            print()

        print("Complete RAG pipeline test passed!")

    finally:
        await pipeline.close()


if __name__ == "__main__":
    asyncio.run(main())
