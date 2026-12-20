
from flask import Flask, render_template, request, redirect, url_for, send_file, flash
from werkzeug.utils import secure_filename
from database import create_table, save_document, get_document, get_all_documents

import os
import io

app = Flask(__name__)

app.secret_key = "smartdoc-secret-key"

# Upload configuration
UPLOAD_FOLDER = "uploads"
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


@app.route("/")
def home():
    return render_template("index.html")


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

    filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)

    try:
        file.save(filepath)

        # OCR module will be connected here.
        from ocr import extract_text

        extracted_text = extract_text(filepath)

        if not extracted_text or not extracted_text.strip():
            flash("No text could be extracted from this document.")
            return redirect(url_for("home"))

        document_id = save_document(filename, extracted_text)

        return redirect(url_for(
            "result",
            doc_id=document_id
        ))

    except Exception as e:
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
    app.run(debug=True)
