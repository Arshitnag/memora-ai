# 🧠 Memora AI
### An AI Chatbot That Remembers You

Memora AI is a personal AI chatbot designed to go beyond traditional conversations. Unlike conventional chatbots that forget previous interactions, Memora AI uses **long-term memory** to remember useful information, understand user preferences, and provide more personalized responses over time.

Built with React, FastAPI, Ollama, and Mem0, Memora AI combines conversational AI with persistent memory to create a more context-aware conversational experience.

---

## ✨ Features

- **Persistent AI Memory:** Stores relevant information from conversations and retrieves it when needed.
- **Context-Aware Conversations:** Uses previously stored memories to generate more personalized responses.
- **Memory Dashboard:** View stored memories through a dedicated interface.
- **User-Based Memory:** Organizes memories using user IDs.
- **Local AI Inference:** Uses Ollama to run language models locally.
- **Modern Chat Interface:** Clean, dark-themed React frontend.
- **FastAPI Backend:** Provides API endpoints for chat and memory retrieval.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend interface |
| Vite | Frontend development and build tool |
| Python | Backend development |
| FastAPI | REST API |
| Mem0 | Long-term AI memory |
| Ollama | Local AI inference |
| Llama 3.2 | Language model |
| nomic-embed-text | Text embeddings |
| Qdrant | Vector database |

## 🏗️ Architecture

```text
                  ┌──────────────────────┐
                  │       User           │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │    React Frontend    │
                  │   Chat + Dashboard   │
                  └──────────┬───────────┘
                             │
                         REST API
                             │
                             ▼
                  ┌──────────────────────┐
                  │    FastAPI Backend   │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │    Mem0 Memory       │
                  │  Retrieve & Store    │
                  └──────────┬───────────┘
                             │
                  ┌──────────┴───────────┐
                  ▼                      ▼
          ┌──────────────┐      ┌────────────────┐
          │   Qdrant     │      │     Ollama     │
          │ Vector Store │      │   Llama 3.2    │
          └──────────────┘      └────────────────┘
```

### How It Works

1. The user sends a message through the React interface.
2. The FastAPI backend receives the message.
3. Mem0 searches for relevant memories associated with the user.
4. Retrieved memories are added to the conversational context.
5. Oll
