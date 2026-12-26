# StudyMate AI — conversational learning and PDF Q&A

A browser-based learning assistant built with Node.js, Express and Gemini. Its chat endpoint explains concepts, offers examples, and can generate quizzes with separate answers through prompt instructions. Its PDF workflow extracts study-material text and sends the selected material and a question to Gemini for context-based answers.

## Architecture
- `POST /api/chat`: learner's message → Gemini 2.5 Flash with educational system instructions → JSON response.
- `POST /api/upload-pdf`: Multer memory upload (10 MB limit), PDF MIME check, PDFParse text extraction.
- `POST /api/chat-pdf`: extracted document text + student question → Gemini response.
- Express serves the frontend from `public/`.

## Local reproduction
1. Install Node.js and clone the repository.
2. Run `npm ci`.
3. Create a local `.env` with `GEMINI_API_KEY=your_own_key` and optionally `PORT=3000`. Never commit it.
4. Run `npm start` from the repository root; open http://localhost:3000/.
5. Try a conceptual question, quiz request, and a small synthetic PDF. Ask a question whose answer is absent from the PDF and check the response. Avoid personal or confidential material.

## Important limitations
This is a single-user prototype: the current server keeps the most recently uploaded document in shared process memory. Do not use the public service for private PDFs or multi-user workloads without session isolation, upload validation, limits, and security hardening. Document text is sent to Gemini and AI answers can make mistakes. No formal educational or factual accuracy benchmark is claimed.
