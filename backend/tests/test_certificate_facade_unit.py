import sys
from types import SimpleNamespace
from unittest.mock import Mock

from app.patterns.certificate_facade import _font_data_uri, certificate_facade


def test_certificate_facade_formats_known_placeholders_without_touching_unknown_values():
    result = certificate_facade.safe_format(
        "Certificate for {name}; ward {ward}; {unknown}",
        {"name": "Karim", "ward": "3"},
    )

    assert result == "Certificate for Karim; ward 3; {unknown}"


def test_certificate_qr_is_a_png_and_font_assets_are_embeddable():
    png = certificate_facade.certificate_qr_png("verification-token")

    assert png.startswith(b"\x89PNG\r\n\x1a\n")
    assert _font_data_uri("NotoSansBengali-Regular.ttf").startswith("data:font/ttf;base64,")
    assert _font_data_uri("Caveat-Variable.ttf").startswith("data:font/ttf;base64,")


def test_pdf_renderer_delegates_to_weasyprint_with_self_contained_html(monkeypatch):
    captured = {}

    class FakeHTML:
        def __init__(self, *, string, base_url):
            captured["string"] = string
            captured["base_url"] = base_url

        def write_pdf(self):
            return b"%PDF-fake"

    monkeypatch.setattr(certificate_facade, "render_certificate_html", lambda *_args: "<h1>Certificate</h1>")
    monkeypatch.setitem(sys.modules, "weasyprint", SimpleNamespace(HTML=FakeHTML))

    pdf = certificate_facade.render_certificate_pdf(Mock(), Mock(), Mock())

    assert pdf == b"%PDF-fake"
    assert captured["string"] == "<h1>Certificate</h1>"
    assert captured["base_url"].startswith("http")
