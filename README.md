# CaptionAI — GitHub Models Powered Image Captioning

A professional, full-stack image captioning tool that uses the **GitHub Models API** (GPT-4o Vision) to generate AI captions from uploaded images.

---

## 📁 Project Structure

```
image-caption-ai/
├── public/
│   ├── index.html       ← Main HTML page
│   ├── style.css        ← All styles (dark editorial theme)
│   └── script.js        ← Frontend logic (drag/drop, API calls, clipboard)
├── server.js            ← Express backend + GitHub Models API proxy
├── package.json         ← Node.js dependencies
├── .env                 ← Your secrets (NOT committed to git)
├── .env.example         ← Template for environment variables
└── README.md            ← This file
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** v18 or later
- A **GitHub Personal Access Token** with GitHub Models access

### 2. Get a GitHub Token
1. Go to https://github.com/settings/tokens
2. Click **"Generate new token (classic)"**
3. Give it a name like `CaptionAI`
4. **No special scopes are needed** for GitHub Models — just generate the token
5. Copy the token

### 3. Install & Configure
```bash
# Clone or download the project
cd image-caption-ai

# Install dependencies
npm install

# Set up your environment
cp .env.example .env
```

Open `.env` and paste your token:
```
GITHUB_TOKEN=ghp_your_token_here
```

### 4. Run
```bash
# Production
npm start

# Development (auto-restart on changes)
npm run dev
```

Open http://localhost:3000 in your browser.

---

## 🎨 Features

| Feature | Detail |
|---|---|
| **Drag & Drop Upload** | Drop images directly onto the zone |
| **4 Caption Styles** | Descriptive, Alt Text, Social Media, Technical |
| **One-click Copy** | Copies caption to clipboard instantly |
| **Word Count** | Shown in real time |
| **API Status Badge** | Live server health check in header |
| **10 MB limit** | Enforced on both client and server |
| **Error handling** | Clear messages for all failure cases |

---

## 🔌 API Endpoints

### `POST /api/caption`
Upload an image and receive a caption.

**Request:** `multipart/form-data`
- `image` — Image file (JPEG, PNG, GIF, WebP)
- `style` — One of `descriptive`, `alt`, `social`, `technical`

**Response:**
```json
{ "caption": "A golden retriever sits on a sunlit porch..." }
```

### `GET /api/health`
Check if the server is running and the token is configured.

```json
{ "status": "ok", "tokenConfigured": true }
```

---

## 🤖 Powered By

- **[GitHub Models](https://github.com/marketplace/models)** — AI model inference
- **GPT-4o Vision** — Image understanding model
- **Express.js** — Lightweight Node.js server
- **Multer** — Multipart form handling

---

## ⚠️ Important Notes

- Images are processed in memory and **never stored on disk**
- Your `GITHUB_TOKEN` is kept server-side; it is never exposed to the browser
- Rate limits depend on your GitHub Models plan