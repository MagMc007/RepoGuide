import asyncio

from app.services.github_service import GitHubService
from app.services.document_service import DocumentService
from app.rag.splitter import DocumentSplitter


async def main():
    github = GitHubService()
    document_service = DocumentService()

    # Step 1: Fetch repository content
    repository = await github.ingest_repository(
        # "https://github.com/pallets/flask"
        "https://github.com/magmc007/Kiray"
    )

    # Step 2: Normalize into LangChain documents
    documents = document_service.process_repository(repository)
    print("============================================================")
    
    print(documents)

    print("============================================================")


    # Step 3: Split documents
    splitter = DocumentSplitter(
        chunk_size=1000,
        chunk_overlap=200,
    )

    chunks = splitter.split_documents(documents)
    print("###############################################################")
        
    print(chunks)
    
    print("###############################################################")
    

    print("Original documents:", len(documents))
    print("Generated chunks:", len(chunks))

    for index, chunk in enumerate(chunks[:5]):
        print(f"\n--- Chunk {index + 1} ---")
        print("Length:", len(chunk.page_content))
        print("Source:", chunk.metadata.get("source"))
        print("Content:", chunk.page_content[:300])

    # Basic validation
    assert chunks, "No chunks generated."

    assert all(
        chunk.page_content.strip()
        for chunk in chunks
    )

    assert all(
        len(chunk.page_content) <= 1000
        for chunk in chunks
    )

    assert all(
        "source_type" in chunk.metadata
        for chunk in chunks
    )

    print("\nAll tests passed!")


if __name__ == "__main__":
    asyncio.run(main())
