import os
import uuid
import logging
import io
from datetime import datetime

logger = logging.getLogger(__name__)

try:
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    HAS_REPORTLAB = True
except ImportError:
    HAS_REPORTLAB = False
    logger.warning("reportlab module not found. PDF features will use mock generation.")

PDF_DIR = "uploads/pdfs"
os.makedirs(PDF_DIR, exist_ok=True)

async def generate_prescription_pdf(prescription_data: dict, patient_name: str, doctor_name: str) -> str:
    """
    Generate a PDF for a prescription.
    Gracefully falls back to creating a simple text file if ReportLab is missing.
    """
    file_id = str(uuid.uuid4())
    
    if not HAS_REPORTLAB:
        # Mock PDF generation (create a .txt file instead but with a .pdf extension or mock string)
        file_name = f"prescription_{file_id}_mock.pdf"
        file_path = os.path.join(PDF_DIR, file_name)
        with open(file_path, "w") as f:
            f.write(f"MOCK PDF CONTENT\nPatient: {patient_name}\nDoctor: {doctor_name}\n")
            f.write(f"Notes: {prescription_data.get('notes', '')}\n")
        logger.info(f"Generated mock PDF at {file_path}")
        return f"/media/pdfs/{file_name}"

    # Real implementation using ReportLab
    file_name = f"prescription_{file_id}.pdf"
    file_path = os.path.join(PDF_DIR, file_name)
    
    c = canvas.Canvas(file_path, pagesize=letter)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(50, 750, "MediCare Plus - Medical Prescription")
    
    c.setFont("Helvetica", 12)
    c.drawString(50, 710, f"Date: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
    c.drawString(50, 690, f"Patient: {patient_name}")
    c.drawString(50, 670, f"Doctor: Dr. {doctor_name}")
    
    c.line(50, 650, 550, 650)
    
    c.setFont("Helvetica-Bold", 14)
    c.drawString(50, 620, "Medications:")
    
    c.setFont("Helvetica", 12)
    y_pos = 590
    if "medications" in prescription_data:
        for med in prescription_data["medications"]:
            med_text = f"• {med.get('medicine_name', 'Unknown')} - {med.get('dosage', '')} ({med.get('frequency', '')}) for {med.get('duration_days', 0)} days"
            c.drawString(70, y_pos, med_text)
            y_pos -= 20
    
    c.setFont("Helvetica-Bold", 14)
    c.drawString(50, y_pos - 20, "Notes/Instructions:")
    c.setFont("Helvetica", 12)
    c.drawString(70, y_pos - 40, prescription_data.get("notes", "None"))
    
    c.save()
    
    return f"/media/pdfs/{file_name}"

def generate_bill_pdf(bill_id, patient_name, items, subtotal, tax, discount, total, status, payment_method, created_at) -> bytes:
    """Generate a PDF invoice for a bill and return as bytes."""
    buffer = io.BytesIO()
    
    if not HAS_REPORTLAB:
        # Fallback text format if reportlab is not installed
        buffer.write(f"MediCare Plus - Invoice #{bill_id}\n".encode('utf-8'))
        buffer.write(f"Date: {created_at}\nPatient: {patient_name}\n\n".encode('utf-8'))
        buffer.write("Items:\n".encode('utf-8'))
        for item in items:
            desc = item.get('description', 'Item')
            qty = item.get('quantity', 1)
            amt = item.get('amount', 0)
            buffer.write(f"- {desc} (x{qty}): Rs. {amt}\n".encode('utf-8'))
        buffer.write(f"\nSubtotal: Rs. {subtotal}\nTax: Rs. {tax}\nDiscount: Rs. {discount}\n".encode('utf-8'))
        buffer.write(f"TOTAL: Rs. {total}\n".encode('utf-8'))
        buffer.write(f"Status: {status} ({payment_method})\n".encode('utf-8'))
        return buffer.getvalue()
        
    c = canvas.Canvas(buffer, pagesize=letter)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(50, 750, "MediCare Plus - Invoice / Receipt")
    
    c.setFont("Helvetica", 12)
    c.drawString(50, 710, f"Invoice #: INV-{str(bill_id).zfill(6)}")
    c.drawString(50, 690, f"Date: {created_at}")
    c.drawString(50, 670, f"Patient: {patient_name}")
    c.drawString(350, 710, f"Status: {status}")
    if payment_method:
        c.drawString(350, 690, f"Payment Method: {payment_method}")
    
    c.line(50, 650, 550, 650)
    
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, 620, "Description")
    c.drawString(350, 620, "Quantity")
    c.drawString(450, 620, "Amount (INR)")
    
    c.setFont("Helvetica", 12)
    y_pos = 590
    for item in items:
        desc = item.get('description', 'Item')
        qty = item.get('quantity', 1)
        amt = item.get('amount', 0)
        c.drawString(50, y_pos, str(desc))
        c.drawString(350, y_pos, str(qty))
        c.drawString(450, y_pos, f"{float(amt):.2f}")
        y_pos -= 25
        
    c.line(50, y_pos, 550, y_pos)
    y_pos -= 25
    
    c.drawString(350, y_pos, "Subtotal:")
    c.drawString(450, y_pos, f"{float(subtotal):.2f}")
    y_pos -= 20
    
    c.drawString(350, y_pos, "Tax:")
    c.drawString(450, y_pos, f"{float(tax):.2f}")
    y_pos -= 20
    
    if float(discount) > 0:
        c.drawString(350, y_pos, "Discount:")
        c.drawString(450, y_pos, f"-{float(discount):.2f}")
        y_pos -= 20
        
    c.setFont("Helvetica-Bold", 14)
    c.drawString(350, y_pos, "Total:")
    c.drawString(450, y_pos, f"{float(total):.2f}")
    
    c.save()
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
