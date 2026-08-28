import os
import re
import uuid
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import text, func
import qrcode

from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

from app.core.config import settings
from app.models.union import Union
from app.models.user import User
from app.models.application import ServiceApplication
from app.models.certificate import Certificate
from app.services.audit import record_audit

# Register Bengali unicode font to handle English & Bangla characters correctly in PDF
FONTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "static", "fonts")
FONT_PATH = os.path.join(FONTS_DIR, "NotoSansBengali.ttf")

if os.path.exists(FONT_PATH):
    pdfmetrics.registerFont(TTFont("BengaliFont", FONT_PATH))
else:
    # Fallback to Helvetica if font file is missing
    pass

def get_next_certificate_number(db: Session) -> tuple[str, int]:
    """
    Fetches the next certificate number in a concurrency-safe manner using a DB sequence.
    Falls back to a Max(id_seq) query for SQLite/testing.
    """
    year = datetime.now().year
    if db.bind.dialect.name == "postgresql":
        result = db.execute(text("SELECT nextval('certificate_number_seq')"))
        seq_val = result.scalar()
    else:
        # Fallback for SQLite/Test env
        max_val = db.query(func.max(Certificate.id_seq)).scalar() or 0
        seq_val = max_val + 1
    return f"UP-{year}-{seq_val:06d}", seq_val

def safe_format(text_template: str, context: dict) -> str:
    """
    Safely formats text template placeholders (e.g. {applicant_name}) with context variables.
    Prevents KeyError crashes if a placeholder is missing or typed incorrectly.
    """
    if not text_template:
        return ""
    return re.sub(r'\{([^{}]+)\}', lambda m: str(context.get(m.group(1), m.group(0))), text_template)

def generate_certificate_pdf_and_qr(db: Session, application: ServiceApplication, issued_by: User) -> Certificate:
    """
    Generates a unique Certificate record, including:
      1. Concurrency-safe unique certificate number.
      2. Cryptographically secure random verification token.
      3. A verification QR code pointing to the public portal.
      4. A high-fidelity PDF with decorative borders, metadata, and bilingual text support.
    """
    # Create static directories if they don't exist
    os.makedirs("static/certificates", exist_ok=True)
    os.makedirs("static/qrcodes", exist_ok=True)

    # 1. Fetch template from form
    service_form = application.form
    template_config = service_form.certificate_template or {}
    
    title_en = template_config.get("title_en", "Certificate of Approval")
    title_bn = template_config.get("title_bn", "অনুমোদন পত্র")
    body_en_template = template_config.get("template_text_en", "This is to certify that the application submitted by {applicant_name} is approved.")
    body_bn_template = template_config.get("template_text_bn", "এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, {applicant_name_bn} কর্তৃক দাখিলকৃত আবেদনটি অনুমোদিত হয়েছে।")
    footer_en = template_config.get("footer_text_en", "This is a computer-generated certificate. No signature required.")
    footer_bn = template_config.get("footer_text_bn", "এটি একটি কম্পিউটার জেনারেটেড সার্টিফিকেট। কোনো স্বাক্ষরের প্রয়োজন নেই।")

    # 2. Get Union metadata
    union = db.query(Union).first()
    union_name_en = union.name_en if union else "Union Parishad"
    union_name_bn = union.name_bn if union else "ইউনিয়ন পরিষদ"
    upazila = union.upazila if union else ""
    district = union.district if union else ""

    # 3. Compile context for placeholder interpolation
    citizen_profile = application.citizen.profile
    
    context = {
        "certificate_number": "", # Will fill below
        "tracking_id": application.tracking_id or "",
        "issued_date": datetime.now().strftime("%Y-%m-%d"),
        "union_name_en": union_name_en,
        "union_name_bn": union_name_bn,
        "upazila": upazila,
        "district": district,
        "applicant_name_en": citizen_profile.full_name_en if citizen_profile else application.citizen.phone,
        "applicant_name_bn": citizen_profile.full_name_bn if citizen_profile else "আবেদনকারী",
    }
    
    # Merge citizen profile fields
    if citizen_profile:
        context["nid"] = citizen_profile.nid or ""
        context["brn"] = citizen_profile.brn or ""
        context["ward_number"] = str(citizen_profile.ward_number)
        context["village"] = citizen_profile.village or ""
        
    # Merge submitted values from form
    for k, v in application.submitted_values.items():
        context[k] = str(v)

    # 4. Generate numbering and token
    cert_num, seq_val = get_next_certificate_number(db)
    context["certificate_number"] = cert_num
    ver_token = uuid.uuid4().hex

    # 5. Format body text
    body_en = safe_format(body_en_template, context)
    body_bn = safe_format(body_bn_template, context)

    # 6. Generate QR Code pointing to public verification endpoint
    verification_url = f"{settings.FRONTEND_URL}/verify-certificate?token={ver_token}"
    qr = qrcode.QRCode(version=1, box_size=10, border=1)
    qr.add_data(verification_url)
    qr.make(fit=True)
    
    qr_img = qr.make_image(fill_color="black", back_color="white")
    qr_filename = f"{cert_num}.png"
    qr_path = os.path.join("static", "qrcodes", qr_filename)
    qr_img.save(qr_path)

    # 7. Render PDF using ReportLab
    pdf_filename = f"{cert_num}.pdf"
    pdf_path = os.path.join("static", "certificates", pdf_filename)
    
    # A4 dimensions in points: 595.27 x 841.89 (Portrait)
    doc = SimpleDocTemplate(
        pdf_path,
        pagesize=A4,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )

    # Use registered BengaliFont if available
    font_name = "BengaliFont" if os.path.exists(FONT_PATH) else "Helvetica"
    font_bold_name = "BengaliFont" if os.path.exists(FONT_PATH) else "Helvetica-Bold"

    styles = getSampleStyleSheet()
    
    # Custom styles mapping the font
    title_style = ParagraphStyle(
        'CertHeaderTitle',
        parent=styles['Normal'],
        fontName=font_bold_name,
        fontSize=20,
        leading=26,
        alignment=1, # Center
        textColor=colors.HexColor("#065f46") # Emerald Green
    )
    
    subtitle_style = ParagraphStyle(
        'CertHeaderSubtitle',
        parent=styles['Normal'],
        fontName=font_name,
        fontSize=11,
        leading=16,
        alignment=1, # Center
        textColor=colors.HexColor("#374151") # Dark Grey
    )

    cert_name_style = ParagraphStyle(
        'CertName',
        parent=styles['Normal'],
        fontName=font_bold_name,
        fontSize=16,
        leading=22,
        alignment=1, # Center
        textColor=colors.HexColor("#b45309"), # Amber/Gold
        spaceBefore=15,
        spaceAfter=15
    )

    body_style = ParagraphStyle(
        'CertBody',
        parent=styles['Normal'],
        fontName=font_name,
        fontSize=11,
        leading=18,
        alignment=4, # Justified
        textColor=colors.HexColor("#1f2937"),
        spaceAfter=12
    )

    meta_style = ParagraphStyle(
        'CertMeta',
        parent=styles['Normal'],
        fontName=font_name,
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#4b5563")
    )

    footer_style = ParagraphStyle(
        'CertFooter',
        parent=styles['Normal'],
        fontName=font_name,
        fontSize=8,
        leading=12,
        alignment=1,
        textColor=colors.HexColor("#9ca3af")
    )

    story = []

    # 7.1 Header (Logo / Emblem Placeholder + Union Name)
    story.append(Paragraph(union_name_en.upper(), title_style))
    story.append(Paragraph(union_name_bn, title_style))
    story.append(Spacer(1, 4))
    story.append(Paragraph(f"Upazila: {upazila}, District: {district}", subtitle_style))
    story.append(Spacer(1, 10))

    # Divider line
    divider = Table([[""]], colWidths=[515])
    divider.setStyle(TableStyle([
        ('LINEBELOW', (0,0), (-1,-1), 1, colors.HexColor("#065f46")),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(divider)
    story.append(Spacer(1, 15))

    # 7.2 Certificate Title
    story.append(Paragraph(f"{title_en} / {title_bn}", cert_name_style))
    story.append(Spacer(1, 10))

    # 7.3 Meta Details Table (Certificate Number, Tracking ID, Date)
    meta_data = [
        [
            Paragraph(f"<b>Certificate No:</b> {cert_num}", meta_style),
            Paragraph(f"<b>Date:</b> {context['issued_date']}", meta_style)
        ],
        [
            Paragraph(f"<b>Tracking ID:</b> {context['tracking_id']}", meta_style),
            ""
        ]
    ]
    meta_table = Table(meta_data, colWidths=[257, 258])
    meta_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('TOPPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 20))

    # 7.4 English Body Content
    story.append(Paragraph(body_en, body_style))
    story.append(Spacer(1, 10))

    # 7.5 Bangla Body Content
    story.append(Paragraph(body_bn, body_style))
    story.append(Spacer(1, 40))

    # 7.6 Footer Row (Chairman Signature on Left, QR Code on Right)
    footer_cols = [
        [
            Spacer(1, 40),
            Table([[""]], colWidths=[180], rowHeights=[1]), # line for signature
            Spacer(1, 4),
            Paragraph("<b>Union Parishad Chairman</b>", meta_style),
            Paragraph(union_name_en, meta_style),
            Paragraph("Union Parishad, Bangladesh", meta_style)
        ],
        [
            Image(qr_path, width=80, height=80),
            Spacer(1, 4),
            Paragraph("Scan to verify authenticity", footer_style)
        ]
    ]
    
    footer_table_data = [
        [footer_cols[0], footer_cols[1]]
    ]
    
    footer_table = Table(footer_table_data, colWidths=[350, 165])
    footer_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'BOTTOM'),
        ('ALIGN', (1,0), (1,0), 'RIGHT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(footer_table)
    story.append(Spacer(1, 30))

    # 7.7 System Disclaimer Footer
    story.append(Paragraph(f"{footer_en}<br/>{footer_bn}", footer_style))

    # Draw Border & Background callback
    def draw_border_and_background(canvas, doc):
        canvas.saveState()
        # Outer thick border
        canvas.setStrokeColor(colors.HexColor("#065f46")) # Emerald Green
        canvas.setLineWidth(3)
        canvas.rect(20, 20, doc.pagesize[0] - 40, doc.pagesize[1] - 40)
        # Inner thin border
        canvas.setStrokeColor(colors.HexColor("#b45309")) # Gold/Amber
        canvas.setLineWidth(1)
        canvas.rect(24, 24, doc.pagesize[0] - 48, doc.pagesize[1] - 48)
        
        # Subtle watermark text
        canvas.setFont(font_name, 60)
        canvas.setFillColor(colors.HexColor("#f3f4f6"), alpha=0.3)
        # Center watermark in middle of page
        canvas.drawCentredString(doc.pagesize[0]/2.0, doc.pagesize[1]/2.0, "VERIFIED CERTIFICATE")
        canvas.restoreState()

    # Build the document
    doc.build(story, onFirstPage=draw_border_and_background)

    # 8. Store in Database
    certificate = Certificate(
        application_id=application.id,
        certificate_number=cert_num,
        verification_token=ver_token,
        issued_by_id=issued_by.id,
        pdf_path=pdf_path,
        qr_code_path=qr_path,
        is_active=True,
        id_seq=seq_val
    )
    db.add(certificate)
    record_audit(db, issued_by, "CERTIFICATE_GENERATED", "Certificate", certificate.id, {"certificate_number": certificate.certificate_number, "application_id": str(application.id)})
    db.commit()
    db.refresh(certificate)

    return certificate
