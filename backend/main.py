import requests
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI
from pydantic import BaseModel
from mem0 import Memory

app = FastAPI(title="Memora AI")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# Ollama
# -----------------------------
OLLAMA_URL = "http://localhost:11434"
OLLAMA_MODEL = "llama3.2"

# -----------------------------
# Mem0 - completely local
# -----------------------------
memory = Memory.from_config({
    "vector_store": {
        "provider": "qdrant",
        "config": {
            "collection_name": "memora_local_768",
            "embedding_model_dims": 768,
        },
    },
    "llm": {
        "provider": "ollama",
        "config": {
            "model": "llama3.2",
            "temperature": 0,
            "max_tokens": 2000,
            "ollama_base_url": OLLAMA_URL,
        },
    },
    "embedder": {
        "provider": "ollama",
        "config": {
            "model": "nomic-embed-text",
            "ollama_base_url": OLLAMA_URL,
        },
    },
})

# -----------------------------
# Request model
# -----------------------------
class ChatRequest(BaseModel):
    message: str
    user_id: str


# -----------------------------
# Chat endpoint
# -----------------------------
@app.post("/chat")
def chat(request: ChatRequest):

    # 1. Get previous memories
    memories = memory.search(
    request.message,
    filters={"user_id": request.user_id},
)
    # 2. Build memory context
    memory_text = ""

    if memories and "results" in memories:
        memory_text = "\n".join(
            item["memory"]
            for item in memories["results"]
        )

    # 3. Ask Ollama
    prompt = f"""
You are Memora AI, a personal AI assistant.

Known memories about the user:
{memory_text}

User:
{request.message}

Answer naturally and use the known memories when relevant.
"""

    response = requests.post(
        f"{OLLAMA_URL}/api/generate",
        json={
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "stream": False,
        },
    )

    response.raise_for_status()

    assistant_response = response.json()["response"]

    # 4. Save conversation to memory
    memory.add(
        [
            {
                "role": "user",
                "content": request.message,
            },
            {
                "role": "assistant",
                "content": assistant_response,
            },
        ],
        user_id=request.user_id,
    )

    return {
        "response": assistant_response,
        "user_id": request.user_id,
        "memories": memories,
    }

@app.get("/memories/{user_id}")
def get_memories(user_id: str):
    memories = memory.get_all(
        filters={"user_id": user_id}
    )

    return {
        "user_id": user_id,
        "memories": memories
    }
