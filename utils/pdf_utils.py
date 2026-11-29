
import fitz  # PyMuPDF
from docx import Document



import pymupdf
from docx import Document


def extract_text_from_pdf(pdf_file):
    """Extract PDF text while preserving heading information."""

    try:
        pdf_bytes = pdf_file.read()
        pdf_file.seek(0)

        document = pymupdf.open(
            stream=pdf_bytes,
            filetype="pdf"
        )

        if document.is_encrypted:
            document.close()
            return {
                "success": False,
                "error": "Password-protected PDFs are not supported."
            }

        extracted_pages = []

        for page in document:
            page_lines = []
            data = page.get_text("dict", sort=True)

            for block in data["blocks"]:
                for line in block.get("lines", []):
                    spans = line.get("spans", [])

                    text = "".join(
                        span["text"] for span in spans
                    ).strip()

                    if not text:
                        continue

                    largest_size = max(
                        (span["size"] for span in spans),
                        default=0
                    )

                    is_bold = any(
                        span["flags"] & 16
                        for span in spans
                    )

                    # Mark only prominent bold headings.
                    if is_bold and largest_size >= 11.5:
                        text = "[[HEADING]] " + text

                    page_lines.append(text)

            if page_lines:
                extracted_pages.append(
                    "\n".join(page_lines)
                )

        total_pages = len(document)
        document.close()

        full_text = "\n\n".join(extracted_pages).strip()

        if not full_text:
            return {
                "success": False,
                "error": "No readable text found in this PDF."
            }

        return {
            "success": True,
            "text": full_text,
            "total_pages": total_pages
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

        for paragraph in document.paragraphs:
            text = paragraph.text.strip()

            if text:
                extracted_text.append(text)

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
