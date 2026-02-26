# 🌿 Serenity — Mental Health & Wellness Chatbot

A beautiful, full-stack AI wellness chatbot with chat, mood tracking, breathing exercises, journal prompts, and AI image generation.

---

## 🚀 Quick Setup (5 minutes)

### Step 1 — Install Node.js
Download from: https://nodejs.org (choose the LTS version)

### Step 2 — Open your terminal / command prompt
Navigate to this folder:
```
cd path\to\serenity-app
```

### Step 3 — Install dependencies
```
npm install
```

### Step 4 — Set up your API keys
1. Copy the example env file:
   ```
   copy .env.example .env
   ```
2. Open `.env` in Notepad and fill in your keys:

   **ANTHROPIC_API_KEY** (required for chat):
   - Go to https://console.anthropic.com
   - Sign up / log in → API Keys → Create Key
   - Paste it in .env

   **STABILITY_API_KEY** (optional — for AI image generation):
   - Go to https://platform.stability.ai
   - Sign up → API Keys → Copy your key
   - Paste it in .env
   - ⚡ Without this, the app uses beautiful curated wellness photos instead

### Step 5 — Start the server
```
node server.js
```

### Step 6 — Open the app
Go to: **http://localhost:3000**

---

## ✨ Features

| Feature | Description |
|---|---|
| 💬 **AI Chat** | Powered by Claude — empathetic, calm wellness conversations |
| 😊 **Mood Tracker** | Select your mood to personalize responses |
| 🌬️ **Breathing Exercises** | Box, 4-7-8, and Calm breathing with animated guide |
| 📖 **Journal Prompts** | AI-curated reflective prompts refreshed on demand |
| 🎨 **Image Generation** | AI calming scene generator (Stability AI) or curated fallbacks |
| 🛡️ **Crisis Safety** | Always surfaces 988 Lifeline when needed |

---

## 📁 File Structure

```
serenity-app/
├── server.js          ← Main backend (Node.js + Express)
├── package.json       ← Dependencies
├── .env               ← Your API keys (DO NOT share this file)
├── .env.example       ← Template for .env
├── README.md          ← This file
└── public/
    └── index.html     ← Frontend UI
```

---

## ⚠️ Important Notes

- Never share your `.env` file or API keys with anyone
- This app is for wellness support only — not a replacement for professional mental health care
- In any crisis, call or text **988**

---

Made with 💚 using Claude AI + Express.js
