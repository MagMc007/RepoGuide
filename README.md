<div align="center">

# RepoGuide

**AI-powered GitHub repository knowledge assistant for instant codebase exploration.**

Submit any public GitHub repository URL to ingest its source code, documentation, and issues into a repository-scoped RAG pipeline then ask natural-language questions and get Markdown answers with clickable, line-accurate source citations.

[**Live Application**](https://repoguide-bice.vercel.app/) · [System Architecture](#system-architecture) · [API Reference](#api-reference) · [Getting Started](#getting-started)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.168-009688?style=flat-square&logo=fastapi&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1.x-1C3C3C?style=flat-square)
![Qdrant](https://img.shields.io/badge/Qdrant-Cloud-DC244C?style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

</div>

---

## Overview

Understanding an unfamiliar codebase especially across scattered source files, configuration, docs, and historical GitHub issues requires jumping between dozens of tabs and grepping blindly.

**RepoGuide** solves this by turning any public GitHub repository into a searchable, citation-backed knowledge base:

- **For developers onboarding to a codebase:** Quickly trace entry points, architecture, and local setup instructions.
- **For open-source contributors:** Search both source files and past/open GitHub issues in one place.
- **For technical reviewers & engineers:** Inspect every AI claim against clickable `[1]`, `[2]` inline citations that link directly back to the exact file or issue on GitHub.

---

## Application Preview

|                 Enter Repository Page                  |                 Ingestion Steps                  |                       Chat Interface                        |
| :----------------------------------------------------: | :----------------------------------------------: | :---------------------------------------------------------: |
| ![Enter Repository Page](frontend/public/images/1.png) | ![Ingestion Steps](frontend/public/images/2.png) |       ![Chat Interface](frontend/public/images/3.png)       |
|  _Paste a public GitHub URL or pick a quick-try repo_  |   _Live 4-stage repository indexing progress_    | _Grounded Markdown answers with clickable source citations_ |

---

## Key Features

- **Public GitHub Repository Ingestion:** Validates `github.com/<owner>/<repo>` URLs, resolves the repository's default branch, and traverses the Git tree recursively.
- **Multi-Format Code, Docs & Issue Processing:** Ingests `.md`, `.mdx`, `.py`, `.js`, `.jsx`, `.ts`, `.tsx`, `.go`, `.json`, `.yaml`, `.yml`, `.toml`, and `.txt` files (excluding lockfiles) alongside repository issues (filtering out pull requests).
- **Semantic Search & Retrieval:** Embeds document chunks with `BAAI/bge-small-en-v1.5` (384-dim L2-normalized vectors) and queries Qdrant Cloud with cosine similarity, `top_k=5`, and `score_threshold=0.35`.
- **Grounded Markdown Answers:** Uses OpenRouter-hosted LLMs constrained by a system prompt to answer strictly from retrieved context and treat repository content as untrusted data.
- **Clickable Inline & Footer Citations:** Transforms `[1]`, `[2]` markers in Markdown prose (without touching code blocks) into interactive badges with file path + relevance tooltips linking directly to GitHub, paired 1-to-1 with footer source pills.
- **Repository Switching & Deletion:** Clicking **Change repository** in the sidebar calls `DELETE /repositories/{owner}/{name}` to remove the repository's vectors from Qdrant and resets client state for a new repository.
- **Frontend UX Details:** Three-stage view flow (`connect` → `indexing` → `chat`), 4-step indexing progress screen, starter question cards, auto-growing chat composer, and one-click copy buttons on fenced code blocks.

---

## How It Works

### 1. Repository Ingestion Pipeline

1. User submits a public GitHub URL in the frontend (`POST /repositories/ingest`).
2. `GitHubService` fetches repository metadata to determine `default_branch`, retrieves the recursive Git tree, filters supported extensions, and downloads file blobs concurrently (`asyncio.Semaphore(10)`), plus paginated repository issues.
3. `DocumentService` normalizes whitespace, strips HTML comments, and attaches structured metadata (`repository`, `source`, `source_type`, `url`, `sha` / `issue_number`).
4. `DocumentSplitter` chunks documents with `RecursiveCharacterTextSplitter` (`chunk_size=1000`, `chunk_overlap=200`).
5. `QdrantService` embeds chunks via `HuggingFaceEmbeddings` and upserts them into the `repository_chunks` Qdrant Cloud collection using deterministic `uuid5` point IDs.

### 2. Question-Answering Pipeline

1. User submits a question in the chat UI (`POST /chat` with `{ repository, question }`).
2. `RetrieverService` embeds the query and searches Qdrant filtered by `repository == "<owner>/<name>"` (`top_k=5`, `score_threshold=0.35`).
3. `AnswerGenerator` formats retrieved chunks as `Source [1] ... Source [N]` and invokes the OpenRouter LLM via LangChain (`temperature=0.2`, `max_tokens=1500`).
4. FastAPI returns `{ answer, sources }` (`id`, `file`, `url`, `score`).
5. The frontend renders `answer` with `react-markdown` + `remark-gfm` and converts inline `[n]` markers into clickable GitHub links with relevance tooltips.

---

## System Architecture

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 2, 'rankSpacing': 35, 'padding': 30}, 'themeVariables': {'fontSize': '15px'}}}%%
flowchart TB
    U["User Browser<br/><br/>Next.js 16 + Redux Toolkit + RTK Query<br/><br/>Accepts repository URLs and user questions.<br/>Manages application state and renders<br/>Markdown answers with clickable citations."] -->|"Next.js Rewrite (/api/*)"| API["FastAPI Backend<br/><br/>Lifespan-managed RAGPipeline<br/><br/>Exposes REST endpoints for repository<br/>ingestion, question answering, and health checks.<br/>Coordinates the ingestion and retrieval services."]

    subgraph Ingestion ["1. Repository Ingestion Pipeline"]
        GH["GitHubService<br/><br/>Uses httpx for asynchronous GitHub REST API calls.<br/>An asyncio Semaphore limits concurrent file downloads<br/>to 10 requests, while pagination retrieves repository issues.<br/>Fetches repository metadata, the recursive Git tree,<br/>and supported file contents from the selected branch."]

        GHAPI["GitHub REST API<br/><br/>Provides repository metadata, Git tree entries,<br/>file blobs, and issue data through its REST endpoints."]

        DOC["DocumentService & DocumentSplitter<br/><br/>Converts fetched files and issues into LangChain Documents.<br/>Cleans content by normalizing line endings, removing<br/>HTML comments, and collapsing excess whitespace.<br/>Attaches repository and source metadata, then splits<br/>documents into 1,000-character chunks with 200-character overlap."]

        EMB1["EmbeddingService<br/><br/>Uses HuggingFaceEmbeddings with<br/>BAAI/bge-small-en-v1.5 to encode each chunk.<br/>Runs inference on CPU and produces<br/>384-dimensional, L2-normalized vectors."]

        QD[("Qdrant Cloud<br/><br/>Stores embedded document chunks in the<br/>repository_chunks collection using cosine similarity.<br/>A KEYWORD payload index enables repository-scoped filtering.<br/>Deterministic UUID5 IDs support consistent<br/>point identification during re-ingestion.")]

        API --> GH
        GH <-->|"Asynchronous HTTP requests"| GHAPI
        GH -->|"Fetched files and issues"| DOC
        DOC -->|"Cleaned and chunked documents"| EMB1
        EMB1 -->|"Vectors + document metadata"| QD
    end

    subgraph QA ["2. Retrieval & Answer Generation Pipeline"]
        RET["RetrieverService<br/><br/>Receives the repository identifier and user question.<br/>Validates retrieval parameters and scopes searches<br/>to the requested repository.<br/>Returns the top 5 relevant chunks with similarity scores,<br/>using a minimum score threshold of 0.35."]

        EMB2["EmbeddingService<br/><br/>Encodes the user's natural-language question<br/>using the same BAAI/bge-small-en-v1.5 model.<br/>Produces a 384-dimensional query vector<br/>compatible with the stored document embeddings."]

        GEN["AnswerGenerator<br/><br/>Uses LangChain ChatOpenAI to communicate with OpenRouter.<br/>Formats retrieved chunks as numbered source blocks<br/>(Source [1], Source [2], etc.).<br/>Constructs a context-aware prompt that requires<br/>grounded answers, inline citations, and no invented facts.<br/>Treats repository content as untrusted input."]

        OR["OpenRouter API<br/><br/>Routes the generation request to the configured chat model.<br/>Uses the supplied system prompt and retrieved context<br/>to generate a Markdown response with source citations."]

        API -->|"Repository + question"| RET
        RET -->|"Embed question"| EMB2
        EMB2 -->|"Query vector"| QD
        QD -->|"Relevant chunks + metadata + scores"| RET
        RET -->|"Retrieved context"| GEN
        GEN <-->|"Prompt + generation response"| OR
        GEN -->|"AnswerResponse { answer, sources }"| API
    end
```

---

## Technology Stack

### Backend & AI

| Technology                                                        | Responsibility                                                                          |
| :---------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| **FastAPI & Uvicorn**                                             | Async REST API server, lifespan management, and OpenAPI schema generation               |
| **Pydantic & pydantic-settings**                                  | Request/response validation and typed environment configuration                         |
| **httpx & asyncio**                                               | Concurrent GitHub REST API fetching with semaphore-bounded parallelism                  |
| **LangChain (`core`, `huggingface`, `openai`, `text-splitters`)** | Document abstraction, recursive chunking, embedding wrapper, and LLM prompt chaining    |
| **SentenceTransformers (`BAAI/bge-small-en-v1.5`)**               | Local CPU embedding generation (384-dim, L2-normalized)                                 |
| **Qdrant**                                                        | Managed vector storage, keyword payload indexing, and repository-filtered cosine search |
| **OpenRouter**                                                    | OpenAI-compatible LLM inference endpoint for grounded answer generation                 |
| **Docker & Docker Compose**                                       | Containerized backend packaging and local service orchestration                         |

### Frontend

| Technology                             | Responsibility                                                                         |
| :------------------------------------- | :------------------------------------------------------------------------------------- |
| **Next.js 16 (App Router, Turbopack)** | Application shell, font loading, and `/api/*` backend proxy rewrites                   |
| **React 19 & TypeScript**              | Component UI and end-to-end type safety across API contracts                           |
| **Redux Toolkit & RTK Query**          | Client state (`repository`, `chat`) and backend API mutations/caching                  |
| **Tailwind CSS v4 & shadcn/ui**        | Dark glassmorphic styling, accessible tooltips, and UI primitives                      |
| **React Markdown & `remark-gfm`**      | GFM Markdown rendering (tables, lists, code blocks) with inline citation linkification |
| **Lucide React**                       | Minimalist icon set for navigation, actions, and external source links                 |

---

## Engineering Highlights

- **Bounded-Concurrency GitHub Fetching:** `GitHubService` fetches the recursive tree once per repository and downloads file blobs concurrently under `asyncio.Semaphore(10)`, avoiding sequential network bottlenecks without overwhelming GitHub rate limits.
- **Prompt-Injection Guardrails & Grounded Attribution:** Repository files and issues are treated as untrusted data in `AnswerGenerator`'s system prompt. Each retrieved chunk is numbered `Source [1]..[N]`, and the LLM is instructed to cite those IDs rather than invent URLs preventing hallucinated links.
- **Frontend Citation Resolution:** Rather than relying on the LLM to emit raw GitHub URLs, `chat-message.tsx` parses `[n]` and `[n, m]` markers outside fenced/inline code blocks and resolves them client-side against `response.sources`, guaranteeing valid GitHub URLs and hover relevance tooltips.
- **Deterministic Vector IDs for Idempotent Upserts:** `QdrantService` computes point IDs via `uuid5(NAMESPACE_URL, f"{repository}:{source}:{page_content}")`. Re-ingesting a repository overwrites identical chunks in place without creating duplicate vectors.
- **Repository-Scoped Vector Isolation:** On startup, `QdrantService.connect()` ensures a `KEYWORD` payload index on `repository`, enabling fast `FieldCondition` filtering during both semantic search (`/chat`) and full repository cleanup (`DELETE /repositories/{owner}/{name}`).
- **Zero-CORS Local Proxy Architecture:** `next.config.ts` rewrites `/api/:path*` to `BACKEND_URL`, keeping frontend requests same-origin in local development without exposing backend ports directly to the browser.

---

## API Reference

All endpoints are served by FastAPI on port `8000` (proxied by Next.js under `/api/*`).

| Method   | Route                          | Purpose                                                       |
| :------- | :----------------------------- | :------------------------------------------------------------ |
| `GET`    | `/health`                      | Service health check                                          |
| `POST`   | `/repositories/ingest`         | Fetch, chunk, embed, and index a public GitHub repository     |
| `DELETE` | `/repositories/{owner}/{name}` | Delete all indexed vectors for a repository from Qdrant       |
| `POST`   | `/chat`                        | Retrieve relevant chunks and generate a cited Markdown answer |

<details>
<summary>Representative Request & Response Payloads</summary>

**`POST /repositories/ingest`**

```json
// Request
{
  "url": "https://github.com/pallets/flask"
}

// Response (200 OK)
{
  "repository": "pallets/flask",
  "status": "completed",
  "files_processed": 142,
  "issues_processed": 85,
  "chunks_created": 1380
}
```

**`POST /chat`**

```json
// Request
{
  "repository": "pallets/flask",
  "question": "How is application configuration loaded?"
}

// Response (200 OK)
{
  "answer": "Configuration is managed through the `Config` class [1]...",
  "sources": [
    {
      "id": 1,
      "file": "src/flask/config.py",
      "url": "https://github.com/pallets/flask/blob/main/src/flask/config.py",
      "score": 0.78
    }
  ]
}
```

**`DELETE /repositories/{owner}/{name}`**

```json
// Response (200 OK)
{
  "repository": "pallets/flask",
  "status": "deleted"
}
```

</details>

---

## Getting Started

### Prerequisites

- **Python 3.12+**
- **Node.js 20+** and `npm`
- External service credentials:
  - **Qdrant Cloud** (`QDRANT_URL`, `QDRANT_API_KEY`) required for vector storage and retrieval
  - **OpenRouter** (`OPENROUTER_API_KEY`) required for answer generation
  - **GitHub Personal Access Token** (`GITHUB_TOKEN`) _optional_, recommended to raise GitHub API rate limits during ingestion

### 1. Clone the Repository

```bash
git clone https://github.com/MagMC007/RepoGuide.git
cd RepoGuide
```

### 2. Backend Setup

Create `backend/.env`:

```env
QDRANT_URL=https://your-cluster-url.qdrant.io
QDRANT_API_KEY=your_qdrant_api_key
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=meta/muse-ember-1.1:free
GITHUB_TOKEN=your_optional_github_token
```

**Option A Run locally with Python:**

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Option B Run with Docker Compose:**

```bash
cd backend
docker compose up --build
```

### 3. Frontend Setup

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=/api
BACKEND_URL=http://127.0.0.1:8000
```

Install dependencies and start the dev server:

```bash
cd frontend
npm install
npm run dev
```

### Local URLs

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://127.0.0.1:8000`
- **Swagger / OpenAPI Docs:** `http://127.0.0.1:8000/docs`

---

## Project Structure

```text
RepoGuide/
├── backend/
│   ├── main.py                      # FastAPI app & RAGPipeline lifespan hooks
│   ├── Dockerfile                   # Python 3.12 container image definition
│   ├── docker-compose.yml           # Backend service orchestration
│   ├── requirements.txt             # Pinned Python dependencies
│   ├── app/
│   │   ├── api/
│   │   │   ├── dependencies.py      # FastAPI dependency injection providers
│   │   │   ├── router.py            # Root API router aggregation
│   │   │   └── routes/              # /health, /repositories, and /chat endpoints
│   │   ├── core/config.py           # Pydantic Settings configuration
│   │   ├── rag/
│   │   │   ├── embeddings.py        # HuggingFace BGE-small embedding wrapper
│   │   │   ├── splitter.py          # RecursiveCharacterTextSplitter service
│   │   │   ├── vector_store.py      # AsyncQdrantClient collection & search ops
│   │   │   ├── retriever.py         # Repository-scoped semantic retrieval
│   │   │   ├── generator.py         # OpenRouter LLM prompt & generation
│   │   │   └── pipeline.py          # End-to-end RAGPipeline orchestration
│   │   ├── schemas/                 # Pydantic request/response contracts
│   │   └── services/                # GitHub API fetching, cleaning, orchestration
│   └── test/                        # Backend unit & integration tests
├── frontend/
│   ├── next.config.ts               # Next.js config & /api/* proxy rewrites
│   ├── public/images/               # Static visual assets
│   └── src/
│       ├── app/                     # App Router layout, global theme, main page
│       ├── components/              # Layout sidebar, repository onboarding, chat UI
│       ├── features/                # Redux slices & RTK Query API definitions
│       ├── store/                   # Redux store & client provider
│       └── lib/                     # Utility helpers
└── README.md
```

---

## Future Improvements

- **Streaming Chat Responses:** Add Server-Sent Events (SSE) / token streaming on `POST /chat` so long Markdown answers render incrementally instead of waiting for full completion.
- **Real-Time Ingestion Progress:** Replace the single synchronous `POST /repositories/ingest` response with an async background job + SSE/WebSocket progress stream for large repositories.
- **Conversation History in Prompts:** Pass recent conversation turns to `AnswerGenerator` for multi-turn follow-up questions.
- **Configurable CORS Middleware:** Wire `Settings.cors_origins` into `FastAPI`'s `CORSMiddleware` in `backend/main.py` for direct cross-origin deployments without a proxy.
- **Private Repository Support:** Add GitHub OAuth or per-session token support to index private repositories.
