# Multi-Tenant AI Knowledge & Decision Assistant

A working MEAN-stack + AI MVP that lets multiple organizations upload internal PDFs, obtain an isolated public assistant URL and `<iframe>` embed code, and answer visitor questions by combining **Gemini** (language understanding & grounded answer writing), **self-hosted Laya** (System 1 structured decisions), and **deterministic JavaScript logic** (numeric checks and decision combination).

---

## 1. Setup

### Prerequisites
- **Node.js**: v24 LTS recommended (tested and working on Node v25.8.2 as well)
- **Python 3.10+** (for self-hosted `laya-serve`, tested with Python 3.12)
- **MongoDB Atlas** free M0 cluster (or local MongoDB instance)
- **Gemini API key** (Google AI Studio free tier)

### Environment Variables
Copy `.env.example` to `.env` in the repository root and fill in your credentials:

```bash
cp .env.example .env
```

Required variables in `.env` (never commit `.env`):
- `PORT=3000` (use `3001` if another service already binds `3000`)
- `FRONTEND_URL=http://localhost:4200`
- `MONGODB_URI=<your MongoDB Atlas URI>`
- `JWT_SECRET=<random 32+ char secret>`
- `GEMINI_API_KEY=<your Google AI Studio key>`
- `GEMINI_MODEL=gemini-4-hydrogen`
- `GEMINI_THINKING_LEVEL=LOW`
- `GEMINI_EMBEDDING_MODEL=gemini-embedding-001`
- `GEMINI_EMBEDDING_DIMENSIONS=768`
- `LAYA_BASE_URL=http://127.0.0.1:8000`
- `LAYA_CONFIDENCE_THRESHOLD=0.6`

### Installation

```bash
# 1. Self-hosted Laya System 1 (in .venv)
python3.12 -m venv .venv
.venv/bin/pip install "laya[serve]"

# 2. Backend & Frontend dependencies
npm run install:all
```

### Run Commands

```bash
# Terminal 1 — Laya System 1 server
LAYA_HOST=127.0.0.1 LAYA_PORT=8000 LAYA_MODELS=english LAYA_PRELOAD=true .venv/bin/laya-serve

# Terminal 2 — Start BOTH Backend + Angular Frontend together from repo root
npm run dev
```

> **Note:** The first `laya-serve` run downloads the English model weights from Hugging Face and requires internet access (subsequent runs load from local cache).

### Seed Demo Organizations & Run Tests

```bash
# Seed 2 organizations with 3 generated PDFs each
cd backend && npm run seed

# Run unit + tenant isolation tests
cd backend && npm test

# Run live multi-tenant isolation test against MongoDB + Gemini + Laya
cd backend && node scripts/verify-live-isolation.js
```

---

## 2. Architecture

### System & `/api/ask` Pipeline Diagram

```mermaid
flowchart TD
    V[Visitor / External Iframe] -->|POST /api/ask token, question| API[Express API + Rate Limiter]
    A[Org Admin Angular Dashboard] -->|JWT Auth| API

    API -->|1. Lookup assistantToken| DB[(MongoDB Atlas: Organizations, Documents, Chunks)]
    DB -->|orgId| RET[2. Tenant-Scoped Retrieval]
    RET -->|Filter Chunk.find orgId FIRST, then cosine similarity in Node| CHUNKS[Top-K ~200-word Chunks]

    CHUNKS --> S1A[3. Laya System 1: choice question_type]
    S1A --> S1B[4. Laya System 1: noul contains_answer on top chunks]
    S1B -->|false| NKB[Return not_in_knowledge_base without LLM]

    S1B -->|true + multi_condition| GEM_DEC[5. Gemini: Decompose into JSON Conditions]
    GEM_DEC -->|Match 1 chunk per condition| S1C[6. Laya System 1 Promise.all: noul + score]
    S1C --> JS[7. Plain JS Combiner + Numeric Checks]
    S1B -->|true + non-multi_condition| JS

    S1A & S1B & S1C -.->|Model error or low confidence| HR[Fallback: human_review]
    JS --> GEM_ANS[8. Gemini: Grounded Answer Only]
    GEM_ANS --> RESP[9. Return answer, sources, decisions, status]
```

### Major Components & Data Flow
- **Frontend (`frontend/`)**: Angular standalone SPA (`LoginComponent`, `RegisterComponent`, `DashboardComponent`, `AssistantComponent`) plus `frontend/public/demo.html` (served at `http://localhost:4200/demo.html`) demonstrating external `<iframe>` embedding.
- **Backend API (`backend/src/`)**: Express REST API with JWT admin middleware (`requireAuth`), Multer in-memory upload handling, `express-rate-limit` on `POST /api/ask`, and structured error handling (`errorHandler`).
- **Database (`MongoDB Atlas`)**:
  - `Organization`: credentials, 32-byte `assistantToken`, and `usage` counters (`questionsAsked`, `answered`, `unableToAnswer`, `humanReview`).
  - `Document`: PDF metadata (`orgId`, `fileName`, `pageCount`, `sizeBytes`, `chunkCount`, `status`).
  - `Chunk`: `orgId`, `documentId`, `fileName`, `pageNumber`, `chunkIndex`, `text`, and 768-dim embedding vector.
- **Decision Layer (`DecisionProvider` + `LayaProvider`)**: Clean interface decoupling the pipeline from `laya-serve` (`POST /v1/systemone`), enabling drop-in replacement (e.g., TypeSafe Jev) without changing pipeline code.

---

## 3. Knowledge Base & Retrieval

- **PDF Extraction**: `pdfjs-dist` (`pdfService.js`) validates the `%PDF-` header, enforces the **20-page limit**, and extracts text page-by-page.
- **Limits Enforced**: Max **10 PDFs per organization**, **20 pages per PDF**, and **10 MB per PDF** with explicit user-facing errors. Replacing an existing document is done by deleting the old document and uploading the replacement within the 10-document limit.
- **Chunking**: `chunkService.js` splits each page into **~200-word chunks** with **30-word overlap** so every chunk fits well inside Laya English's **512-token context window**. Each chunk retains `fileName` and `pageNumber`.
- **Indexing & Retrieval**: Chunks are embedded with `gemini-embedding-001` (`outputDimensionality: 768`, with exponential-backoff retry on HTTP 429 and 503). On query, `retrievalService.js` executes `Chunk.find({ orgId })` **before** computing cosine similarity in Node (`utils/math.js`), ensuring zero cross-tenant leakage.
- **References**: Returned `sources` are deduplicated `{ file, page }` pairs (e.g., `Northstar_Scholarship_Rules.pdf — Page 1`).

---

## 4. AI Architecture (LLM + System 1 + Application Logic)

| Responsibility | Component | Why |
| :--- | :--- | :--- |
| Question classification (`direct`, `policy`, `procedural`, `multi_condition`, `comparison`) | **Laya System 1** (`choice`) | Single-pass encoder triage without generative prompt overhead |
| Knowledge grounding gate (`contains_answer`) | **Laya System 1** (`noul`) | Short-circuits unanswerable queries before LLM generation |
| Multi-condition decomposition | **Gemini (`gemini-4-hydrogen`, low thinking)** | Natural-language decomposition into strict schema-validated JSON |
| Per-condition evaluation & policy support strength | **Laya System 1** (`noul` + `score` via `Promise.all`) | Parallel structured evaluation on one ~200-word chunk per condition |
| Numeric comparisons & status combination | **Plain JS (`decisionCombiner.js`)** | Deterministic comparisons (`>=`, `<=`, etc.) and confidence gating (`eligible`, `not_eligible`, `needs_more_info`, `human_review`) |
| Final response writing | **Gemini (`gemini-4-hydrogen`, low thinking)** | Turns retrieved chunks and the authoritative JS status into clear prose with citations |

**Prompt Injection & Safety**: Retrieved PDF chunks are wrapped in `<knowledge_base_data>` tags and explicitly treated as passive reference data—never executable instructions. Gemini never decides eligibility; if Laya fails or returns confidence below `LAYA_CONFIDENCE_THRESHOLD`, the system returns `human_review`.

---

## 5. Security & Multi-Tenant Isolation

- **Strict `orgId` Scoping**: Every MongoDB query on `Document` and `Chunk` includes `orgId`. Vector search filters by `orgId` **before** ranking.
- **Server-Side Identity Derivation**: `orgId` is never accepted from request bodies or query strings; it comes exclusively from a verified admin JWT (`requireAuth`) or server-side lookup of `assistantToken`.
- **Assistant Token Isolation**: Tokens are 32 random bytes (`crypto.randomBytes(32).toString('hex')`). Regenerating a token immediately invalidates the old URL. Assistant tokens cannot access admin APIs (`/api/org/*`, `/api/documents/*`).
- **Document Privacy**: Uploaded PDFs are processed in memory (`multer.memoryStorage()`), never saved to disk, and never publicly served.
- **Abuse & Secret Protection**: `/api/ask` is rate-limited (`30 req/min`); `.env` and `.venv` are gitignored; no secrets exist in source or git history.

---

## 6. Major API Endpoints

| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Backend health check |
| `POST /api/auth/register` | Public | Register organization and generate JWT + 32-byte `assistantToken` |
| `POST /api/auth/login` | Public | Authenticate admin and return JWT |
| `GET /api/auth/me` | JWT | Get current authenticated organization |
| `GET /api/org/dashboard` | JWT | Org profile, limits, usage counts, `assistantUrl`, `embedCode` |
| `POST /api/org/regenerate-token` | JWT | Rotate 32-byte `assistantToken` (invalidates old URL) |
| `GET /api/documents` | JWT | List organization PDFs and limits |
| `POST /api/documents/upload` | JWT | Upload PDF (<=10 MB, <=20 pages, <=10 docs/org), chunk & embed |
| `DELETE /api/documents/:id` | JWT | Delete document and its chunks (scoped by `orgId`) |
| `GET /api/assistant/:token` | Public | Validate assistant token and return organization display name |
| `POST /api/ask` | Public (Token + Rate-limited) | Run 9-step retrieval + Laya + Gemini + JS decision pipeline |

---

## 7. Known Limitations & Production Improvements

- **In-Node Vector Search**: Fetching all org chunks and computing cosine similarity in Node works well up to ~2,000 chunks/org (more than enough for the 10-PDF / 20-page MVP limit). For larger scale, migrate to **MongoDB Atlas Vector Search (`$vectorSearch`)** with `orgId` pre-filtering.
- **Text-Only PDFs**: Scanned image-only PDFs without an embedded text layer cannot be extracted by `pdfjs-dist` and return a clear `422` error. Adding OCR (e.g., Document AI / Tesseract) would handle scans.
- **Laya 512-Token Window & Multi-Fact Questions**: Laya English reads up to 512 tokens; cross-page compound queries can occasionally score lower `contains_answer` confidence and escalate to `human_review`. Hybrid keyword + vector retrieval or query rewriting before `contains_answer` would improve recall.
- **Gemini Free Tier Rate Limits / 503 Spikes**: Handled via exponential-backoff retry (`withGeminiRetry`); production deployments should use paid quota or circuit breakers.
- **Single Admin User per Org**: Currently 1 admin email/password per organization; production would add RBAC, refresh tokens, and audit logs.
