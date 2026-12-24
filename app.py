
from datetime import datetime
import io
import os
import secrets
import uuid

from flask import Flask, render_template, request, redirect, url_for, send_file, flash
from werkzeug.utils import secure_filename

from database import create_table, save_document, get_document, get_all_documents
from ocr import extract_text

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__)

app.secret_key = os.environ.get("SECRET_KEY") or secrets.token_hex(32)

# Upload configuration
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
ALLOWED_EXTENSIONS = {"pdf", "jpg", "jpeg", "png"}

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Create database table
create_table()


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )

@app.template_filter("human_date")
def human_date(value):
    if not value:
        return ""
    try:
        dt = datetime.strptime(str(value), "%Y-%m-%d %H:%M:%S")
        return dt.strftime("%b %d, %Y")
    except ValueError:
        return str(value)


@app.route("/health")
def health():
    return {"status": "ok"}, 200


@app.route("/")
def home():
    documents = get_all_documents()
    return render_template(
        "index.html",
        recent_docs=documents[:3],
        total_docs=len(documents),
    )


@app.route("/upload", methods=["POST"])
def upload_file():

    if "document" not in request.files:
        flash("Please select a document.")
        return redirect(url_for("home"))

    file = request.files["document"]

    if file.filename == "":
        flash("No file selected.")
        return redirect(url_for("home"))

    if not allowed_file(file.filename):
        flash("Only PDF, JPG, JPEG and PNG files are allowed.")
        return redirect(url_for("home"))

    filename = secure_filename(file.filename)

    if not filename:
        flash("Invalid filename.")
        return redirect(url_for("home"))

    temp_filename = f"{uuid.uuid4().hex}_{filename}"
    filepath = os.path.join(app.config["UPLOAD_FOLDER"], temp_filename)

    try:
        file.save(filepath)

        extracted_text = extract_text(filepath)

        if not extracted_text or not extracted_text.strip():
            flash("No text could be extracted from this document.")
            return redirect(url_for("home"))

        document_id = save_document(filename, extracted_text)

        return redirect(url_for(
            "result",
            doc_id=document_id
        ))

    except RuntimeError as e:
        app.logger.exception("OCR processing failed")
        flash(str(e))
        return redirect(url_for("home"))

    except Exception:
        app.logger.exception("Document processing failed")
        flash("Unable to process the document. Please try another file.")
        return redirect(url_for("home"))

    finally:
        if os.path.exists(filepath):
            os.remove(filepath)


@app.route("/result/<int:doc_id>")
def result(doc_id):

    document = get_document(doc_id)

    if document is None:
        flash("Document not found.")
        return redirect(url_for("home"))

    return render_template(
        "result.html",
        document=document
    )


@app.route("/history")
def history():

    documents = get_all_documents()

    return render_template(
        "history.html",
        documents=documents
    )


@app.route("/download/<int:doc_id>")
def download(doc_id):

    document = get_document(doc_id)

    if document is None:
        flash("Document not found.")
        return redirect(url_for("history"))

    text_file = io.BytesIO(
        document["extracted_text"].encode("utf-8")
    )

    download_name = f"extracted_{doc_id}.txt"

    return send_file(
        text_file,
        as_attachment=True,
        download_name=download_name,
        mimetype="text/plain"
    )


@app.errorhandler(413)
def file_too_large(error):
    flash("File size must be 10 MB or less.")
    return redirect(url_for("home"))


if __name__ == "__main__":
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    host = os.environ.get("FLASK_HOST", "127.0.0.1")
    port = int(os.environ.get("FLASK_PORT", "5000"))
    app.run(debug=debug, host=host, port=port)
