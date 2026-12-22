
import os
import sqlite3
from pathlib import Path

import psycopg
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent
SQLITE_DB = BASE_DIR / "memora.db"

load_dotenv(BASE_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing from .env")

# Read the original SQLite database.
sqlite_conn = sqlite3.connect(SQLITE_DB)
sqlite_conn.row_factory = sqlite3.Row

try:
    users = sqlite_conn.execute(
        "SELECT id, username, password_hash FROM users"
    ).fetchall()

    conversations = sqlite_conn.execute(
        "SELECT id, user_id, title, created_at FROM conversations"
    ).fetchall()

    messages = sqlite_conn.execute(
        """
        SELECT id, conversation_id, role, content, created_at
        FROM messages
        """
    ).fetchall()

    print("Read from SQLite:")
    print("Users:", len(users))
    print("Conversations:", len(conversations))
    print("Messages:", len(messages))

    # Copy everything in one PostgreSQL transaction.
    with psycopg.connect(
        DATABASE_URL,
        sslmode="require",
        connect_timeout=10,
    ) as pg:

        with pg.cursor() as cur:

            cur.executemany(
                """
                INSERT INTO users (id, username, password_hash)
                VALUES (%s, %s, %s)
                ON CONFLICT (id) DO NOTHING
                """,
                [
                    (r["id"], r["username"], r["password_hash"])
                    for r in users
                ],
            )

            cur.executemany(
                """
                INSERT INTO conversations
                    (id, user_id, title, created_at)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (id) DO NOTHING
                """,
                [
                    (r["id"], r["user_id"], r["title"], r["created_at"])
                    for r in conversations
                ],
            )

            cur.executemany(
                """
                INSERT INTO messages
                    (id, conversation_id, role, content, created_at)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (id) DO NOTHING
                """,
                [
                    (
                        r["id"],
                        r["conversation_id"],
                        r["role"],
                        r["content"],
                        r["created_at"],
                    )
                    for r in messages
                ],
            )

            cur.execute("SELECT COUNT(*) FROM users")
            print("Neon users:", cur.fetchone()[0])

            cur.execute("SELECT COUNT(*) FROM conversations")
            print("Neon conversations:", cur.fetchone()[0])

            cur.execute("SELECT COUNT(*) FROM messages")
            print("Neon messages:", cur.fetchone()[0])

    print("\nMigration completed successfully!")

finally:
    sqlite_conn.close()
