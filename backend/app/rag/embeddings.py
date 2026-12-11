from langchain_huggingface import HuggingFaceEmbeddings


class EmbeddingService:

    MODEL_NAME = "BAAI/bge-small-en-v1.5"
    DIMENSION = 384

    def __init__(self):
        self.embeddings = HuggingFaceEmbeddings(
            model_name=self.MODEL_NAME,
            model_kwargs={
                "device": "cpu",
            },
            encode_kwargs={
                "normalize_embeddings": True, # L2- Eucledean
            },
        )

    def embed_documents(
        self,
        texts: list[str],
    ) -> list[list[float]]:
        return self.embeddings.embed_documents(texts)

    def embed_query(self, text: str) -> list[float]:
        return self.embeddings.embed_query(text)

    def get_dimension(self) -> int:
        return self.DIMENSION
