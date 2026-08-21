import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";
import { PDFParse } from "pdf-parse";

dotenv.config();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// Uploaded PDF text temporary-ah store pannum
let uploadedPdfText = "";
let uploadedPdfName = "";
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
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Chat API
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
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

   const parser = new PDFParse({
  data: req.file.buffer
});

const pdfData = await parser.getText();

uploadedPdfText = pdfData.text;
uploadedPdfName = req.file.originalname;

await parser.destroy();
    res.json({
      success: true,
      message: "PDF uploaded successfully!",
      fileName: uploadedPdfName
    });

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
    const { question } = req.body;

    if (!uploadedPdfText) {
      return res.status(400).json({
        error: "Please upload a PDF first."
      });
    }

    if (!question) {
      return res.status(400).json({
        error: "Question is required."
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
You are StudyMate AI.

Answer the student's question using the PDF content below.

PDF Name: ${uploadedPdfName}

PDF Content:
${uploadedPdfText}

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

// Start server
app.listen(PORT, () => {
  console.log(`StudyMate AI running on http://localhost:${PORT}`);
});