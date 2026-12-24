# SmartDoc 

Deployed: https://smartdoc-3mai.onrender.com

A Flask web app that extracts text from uploaded PDF, JPG, JPEG, and PNG documents using PyMuPDF and Tesseract OCR, stores extracted results in SQLite, and lets you view or download them.

## Features

- Upload PDF, JPG, JPEG, or PNG files (up to 10 MB)
- Direct text extraction for text-based PDFs via PyMuPDF, with Tesseract OCR fallback for scanned pages and images
- Document history stored in SQLite (`smartdoc.db`)
- View extracted text in the browser or download it as a `.txt` file
- Cross-platform support for **Linux**, **macOS**, and **Windows**

## Setup

### 1. Install Tesseract OCR

- **Windows**: No extra install is needed if the bundled `tesseract/` folder is present. Otherwise install Tesseract and add it to `PATH` (or set `TESSERACT_CMD`).
- **Linux**:
  - Ubuntu / Debian: `sudo apt install tesseract-ocr`
  - Arch Linux: `sudo pacman -S tesseract tesseract-data-eng`
  - Fedora: `sudo dnf install tesseract tesseract-langpack-eng`
- **macOS**:
  - `brew install tesseract`

> Note: Direct text extraction from text-based PDFs works even without Tesseract installed. Tesseract is only required for images and scanned PDF pages.

### 2. Create a virtual environment and install Python dependencies

On **Linux / macOS**:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

On **Windows** (PowerShell):

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 3. Run the app

```bash
python app.py
```

Then open `http://127.0.0.1:5000` in your browser.

## Optional Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | Random per startup | Flask session secret key |
| `TESSERACT_CMD` | Auto-detected | Explicit path to the `tesseract` executable |
| `FLASK_DEBUG` | `false` | Set to `true` to enable Flask debug mode |
| `FLASK_HOST` | `127.0.0.1` | Host interface to bind |
| `FLASK_PORT` | `5000` | Port to listen on |
