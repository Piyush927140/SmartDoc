
import os
import shutil
import sys
import pytesseract
import fitz
from PIL import Image


# Get project directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def resolve_tesseract_cmd():
    # Allow explicit override on any OS
    env_cmd = os.environ.get("TESSERACT_CMD")
    if env_cmd:
        if os.path.isfile(env_cmd):
            return env_cmd
        return shutil.which(env_cmd)

    # On Windows, prefer the bundled Tesseract executable if present
    if sys.platform == "win32":
        bundled_path = os.path.join(BASE_DIR, "tesseract", "tesseract.exe")
        if os.path.isfile(bundled_path):
            return bundled_path

    # On Linux/macOS (or Windows without bundled exe), use system PATH
    return shutil.which("tesseract")


def ensure_tesseract():
    tesseract_cmd = resolve_tesseract_cmd()

    if not tesseract_cmd:
        raise RuntimeError(
            "Tesseract OCR is not installed or not found on PATH. "
            "On Linux, install it with your package manager "
            "(e.g. 'sudo apt install tesseract-ocr' or "
            "'sudo pacman -S tesseract tesseract-data-eng'). "
            "On macOS, run 'brew install tesseract'. "
            "On Windows, install Tesseract or keep the bundled 'tesseract/' folder. "
            "You can also set the TESSERACT_CMD environment variable."
        )

    pytesseract.pytesseract.tesseract_cmd = tesseract_cmd
    return tesseract_cmd


# Configure Tesseract at import time when available (don't crash if missing,
# so direct text extraction from non-scanned PDFs can still work).
_initial_tesseract_cmd = resolve_tesseract_cmd()
if _initial_tesseract_cmd:
    pytesseract.pytesseract.tesseract_cmd = _initial_tesseract_cmd


# Extract text from JPG and PNG images
def extract_image_text(file_path):
    ensure_tesseract()

    try:
        with Image.open(file_path) as image:
            text = pytesseract.image_to_string(
                image,
                lang="eng"
            )

        return text.strip()

    except RuntimeError:
        raise
    except Exception as e:
        raise RuntimeError(f"Image OCR Error: {e}") from e


# Extract text from PDF
def extract_pdf_text(file_path):

    try:
        extracted_text = []

        with fitz.open(file_path) as pdf_document:
            for page in pdf_document:

                # First try direct PDF text extraction
                text = page.get_text().strip()

                # If page has no text, perform OCR
                if not text:
                    ensure_tesseract()

                    pix = page.get_pixmap(
                        matrix=fitz.Matrix(2, 2),
                        alpha=False
                    )

                    image = Image.frombytes(
                        "RGB",
                        [pix.width, pix.height],
                        pix.samples
                    )

                    text = pytesseract.image_to_string(
                        image,
                        lang="eng"
                    ).strip()

                extracted_text.append(text)

        return "\n".join(extracted_text)

    except RuntimeError:
        raise
    except Exception as e:
        raise RuntimeError(f"PDF Extraction Error: {e}") from e


# Main function
def extract_text(file_path):

    if not os.path.exists(file_path):
        raise FileNotFoundError(
            f"File not found: {file_path}"
        )

    if not os.path.isfile(file_path):
        raise ValueError("Provided path is not a file.")

    extension = os.path.splitext(file_path)[1].lower()

    if extension in [".jpg", ".jpeg", ".png"]:
        return extract_image_text(file_path)

    elif extension == ".pdf":
        return extract_pdf_text(file_path)

    else:
        raise ValueError(
            "Unsupported file format. Use JPG, JPEG, PNG or PDF."
        )
