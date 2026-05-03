require("dotenv").config();
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fetch = require("node-fetch");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Multer — store image in memory (no disk writes)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, GIF, and WebP images are supported."));
    }
  },
});

// ─── Caption endpoint ─────────────────────────────────────────────────────────
app.post("/api/caption", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No image file provided." });
  }

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return res.status(500).json({ error: "GITHUB_TOKEN is not configured on the server." });
  }

  // Convert buffer → base64 data URI
  const base64Image = req.file.buffer.toString("base64");
  const mimeType = req.file.mimetype;

  const style = req.body.style || "descriptive";

  const promptMap = {
    descriptive: "Provide a detailed, vivid caption describing everything visible in this image — subjects, setting, mood, colors, and any notable details. Write in flowing prose.",
    alt: "Write a concise, accessibility-focused alt text for this image in one or two sentences. Be accurate and neutral.",
    social: "Write a punchy, engaging social media caption for this image. Make it catchy and suitable for Instagram or Twitter. Include 3 relevant hashtags at the end.",
    technical: "Describe this image from a technical perspective: identify objects, spatial relationships, dominant colors, estimated lighting conditions, and any text visible.",
    rawtext: "Extract and output ONLY the text visible in this image, exactly as it appears. Preserve line breaks, formatting, and punctuation. Do not add any explanation, description, or commentary — output the raw text and nothing else. If there is no text in the image, respond with: [No text found]",
  };

  const systemPrompt = promptMap[style] || promptMap.descriptive;

  try {
    const response = await fetch(
      "https://models.inference.ai.azure.com/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: systemPrompt,
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType};base64,${base64Image}`,
                    detail: "high",
                  },
                },
              ],
            },
          ],
          max_tokens: 512,
          temperature: 0.7,
        }),
      }
    );

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      console.error("GitHub Models API error:", errBody);
      return res.status(response.status).json({
        error: errBody?.error?.message || "GitHub Models API request failed.",
      });
    }

    const data = await response.json();
    const caption = data?.choices?.[0]?.message?.content?.trim();

    if (!caption) {
      return res.status(500).json({ error: "No caption returned from the model." });
    }

    return res.json({ caption });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Internal server error. Please try again." });
  }
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    tokenConfigured: !!process.env.GITHUB_TOKEN,
  });
});

// ─── Serve SPA ────────────────────────────────────────────────────────────────
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n  ✦ Image Caption AI running at http://localhost:${PORT}`);
  console.log(`  ✦ Token configured: ${!!process.env.GITHUB_TOKEN}\n`);
});