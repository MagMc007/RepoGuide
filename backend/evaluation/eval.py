import json
import asyncio

from pathlib import Path
from app.rag.pipeline import RAGPipeline

from evaluation.metrics import (
    precision_at_k,
    recall_at_k,
    reciprocal_rank,
)


DATASET_PATH = Path(__file__).parent / "datasets" / "myrag.json"

REPOSITORY = "MagMc007/myRag"


K_VALUES = [5, 10] # represents all the retrieved

async def main():

    # Load evaluation dataset
    with open(DATASET_PATH, "r", encoding="utf-8") as file:
        dataset = json.load(file)

    questions = dataset["questions"]

    print(f"Loaded {len(questions)} evaluation questions.")

    # Initialize RAG pipeline
    pipeline = RAGPipeline()
    await pipeline.initialize()

    totals = {
        k: {
            "precision": 0.0,
            "recall": 0.0,
            "mrr": 0.0,
        }
        for k in K_VALUES
    }

    try:
        # Evaluate every question
        for item in questions:

            results = await pipeline.retriever.retrieve(
                question=item["question"],
                repository=REPOSITORY,
                top_k=max(K_VALUES),
                score_threshold=0,
            )

            # Extract unique source paths while preserving rank
            retrieved_sources = list(dict.fromkeys(
                document.metadata.get("source", "Unknown")
                for document, score in results
            ))

            relevant_sources = item["relevant_sources"]

            print(f"\nQuestion {item['id']}: {item['question']}")

            for k in K_VALUES:

                precision = precision_at_k(
                    retrieved_sources, relevant_sources, k
                )

                recall = recall_at_k(
                    retrieved_sources, relevant_sources, k
                )

                mrr = reciprocal_rank(
                    retrieved_sources[:k], relevant_sources
                )

                totals[k]["precision"] += precision
                totals[k]["recall"] += recall
                totals[k]["mrr"] += mrr

                print(
                    f"  K={k} | "
                    f"P@{k}: {precision:.3f} | "
                    f"R@{k}: {recall:.3f} | "
                    f"RR@{k}: {mrr:.3f}"
                )

        #  Calculate dataset averages over all question/query
        count = len(questions)

        print("\n========== EVALUATION SUMMARY ==========")

        for k in K_VALUES:

            print(
                f"\nK={k}\n"
                f"Precision@{k}: {totals[k]['precision'] / count:.4f}\n"
                f"Recall@{k}:    {totals[k]['recall'] / count:.4f}\n"
                f"MRR@{k}:       {totals[k]['mrr'] / count:.4f}"
            )
    finally:
        await pipeline.close()


if __name__ == "__main__":
    asyncio.run(main())
