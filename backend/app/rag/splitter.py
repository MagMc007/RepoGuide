from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document


class DocumentSplitter:

    def __init__(
            self,
            chunk_size: int = 1000,
            chunk_overlap: int = 200
    ):
        if chunk_overlap < 0:
            raise ValueError("chunk_overlap cannot be negative.")

        if chunk_size < 0:
            raise ValueError("chunk_size cannot be negative.")

        if chunk_overlap >= chunk_size:
            raise ValueError(
                "chunk_overlap must be smaller than chunk_size."
            )

        # instancite the splitting class to self attr
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            separators=["\n\n", "\n", " ", ""],
            keep_separator=True,
        )

    def split_documents(
            self,
            documents: list[Document]
    ) -> list[Document]:
        chunks = self.splitter.split_documents(documents)

        return [
            chunk for chunk in chunks if chunk.page_content.strip()
        ]