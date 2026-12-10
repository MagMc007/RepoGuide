import re

from langchain_core.documents import Document

from app.schemas.repository import RepositoryContent
from tqdm import tqdm

class DocumentService:

    @staticmethod
    def clean_content(content: str) -> str:
        """
        Clean raw Markdown or issue content
        while preserving useful technical information.
        """

        # Normalize line endings
        content = content.replace("\r\n", "\n")
        content = content.replace("\r", "\n")

        # Remove HTML comments
        content = re.sub(
            r"<!--.*?-->",
            "",
            content,
            flags=re.DOTALL,
        )

        # Remove trailing whitespace from each line
        content = "\n".join(
            line.rstrip() for line in content.splitlines()
        )

        # Reduce excessive blank lines
        content = re.sub(r"\n{3,}", "\n\n", content)

        return content.strip()

    def process_repository(
        self,
        repository: RepositoryContent,
    ) -> list[Document]:

        documents = []

        # Process Markdown files
        print(f"Loading MarkDown...")
        for file in tqdm(repository.files):

            content = self.clean_content(file.content)

            if not content:
                continue

            documents.append(
                Document(
                    page_content=content,
                    metadata={
                        "source": file.path,
                        "source_type": "documentation",
                        "repository": (
                            f"{repository.owner}/{repository.name}"
                        ),
                        "file_path": file.path,
                        "url": str(file.url),
                        "sha": file.sha,
                    },
                )
            )

        # Process GitHub issues
        print(f"Loading Issues...")
        for issue in tqdm(repository.issues):

            content = f"# {issue.title}\n\n{issue.body or ''}"
            content = self.clean_content(content)

            if not content:
                continue

            documents.append(
                Document(
                    page_content=content,
                    metadata={
                        "source": f"Issue #{issue.number}",
                        "source_type": "issue",
                        "repository": (
                            f"{repository.owner}/{repository.name}"
                        ),
                        "issue_number": issue.number,
                        "url": str(issue.html_url),
                        "state": issue.state,
                        "created_at": issue.created_at,
                    },
                )
            )

        return documents
