
from app.rag.embeddings import EmbeddingService


def main():
    embedding_service = EmbeddingService()

    texts = [
        "How do I authenticate users in Flask?",
        "Flask supports session-based authentication.",
        "How do I configure a PostgreSQL database?",
    ]

    # Embed document chunks
    vectors = embedding_service.embed_documents(texts)

    # Embed a user query
    query_vector = embedding_service.embed_query(
        "How does authentication work?"
    )

    print("Number of vectors:", len(vectors))
    print("Document dimensions:", len(vectors[0]))
    print("Query dimensions:", len(query_vector))

    print("\nFirst vector:")
    print(vectors[0][:10])

    # Validation
    assert len(vectors) == len(texts)
    assert len(vectors[0]) == 384
    assert len(query_vector) == 384

    assert all(
        len(vector) == 384
        for vector in vectors
    )

    print("\nAll embedding tests passed!")


if __name__ == "__main__":
    main()
