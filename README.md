# StudyMate AI — conversational learning and PDF Q&A

A browser-based learning assistant built with Node.js, Express and Gemini. Its chat endpoint explains concepts, offers examples, and can generate quizzes with separate answers through prompt instructions. Its PDF workflow extracts study-material text and sends the selected material and a question to Gemini for context-based answers.

## Architecture
- `POST /api/chat`: learner's message → Gemini 2.5 Flash with educational system instructions → JSON response.
- `POST /api/upload-pdf`: Multer memory upload (10 MB limit), PDF MIME and signature checks, PDFParse text extraction; the server returns a random per-upload token.
- `POST /api/chat-pdf`: the token selects only that upload's extracted text + student question → Gemini response.
- Express serves the frontend from `public/`.

## Local reproduction
1. Install Node.js and clone the repository.
2. Run `npm ci`.
3. Create a local `.env` with `GEMINI_API_KEY=your_own_key` and optionally `PORT=3000`. Never commit it.
4. Run `npm start` from the repository root; open http://localhost:3000/.
5. Try a conceptual question, quiz request, and a small synthetic PDF. Ask a question whose answer is absent from the PDF and check the response. Avoid personal or confidential material.

## Important limitations
Document text now uses distinct, random per-upload bearer tokens instead of a single global document. The process-local store limits entries and characters, expires access after 30 minutes, and supports explicit deletion. The client clears its token on removal or chat reset. This is still a prototype, not authenticated multi-tenant storage: do not use private PDFs or confidential workloads. Document text is sent to Gemini and AI answers can make mistakes. No formal educational or factual accuracy benchmark is claimed.

## Reproducible checks
Run `node --test document-store.test.mjs` (Node 20+) from the root. On 2026-12-26 all 4 tests passed locally: per-upload isolation, expiration, explicit deletion, and bounded storage/text validation. No AI credentials or private documents are needed. The server and browser scripts also passed Node syntax checks; end-to-end Gemini and PDF parser integration still requires local setup and an authorized key.

Use the placeholder-only `.env.example` to create a local `.env`. If an earlier key was committed, revoke/rotate it; removing a file does not erase Git history.
