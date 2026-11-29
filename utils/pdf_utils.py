
from pypdf import PdfReader
from docx import Document


def extract_text_from_pdf(pdf_file):
    """Extract readable text from an uploaded PDF file."""

    try:
        reader = PdfReader(pdf_file)

        if reader.is_encrypted:
            return {
                "success": False,
                "error": "Password-protected PDFs are not supported."
            }

        extracted_text = []

        for page in reader.pages:
            page_text = page.extract_text()

            if page_text:
                extracted_text.append(page_text)

        full_text = "\n\n".join(extracted_text).strip()

        if not full_text:
            return {
                "success": False,
                "error": "No readable text found in this PDF."
            }

        return {
            "success": True,
            "text": full_text,
            "total_pages": len(reader.pages)
        }

    except Exception:
        return {
            "success": False,
            "error": "Unable to read this PDF file."
        }


def extract_text_from_docx(docx_file):
    """Extract readable text from an uploaded DOCX file."""

    try:
        document = Document(docx_file)

        extracted_text = []

        # Extract normal paragraphs
        for paragraph in document.paragraphs:
            text = paragraph.text.strip()

            if text:
                extracted_text.append(text)

        # Extract text from tables
        for table in document.tables:
            for row in table.rows:
                row_text = [
                    cell.text.strip()
                    for cell in row.cells
                    if cell.text.strip()
                ]

                if row_text:
                    extracted_text.append(" | ".join(row_text))

        full_text = "\n\n".join(extracted_text).strip()

        if not full_text:
            return {
                "success": False,
                "error": "No readable text found in this DOCX file."
            }

        return {
            "success": True,
            "text": full_text
        }

    except Exception:
        return {
            "success": False,
            "error": "Unable to read this DOCX file."
        }
