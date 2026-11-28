from pypdf import PdfReader


def extract_text_from_pdf(pdf_file):
    """
    Extract readable text from an uploaded PDF file.
    """

    try:
        reader = PdfReader(pdf_file)

        if reader.is_encrypted:
            return {
                "success": False,
                "error": "Password-protected PDFs are not supported."
            }

        extracted_text = []

        for page_number, page in enumerate(reader.pages, start=1):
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