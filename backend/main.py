import os

from dotenv import load_dotenv
from fastapi import FastAPI
from pydantic import BaseModel
from openai import OpenAI
from mem0 import Memory

load_dotenv()

app = FastAPI(title="Memora AI")

# AI client
client = OpenAI(
    api_key=os.getenv("OPENAI_API_KEY")
)

# Mem0 memory
memory = Memory()


class ChatRequest(BaseModel):
    message: str
    user_id: str = "default_user"


@app.get("/")
def home():
    return {
        "message": "Memora AI with memory is running 🧠"
    }


@app.post("/chat")
def chat(request: ChatRequest):

    # 1. Search relevant memories
    memories = memory.search(
        query=request.message,
        filters={"user_id": request.user_id},
        top_k=5
    )

    # 2. Convert memories into text
    memory_text = "\n".join(
        f"- {item['memory']}"
        for item in memories.get("results", [])
    )

    # 3. Create AI prompt
    system_prompt = f"""
You are Memora AI, a helpful personal AI assistant.

Use the following memories about the user when they are relevant.

USER MEMORIES:
{memory_text}

If a memory is not relevant, ignore it.
Do not claim to remember something that is not present.
"""

    # 4. Generate AI response
    response = client.responses.create(
        model="gpt-5-mini",
        instructions=system_prompt,
        input=request.message
    )

    assistant_response = response.output_text

    # 5. Save conversation to Mem0
    memory.add(
        [
            {
                "role": "user",
                "content": request.message
            },
            {
                "role": "assistant",
                "content": assistant_response
            }
        ],
        user_id=request.user_id
    )

    return {
        "reply": assistant_response,
        "memories_used": memories.get("results", [])
    }