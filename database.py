
import sqlite3

DATABASE_NAME = "smartdoc.db"


def get_connection():
    conn = sqlite3.connect(DATABASE_NAME)
    conn.row_factory = sqlite3.Row
    return conn


def create_table():

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            extracted_text TEXT NOT NULL,
            upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


def save_document(filename, extracted_text):

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO documents (filename, extracted_text)
        VALUES (?, ?)
    """, (filename, extracted_text))

    document_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return document_id


def get_document(document_id):

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT * FROM documents WHERE id = ?",
        (document_id,)
    )

    document = cursor.fetchone()
    conn.close()

    return document


def get_all_documents():

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT id, filename, upload_date
        FROM documents
        ORDER BY id DESC
    """)

    documents = cursor.fetchall()
    conn.close()

    return documents
