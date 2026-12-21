
import os
import sqlite3
from contextlib import closing

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_NAME = os.path.join(BASE_DIR, "smartdoc.db")


def get_connection():
    conn = sqlite3.connect(DATABASE_NAME)
    conn.row_factory = sqlite3.Row
    return conn


def create_table():
    with closing(get_connection()) as conn:
        with conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS documents (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    filename TEXT NOT NULL,
                    extracted_text TEXT NOT NULL,
                    upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            """)


def save_document(filename, extracted_text):
    with closing(get_connection()) as conn:
        with conn:
            cursor = conn.execute("""
                INSERT INTO documents (filename, extracted_text)
                VALUES (?, ?)
            """, (filename, extracted_text))
            return cursor.lastrowid


def get_document(document_id):
    with closing(get_connection()) as conn:
        cursor = conn.execute(
            "SELECT * FROM documents WHERE id = ?",
            (document_id,)
        )
        return cursor.fetchone()


def get_all_documents():
    with closing(get_connection()) as conn:
        cursor = conn.execute("""
            SELECT id, filename, upload_date
            FROM documents
            ORDER BY id DESC
        """)
        return cursor.fetchall()
