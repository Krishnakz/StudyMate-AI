import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import { createDocumentStore } from "./document-store.mjs";

dotenv.config();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const documents = createDocumentStore();
const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Gemini AI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Middleware
app.use(cors());
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Chat API
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (typeof message !== "string" || !message.trim() || message.length > 12000) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: message,
      config: {
        systemInstruction: `
You are StudyMate AI, an intelligent AI Study Assistant.

Your role is to help students learn and understand topics easily.

Rules:
- Explain concepts clearly and accurately.
- Use simple language.
- Give examples whenever useful.
- Structure long answers with headings and bullet points.
- Help with programming, science, mathematics, history and other academic subjects.
- If the student asks for a quiz, generate questions and provide answers separately.
- Encourage learning instead of simply giving answers without explanation.
        `,
      },
    });

    res.json({
      reply: response.text,
    });

  } catch (error) {
    console.error("Gemini API Error:", error);

    res.status(500).json({
      error: "Sorry, something went wrong. Please try again.",
    });
  }
});
// PDF Upload API
app.post("/api/upload-pdf", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "Please upload a PDF file."
      });
    }

    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({
        error: "Only PDF files are allowed."
      });
    }

    if (req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
      return res.status(400).json({ error: "The file is not a valid PDF." });
    }
    const parser = new PDFParse({ data: req.file.buffer });
    let pdfData;
    try {
      pdfData = await parser.getText();
    } finally {
      await parser.destroy();
    }
    if (typeof pdfData.text !== "string" || !pdfData.text.trim()) {
      return res.status(400).json({ error: "No readable PDF text found." });
    }
    let documentId;
    try {
      documentId = documents.put(req.file.originalname, pdfData.text);
    } catch {
      return res.status(400).json({ error: "Document text exceeds the processing limit." });
    }
    res.json({ success: true, message: "PDF uploaded successfully!", fileName: req.file.originalname, documentId });

  } catch (error) {
    console.error("PDF Upload Error:", error);

    res.status(500).json({
      error: "Unable to read this PDF."
    });
  }
});


// Ask questions about uploaded PDF
app.post("/api/chat-pdf", async (req, res) => {
  try {
    const { question, documentId } = req.body;
    const document = documents.get(documentId);

    if (!document) {
      return res.status(400).json({
        error: "Document expired or missing. Please upload your PDF again."
      });
    }

    if (typeof question !== "string" || !question.trim() || question.length > 12000) {
      return res.status(400).json({
        error: "Question is required."
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
You are StudyMate AI.

Answer the student's question using the PDF content below.

PDF Name: ${document.name}

PDF Content:
${document.text}

Student Question:
${question}

Rules:
- Answer mainly based on the provided PDF.
- Explain clearly and simply.
- If the answer is not available in the PDF, clearly say so.
      `
    });

    res.json({
      reply: response.text
    });

  } catch (error) {
    console.error("PDF Chat Error:", error);

    res.status(500).json({
      error: "Sorry, something went wrong while analyzing the PDF."
    });
  }
});

// Explicitly discard a client's document token when requested.
app.delete("/api/document/:id", (req, res) => {
  documents.remove(req.params.id);
  res.status(204).end();
});
app.use((error, req, res, next) => {
  if (error?.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Maximum PDF size is 10 MB." });
  if (error?.type === "entity.too.large") return res.status(413).json({ error: "Request is too large." });
  res.status(400).json({ error: "Invalid request." });
});

// Start server
app.listen(PORT, () => {
  console.log(`StudyMate AI running on http://localhost:${PORT}`);
});