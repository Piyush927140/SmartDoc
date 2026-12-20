
import os
import pytesseract
import fitz
from PIL import Image


# Get project directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


# Configure Tesseract OCR
TESSERACT_PATH = os.path.join(
    BASE_DIR, "tesseract", "tesseract.exe"
)

pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH


# Extract text from JPG and PNG images
def extract_image_text(file_path):

    try:
        image = Image.open(file_path)

        text = pytesseract.image_to_string(
            image,
            lang="eng"
        )

        return text.strip()

    except Exception as e:
        raise Exception(f"Image OCR Error: {e}")


# Extract text from PDF
def extract_pdf_text(file_path):

    try:
        pdf_document = fitz.open(file_path)
        extracted_text = []

        for page in pdf_document:

            # First try direct PDF text extraction
            text = page.get_text().strip()

            # If page has no text, perform OCR
            if not text:

                pix = page.get_pixmap(
                    matrix=fitz.Matrix(2, 2)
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

        pdf_document.close()

        return "\n".join(extracted_text)

    except Exception as e:
        raise Exception(f"PDF Extraction Error: {e}")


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
