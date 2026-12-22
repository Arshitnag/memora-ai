

import json
import logging
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from groq import Groq
from mem0 import Memory
from pydantic import BaseModel, Field

from auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from db import get_connection, init_db


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("memora")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv(
    "GROQ_MODEL",
    "openai/gpt-oss-20b",
)

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not configured.")

groq_client = (
    Groq(api_key=GROQ_API_KEY)
    if GROQ_API_KEY
    else None
)


# --------------------------------------------------
# MEMORY CONFIGURATION - NEON PGVECTOR
# --------------------------------------------------

memory = Memory.from_config(
    {
        "vector_store": {
            "provider": "pgvector",
            "config": {
                "collection_name": "memora_cloud_768",
                "embedding_model_dims": 768,
                "connection_string": DATABASE_URL,
                "hnsw": True,
                "minconn": 1,
                "maxconn": 3,
            },
        },
        "llm": {
            "provider": "groq",
            "config": {
                "model": GROQ_MODEL,
                "temperature": 0,
                "max_tokens": 2000,
            },
        },
        "embedder": {
            "provider": "gemini",
            "config": {
                "model": "models/gemini-embedding-001",
                "embedding_dims": 768,
                "api_key": GOOGLE_API_KEY,
            },
        },
    }
)


# --------------------------------------------------
# APPLICATION LIFESPAN
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Memora AI...")

    init_db()

    logger.info("Database initialized.")

    yield

    logger.info("Memora AI shutting down.")


app = FastAPI(
    title="Memora AI",
    description="Your personal AI with long-term memory.",
    version="2.0.0",
    lifespan=lifespan,
)


# --------------------------------------------------
# CORS
# --------------------------------------------------


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://memora-ai-frontend-pied.vercel.app",
        "https://memora-ai-frontend-u9m8mjx1p-arshitnag.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class AuthRequest(BaseModel):
    username: str = Field(min_length=3, max_length=40)
    password: str = Field(min_length=6, max_length=128)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    conversation_id: str | None = Field(
        default=None,
        max_length=64,
    )


class ConversationCreate(BaseModel):
    title: str | None = Field(
        default=None,
        max_length=100,
    )


# --------------------------------------------------
# UTILITIES
# --------------------------------------------------

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def health_payload():
    return {
        "status": "ok",
        "ai_provider": "groq",
        "model": GROQ_MODEL,
        "groq_configured": bool(GROQ_API_KEY),
        "gemini_configured": bool(GOOGLE_API_KEY),
        "memory": "configured",
    }


# --------------------------------------------------
# HEALTH ROUTES
# --------------------------------------------------

@app.get("/")
def root():
    return {
        "message": "Welcome to Memora AI",
        **health_payload(),
    }


@app.get("/health")
def health():
    return health_payload()


# --------------------------------------------------
# AUTHENTICATION
# --------------------------------------------------

@app.post("/auth/register")
def register(body: AuthRequest):

    username = body.username.strip().lower()

    if not username:
        raise HTTPException(
            status_code=400,
            detail="Username cannot be empty",
        )

    user_id = str(uuid.uuid4())

    try:
        with get_connection() as conn:

            existing = conn.execute(
                "SELECT id FROM users WHERE username = ?",
                (username,),
            ).fetchone()

            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="Username already taken",
                )

            conn.execute(
                """
                INSERT INTO users (id, username, password_hash)
                VALUES (?, ?, ?)
                """,
                (
                    user_id,
                    username,
                    hash_password(body.password),
                ),
            )

    except HTTPException:
        raise

    except Exception:
        logger.exception("Registration failed")

        raise HTTPException(
            status_code=500,
            detail="Registration failed",
        )

    token = create_access_token(user_id, username)

    return {
        "token": token,
        "user": {
            "id": user_id,
            "username": username,
        },
    }


@app.post("/auth/login")
def login(body: AuthRequest):

    username = body.username.strip().lower()

    with get_connection() as conn:

        row = conn.execute(
            """
            SELECT id, username, password_hash
            FROM users
            WHERE username = ?
            """,
            (username,),
        ).fetchone()

    if not row or not verify_password(
        body.password,
        row["password_hash"],
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password",
        )

    token = create_access_token(
        row["id"],
        row["username"],
    )

    return {
        "token": token,
        "user": {
            "id": row["id"],
            "username": row["username"],
        },
    }


@app.get("/auth/me")
def me(user=Depends(get_current_user)):

    return {
        "id": user["id"],
        "username": user["username"],
    }


# --------------------------------------------------
# CONVERSATION HELPERS
# --------------------------------------------------

def get_conversation_for_user(
    conn,
    conversation_id: str,
    user_id: str,
):

    row = conn.execute(
        """
        SELECT *
        FROM conversations
        WHERE id = ? AND user_id = ?
        """,
        (conversation_id, user_id),
    ).fetchone()

    if not row:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )

    return row


def create_conversation(
    conn,
    user_id: str,
    title: str,
):

    conversation_id = str(uuid.uuid4())

    conn.execute(
        """
        INSERT INTO conversations
        (id, user_id, title, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (
            conversation_id,
            user_id,
            title,
            now_iso(),
        ),
    )

    return conversation_id


def add_message(
    conn,
    conversation_id: str,
    role: str,
    content: str,
):

    conn.execute(
        """
        INSERT INTO messages
        (id, conversation_id, role, content, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            str(uuid.uuid4()),
            conversation_id,
            role,
            content,
            now_iso(),
        ),
    )


# --------------------------------------------------
# CONVERSATION ROUTES
# --------------------------------------------------

@app.get("/conversations")
def list_conversations(
    user=Depends(get_current_user),
):

    with get_connection() as conn:

        rows = conn.execute(
            """
            SELECT id, title, created_at
            FROM conversations
            WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (user["id"],),
        ).fetchall()

    return {
        "conversations": [
            {
                "id": row["id"],
                "title": row["title"],
                "created_at": row["created_at"],
            }
            for row in rows
        ]
    }


@app.post("/conversations")
def new_conversation(
    body: ConversationCreate,
    user=Depends(get_current_user),
):

    title = (
        (body.title or "New conversation").strip()
        or "New conversation"
    )

    with get_connection() as conn:

        conversation_id = create_conversation(
            conn,
            user["id"],
            title,
        )

    return {
        "id": conversation_id,
        "title": title,
    }


@app.get("/conversations/{conversation_id}/messages")
def conversation_messages(
    conversation_id: str,
    user=Depends(get_current_user),
):

    with get_connection() as conn:

        get_conversation_for_user(
            conn,
            conversation_id,
            user["id"],
        )

        rows = conn.execute(
            """
            SELECT id, role, content, created_at
            FROM messages
            WHERE conversation_id = ?
            ORDER BY created_at ASC
            """,
            (conversation_id,),
        ).fetchall()

    return {
        "messages": [
            {
                "id": row["id"],
                "role": row["role"],
                "content": row["content"],
                "created_at": row["created_at"],
            }
            for row in rows
        ]
    }


# --------------------------------------------------
# MEMORY HELPERS
# --------------------------------------------------

def extract_memories(raw) -> list[dict]:

    if not raw:
        return []

    if isinstance(raw, list):
        items = raw

    elif isinstance(raw, dict):
        items = (
            raw.get("results")
            or raw.get("memories")
            or raw.get("data")
            or []
        )

        if isinstance(items, dict):
            items = (
                items.get("results")
                or items.get("memories")
                or []
            )

    else:
        items = []

    memories = []

    for item in items:

        if isinstance(item, str):

            memories.append({
                "id": None,
                "memory": item,
            })

            continue

        if not isinstance(item, dict):
            continue

        content = (
            item.get("memory")
            or item.get("text")
            or item.get("content")
            or ""
        )

        if not isinstance(content, str):
            continue

        if content.strip():

            memories.append({
                "id": item.get("id"),
                "memory": content.strip(),
            })

    return memories


def search_memories(
    query: str,
    user_id: str,
):

    try:

        return memory.search(
            query,
            filters={"user_id": user_id},
        )

    except TypeError:

        try:

            return memory.search(
                query,
                user_id=user_id,
            )

        except Exception:

            logger.exception("Memory search failed")
            return []

    except Exception:

        logger.exception("Memory search failed")
        return []


def save_memories(
    message: str,
    assistant_response: str,
    user_id: str,
):

    try:

        memory.add(
            [
                {
                    "role": "user",
                    "content": message,
                },
                {
                    "role": "assistant",
                    "content": assistant_response,
                },
            ],
            user_id=user_id,
        )

        logger.info("Conversation memory saved.")

    except Exception:

        logger.exception("Memory storage failed")


# --------------------------------------------------
# CHAT ROUTE
# --------------------------------------------------

@app.post("/chat")
def chat(
    request: ChatRequest,
    user=Depends(get_current_user),
):

    user_id = user["id"]
    message = request.message.strip()

    if not message:

        raise HTTPException(
            status_code=400,
            detail="Message is required",
        )

    if groq_client is None:

        raise HTTPException(
            status_code=503,
            detail="Groq API is not configured.",
        )

    # Create or retrieve conversation.

    with get_connection() as conn:

        if request.conversation_id:

            get_conversation_for_user(
                conn,
                request.conversation_id,
                user_id,
            )

            conversation_id = request.conversation_id

        else:

            title = message[:48] + (
                "…" if len(message) > 48 else ""
            )

            conversation_id = create_conversation(
                conn,
                user_id,
                title,
            )

        add_message(
            conn,
            conversation_id,
            "user",
            message,
        )

    # Retrieve relevant memories.

    memories = search_memories(
        message,
        user_id,
    )

    memory_items = extract_memories(memories)

    memory_text = "\n".join(
        item["memory"]
        for item in memory_items
        if item["memory"]
    )

    # Build AI prompt.

    prompt = f"""
You are Memora AI, a personal AI assistant with long-term memory.

Your purpose is to provide helpful, natural and context-aware responses.

Use the following memories when they are relevant to the user's question.

Do not invent personal information.

If a memory is irrelevant, ignore it.

KNOWN MEMORIES ABOUT THE USER:

{memory_text if memory_text else "No relevant memories found."}

CURRENT USER MESSAGE:

{message}

Respond naturally, accurately and conversationally.
"""

    # --------------------------------------------------
    # STREAMING RESPONSE
    # --------------------------------------------------

    def event_stream():

        yield (
            f"data: {json.dumps({'conversation_id': conversation_id})}\n\n"
        )

        assistant_chunks = []

        try:

            stream = groq_client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are Memora AI, a helpful personal AI "
                            "assistant. Use relevant memories to "
                            "personalize your answers. Do not invent "
                            "personal information."
                        ),
                    },
                    {
                        "role": "user",
                        "content": prompt,
                    },
                ],
                temperature=0.7,
                max_tokens=2000,
                stream=True,
            )

            for chunk in stream:

                if not chunk.choices:
                    continue

                token = chunk.choices[0].delta.content or ""

                if token:

                    assistant_chunks.append(token)

                    yield (
                        "data: "
                        + json.dumps({"token": token})
                        + "\n\n"
                    )

        except Exception:

            logger.exception("Groq streaming failed")

            yield (
                "data: "
                + json.dumps({
                    "error": (
                        "Unable to generate a response. "
                        "Please try again."
                    )
                })
                + "\n\n"
            )

            return

        # Combine generated tokens.

        assistant_response = "".join(
            assistant_chunks
        ).strip()

        if not assistant_response:

            yield (
                "data: "
                + json.dumps({
                    "error": "The AI returned an empty response."
                })
                + "\n\n"
            )

            return

        # Save assistant response.

        try:

            with get_connection() as conn:

                add_message(
                    conn,
                    conversation_id,
                    "assistant",
                    assistant_response,
                )

        except Exception:

            logger.exception("Failed to save assistant message")

            yield (
                "data: "
                + json.dumps({
                    "error": (
                        "Response generated but could not be saved."
                    )
                })
                + "\n\n"
            )

            return

        # Store conversation in Mem0.

        save_memories(
            message,
            assistant_response,
            user_id,
        )

        yield (
            "data: "
            + json.dumps({"done": True})
            + "\n\n"
        )

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


# --------------------------------------------------
# MEMORY ROUTE
# --------------------------------------------------

@app.get("/memories")
def get_memories(
    user=Depends(get_current_user),
):

    try:

        try:

            raw = memory.get_all(
                filters={"user_id": user["id"]}
            )

        except TypeError:

            raw = memory.get_all(
                user_id=user["id"]
            )

        return {
            "user_id": user["id"],
            "memories": extract_memories(raw),
        }

    except Exception:

        logger.exception("Unable to retrieve memories")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve memories",
        )
