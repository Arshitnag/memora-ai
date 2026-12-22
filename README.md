
# 🧠 Memora AI
### An AI Chatbot That Remembers You

Memora AI is a personal AI chatbot designed to go beyond traditional conversations. It uses long-term memory to remember useful information, understand user preferences, and provide personalized responses over time.

Built with React, FastAPI, Ollama, and Mem0.

## ✨ Features

- Persistent AI memory
- Context-aware conversations
- Memory Dashboard
- Memory Universe visualization
- User authentication with JWT
- User-specific conversations and memories
- Streaming AI responses
- Local AI inference using Ollama
- Modern dark-themed React interface

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| Vite | Build tool |
| Python | Backend |
| FastAPI | REST API |
| Mem0 | Long-term memory |
| Ollama | Local AI inference |
| Llama 3.2 | Language model |
| nomic-embed-text | Embeddings |
| Qdrant | Vector database |
| SQLite | User and conversation storage |

## 🏗️ Architecture

User → React Frontend → FastAPI Backend → Mem0 Memory → Qdrant

The backend also communicates with Ollama for AI responses.

## 🚀 Local Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- Git
- Ollama

### 1. Install AI models

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

### 2. Backend setup

```bash
cd backend
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure a secure JWT_SECRET in `.env`.

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open:

http://localhost:5173

## 🔐 Security

- Passwords are hashed.
- Authentication uses JWT.
- Conversations and memories are scoped to individual users.
- Never commit `.env` files or private credentials.

## 🌐 Deployment

Memora AI is being prepared for public deployment.

The deployment will require:
- A publicly hosted frontend.
- A hosted FastAPI backend.
- Persistent database storage.
- Hosted AI inference.
- Persistent vector memory storage.

Local Ollama and Qdrant configurations require suitable cloud replacements for public hosting.

## 📌 Project Status

Actively under development.
