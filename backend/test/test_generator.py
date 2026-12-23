import asyncio

from langchain_core.documents import Document
from app.rag.generator import AnswerGenerator


async def main():

    generator = AnswerGenerator()

    documents = [
        Document(
            page_content=(
                "Flask supports session-based authentication "
                "using signed cookies. The session data is "
                "cryptographically signed."
            ),
            metadata={
                "source": "authentication.md",
                "url": "https://github.com/example/repo/blob/main/authentication.md",
            },
        ),
        Document(
            page_content=(
                "Flask applications can configure their "
                "secret key using the SECRET_KEY setting."
            ),
            metadata={
                "source": "configuration.md",
                "url": "https://github.com/example/repo/blob/main/configuration.md",
            },
        ),
    ]

    question="How does Flask handle session authentication?"
    documents=documents

    print("\nGenerated answer:\n")
    
    async for chunk in generator.generate(question, documents):
        print(chunk, end="", flush=True)

    

if __name__ == "__main__":
    asyncio.run(main())