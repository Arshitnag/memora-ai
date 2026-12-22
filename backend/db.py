
import os
from contextlib import contextmanager
from pathlib import Path

import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv


# Load environment variables from backend/.env
load_dotenv(Path(__file__).resolve().parent / ".env")


DATABASE_URL = os.getenv("DATABASE_URL")


class DatabaseConnection:
    """
    Compatibility layer that allows existing SQLite-style
    question-mark placeholders to work with PostgreSQL.
    """

    def __init__(self, connection):
        self.connection = connection

    def execute(self, query, params=()):
        query = query.replace("?", "%s")
        return self.connection.execute(query, params)


@contextmanager
def get_connection():

    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is missing from backend/.env")

    with psycopg.connect(
        DATABASE_URL,
        sslmode="require",
        connect_timeout=10,
        row_factory=dict_row,
    ) as connection:

        yield DatabaseConnection(connection)


def init_db():

    with get_connection() as conn:

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL
            )
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (conversation_id)
                    REFERENCES conversations(id)
            )
            """
        )
