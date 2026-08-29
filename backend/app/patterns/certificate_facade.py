from __future__ import annotations

import base64
import html
import io
import re
import uuid
from functools import lru_cache
from datetime import datetime
from pathlib import Path

import qrcode
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.application import ServiceApplication
from app.models.certificate import Certificate
from app.models.union import Union
from app.models.user import User
from app.services.audit import record_audit


@lru_cache(maxsize=1)
def _logo_data_uri() -> str:
    backend_root = Path(__file__).resolve().parents[2]
    for logo_path in (
        backend_root / "frontend" / "public" / "furfuri_nagar.png",
        backend_root.parent / "frontend" / "public" / "furfuri_nagar.png",
    ):
        if logo_path.exists():
            return "data:image/png;base64," + base64.b64encode(logo_path.read_bytes()).decode("ascii")
    return ""


@lru_cache(maxsize=None)
def _font_data_uri(filename: str) -> str:
    """Embed certificate fonts so PDF output does not depend on host fonts."""
    font_path = Path(__file__).resolve().parents[1] / "assets" / "fonts" / filename
    if not font_path.exists():
        return ""
    return "data:font/ttf;base64," + base64.b64encode(font_path.read_bytes()).decode("ascii")


class CertificateFacade:
    """Facade that hides certificate number generation, QR creation, and HTML rendering."""

    def get_next_certificate_number(self, db: Session) -> tuple[str, int]:
        sequence = (
            db.execute(text("SELECT nextval('certificate_number_seq')")).scalar()
            if db.bind.dialect.name == "postgresql"
            else (db.query(func.max(Certificate.id_seq)).scalar() or 0) + 1
        )
        return f"UP-{datetime.now().year}-{sequence:06d}", sequence

    def safe_format(self, template: str, context: dict[str, str]) -> str:
        return re.sub(
            r"\{([^{}]+)\}",
            lambda item: str(context.get(item.group(1), item.group(0))),
            template or "",
        )

    def certificate_verify_url(self, token: str) -> str:
        return f"{settings.get_public_app_url()}/verify-certificate?token={token}"

    def certificate_qr_png(self, token: str) -> bytes:
        image = io.BytesIO()
        qrcode.make(self.certificate_verify_url(token)).save(image, format="PNG")
        return image.getvalue()

    def certificate_qr_data_uri(self, token: str) -> str:
        return "data:image/png;base64," + base64.b64encode(self.certificate_qr_png(token)).decode("ascii")

    def render_certificate_html(self, db: Session, application: ServiceApplication, certificate: Certificate) -> str:
        union, profile, service = db.query(Union).first(), application.citizen.profile, application.form
        template = service.certificate_template or {}

        context = {
            "certificate_number": certificate.certificate_number,
            "tracking_id": application.tracking_id or "",
            "issued_date": certificate.issued_at.strftime("%d %B %Y"),
            "union_name_en": "Furfuri Nagar Union Parishad",
            "union_name_bn": "ফুরফুরি নগর ইউনিয়ন পরিষদ",
            "upazila": union.upazila if union else "",
            "district": union.district if union else "",
            "applicant_name_en": profile.full_name_en if profile else application.citizen.phone,
            "applicant_name_bn": profile.full_name_bn if profile else "আবেদনকারী",
            "ward_number": str(profile.ward_number or "") if profile else "",
            "village": profile.village if profile else "",
        }
        context.update(
            {
                str(key): ", ".join(map(str, value)) if isinstance(value, list) else str(value)
                for key, value in (application.submitted_values or {}).items()
                if value not in (None, "")
            }
        )

        esc = lambda value: html.escape(str(value), quote=True)
        logo_uri = _logo_data_uri()
        logo_fallback = f"{settings.get_public_app_url()}/furfuri_nagar.png"
        logo_markup = (
            f'<img class="logo" src="{logo_uri}" alt="Furfuri Nagar Union Parishad logo" onerror="if(!this.dataset.fallbackShown){{this.dataset.fallbackShown=1;this.src=\'{esc(logo_fallback)}\'}}">'
            if logo_uri
            else f'<img class="logo" src="{esc(logo_fallback)}" alt="Furfuri Nagar Union Parishad logo">'
        )
        watermark_markup = (
            f'<img class="watermark" src="{logo_uri}" alt="" aria-hidden="true">'
            if logo_uri
            else ""
        )
        details = "".join(
            f'<article class="detail"><span>{esc(field.label_en)}<small>{esc(field.label_bn)}</small></span><b>{esc(context[field.name])}</b></article>'
            for field in service.fields
            if context.get(field.name)
        ) or '<article class="detail"><span>Application details</span><b>—</b></article>'

        body_en = esc(
            self.safe_format(
                template.get("template_text_en", "This certifies that {applicant_name_en}."),
                context,
            )
        )
        body_bn = esc(
            self.safe_format(
                template.get(
                    "template_text_bn",
                    "এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, {applicant_name_bn}-এর আবেদন অনুমোদিত হয়েছে।",
                ),
                context,
            )
        )
        chairman = esc(template.get("chairman_name") or "Abbas Mia")
        co_chairman = esc(template.get("co_chairman_name") or "Koddus Ali")

        qr_data_uri = self.certificate_qr_data_uri(certificate.verification_token)
        bengali_font_uri = _font_data_uri("NotoSansBengali-Regular.ttf")
        signature_font_uri = _font_data_uri("Caveat-Variable.ttf")
        font_faces = "".join(
            face
            for face in (
                f"@font-face{{font-family:'Furfuri Bengali';src:url('{bengali_font_uri}') format('truetype');font-weight:400;font-style:normal;}}"
                if bengali_font_uri
                else "",
                f"@font-face{{font-family:'Furfuri Signature';src:url('{signature_font_uri}') format('truetype');font-weight:400 700;font-style:normal;}}"
                if signature_font_uri
                else "",
            )
        )

        return f"""<!doctype html><html><head><meta charset="utf-8"><title>{esc(certificate.certificate_number)}</title><style>
@page{{size:A4;margin:10mm}}
*{{box-sizing:border-box}}
{font_faces}
body{{margin:0;background:#e8eee9;color:#17202b;font-family:Georgia,'Furfuri Bengali','Noto Serif Bengali',serif}}
.certificate{{position:relative;isolation:isolate;overflow:hidden;width:190mm;min-height:277mm;margin:auto;padding:15mm 16mm;background-color:#fffdf7;background-image:linear-gradient(135deg,rgba(189,150,61,.07) 1px,transparent 1px),linear-gradient(45deg,rgba(23,73,64,.035) 1px,transparent 1px),radial-gradient(circle at 50% 0%,rgba(230,205,141,.24),transparent 38%);background-size:13px 13px,17px 17px,100% 100%;border:1px solid #bd963d;outline:2px solid #174940;outline-offset:-9px;box-shadow:0 18px 45px rgba(23,73,64,.15)}}
.certificate>*:not(.watermark){{position:relative;z-index:1}}
.certificate:after{{content:"";position:absolute;inset:13px;border:1px solid rgba(189,150,61,.55);pointer-events:none;z-index:0}}
.watermark{{position:absolute;z-index:0;top:50%;left:50%;width:300px;height:300px;object-fit:contain;opacity:.055;filter:grayscale(1) sepia(.35);transform:translate(-50%,-45%) rotate(-12deg);pointer-events:none}}
header,.title,.footer{{text-align:center}}
.brand{{display:flex;flex-direction:column;align-items:center;gap:8px}}
.logo{{width:68px;height:68px;object-fit:contain;border-radius:18px;border:1px solid rgba(23,73,64,.2);background:#fff;box-shadow:0 10px 30px rgba(23,73,64,.08)}}
.seal{{width:72px;height:72px;margin:auto;border:2px solid #bd963d;border-radius:18px;display:grid;place-items:center;font-weight:700;color:#174940;background:linear-gradient(180deg,#fff,#f4efe0)}}
h1{{font-size:20px;color:#174940;margin:0}}
.bangla{{margin:0;color:#63706d}}
.bangla,.title p,.body,.detail small,.footer{{font-family:'Furfuri Bengali','Noto Serif Bengali',sans-serif}}
.ribbon{{display:inline-block;margin-top:16px;padding:6px 16px;background:#174940;color:#fff;font:700 10px Arial;letter-spacing:1px}}
h2{{margin:10px 0 2px;color:#8a621b;font-size:23px;text-transform:uppercase}}
.meta{{display:flex;justify-content:space-between;gap:12px;margin:17px 0;padding:10px 0;border-block:1px solid #d7c18c;font:11px Arial}}
.meta span,small{{display:block;color:#6d7b80;font-size:9px;margin-top:2px}}
.body{{margin:19px 0;line-height:1.75;font-size:13px;white-space:pre-line}}
.details{{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:8px}}
.detail{{padding:10px 12px;border-left:3px solid #bd963d;background:#f6f8f6;font:11px Arial;display:flex;justify-content:space-between;gap:12px}}
.detail b{{color:#174940;text-align:right}}
.signatures{{display:grid;grid-template-columns:1fr 1fr 100px;gap:20px;align-items:end;margin-top:28px;font:11px Arial}}
.sign{{padding-top:7px;text-align:center}}
.signature-name{{display:block;color:#174940;font:600 32px/1 'Furfuri Signature','Segoe Print','Bradley Hand','Brush Script MT','Snell Roundhand',cursive;letter-spacing:.025em;transform:rotate(-3deg) skewX(-5deg);margin-bottom:8px;text-shadow:.35px .35px 0 rgba(23,73,64,.24)}}
.qr{{text-align:center;font-size:9px;color:#174940}}
.qr img{{display:block;width:88px;height:88px;margin:auto}}
.footer{{margin-top:14px;padding-top:10px;border-top:1px solid #d7c18c;color:#68756f;font:10px Arial}}
@media print{{body{{background:#fff}}}}
</style></head><body><main class="certificate">{watermark_markup}<header><div class="brand">{logo_markup}<h1>{esc(context['union_name_en']).upper()}</h1><p class="bangla">{esc(context['union_name_bn'])}</p><p class="bangla">{esc(context['upazila'])}, {esc(context['district'])}</p></div></header><section class="title"><span class="ribbon">OFFICIAL SERVICE CERTIFICATE</span><h2>{esc(template.get('title_en', service.title_en))}</h2><p>{esc(template.get('title_bn', service.title_bn))}</p></section><section class="meta"><div><span>CERTIFICATE NO.</span>{esc(certificate.certificate_number)}</div><div><span>SERVICE / MODULE</span>{esc(service.title_en)}</div><div><span>ISSUED ON</span>{esc(context['issued_date'])}</div></section><section class="body">{body_en}<br><br>{body_bn}</section><h3>Certified service details / সেবার তথ্য</h3><section class="details">{details}</section><section class="signatures"><div class="sign"><span class="signature-name">{chairman}</span><span>Chairman, Furfuri Nagar Union Parishad</span></div><div class="sign"><span class="signature-name">{co_chairman}</span><span>Co-Chairman, Furfuri Nagar Union Parishad</span></div><div class="qr"><img src="{qr_data_uri}" alt="Certificate QR code">Scan to verify</div></section><footer class="footer">{esc(template.get('footer_text_en') or 'This digitally generated certificate is valid when verified by QR code.')}<br>{esc(template.get('footer_text_bn') or 'কিউআর কোডের মাধ্যমে যাচাইকৃত এই ডিজিটাল সনদটি বৈধ।')}</footer></main></body></html>"""

    def render_certificate_pdf(self, db: Session, application: ServiceApplication, certificate: Certificate) -> bytes:
        """Render the self-contained certificate HTML into a downloadable PDF."""
        from weasyprint import HTML

        document = self.render_certificate_html(db, application, certificate)
        return HTML(string=document, base_url=settings.get_public_app_url()).write_pdf()

    def issue_certificate(self, db: Session, application: ServiceApplication, issued_by: User) -> Certificate:
        number, sequence = self.get_next_certificate_number(db)
        certificate = Certificate(
            application_id=application.id,
            certificate_number=number,
            verification_token=uuid.uuid4().hex,
            issued_by_id=issued_by.id,
            id_seq=sequence,
            is_active=True,
        )
        db.add(certificate)
        db.flush()
        record_audit(
            db,
            issued_by,
            "CERTIFICATE_GENERATED",
            "Certificate",
            certificate.id,
            {"certificate_number": number, "application_id": str(application.id)},
        )
        return certificate

certificate_facade = CertificateFacade()
