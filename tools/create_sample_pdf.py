"""Create a two-page fictional PDF fixture using only Python's standard library."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = [
    [
        "SAMPLE ONLY - FICTIONAL HOUSING NOTICE",
        "Rent is 850 dollars per month. The security deposit is 1200 dollars.",
        "The first rent payment is due on December 15, 2026.",
        "You must provide proof of residence and sign the inventory form before collecting keys.",
    ],
    [
        "SAMPLE ONLY - PAGE 2",
        "If payment is late, a fee of 25 dollars per day may apply.",
        "The landlord may enter at any time without notice.",
        "Contact the housing office if you have questions. This sample is fictional.",
        "This document is not legal advice.",
    ],
]


def pdf_escape(text: str) -> bytes:
    raw = text.encode("ascii", errors="replace").replace(b"\\", b"\\\\")
    return raw.replace(b"(", b"\\(").replace(b")", b"\\)")


objects: list[bytes] = [b""]
objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
objects.append(b"<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>")
for page_index, lines in enumerate(PAGES):
    page_obj = 3 + page_index * 2
    content_obj = page_obj + 1
    commands = [b"BT", b"/F1 13 Tf", b"50 740 Td"]
    for i, line in enumerate(lines):
        if i:
            commands.append(b"0 -34 Td")
        commands.append(b"(" + pdf_escape(line) + b") Tj")
    commands.append(b"ET")
    content = b"\n".join(commands)
    objects.append(
        f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 7 0 R >> >> /Contents {content_obj} 0 R >>".encode("ascii")
    )
    objects.append(b"<< /Length " + str(len(content)).encode("ascii") + b" >>\nstream\n" + content + b"\nendstream")
objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

buffer = bytearray(b"%PDF-1.4\n")
offsets = [0]
for number, body in enumerate(objects[1:], start=1):
    offsets.append(len(buffer))
    buffer.extend(f"{number} 0 obj\n".encode("ascii"))
    buffer.extend(body)
    buffer.extend(b"\nendobj\n")
xref = len(buffer)
buffer.extend(f"xref\n0 {len(objects)}\n".encode("ascii"))
buffer.extend(b"0000000000 65535 f \n")
for offset in offsets[1:]:
    buffer.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
buffer.extend(f"trailer\n<< /Size {len(objects)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode("ascii"))
out = ROOT / "samples" / "sample_notice.pdf"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(buffer)
print(f"Wrote {out} ({len(buffer)} bytes; {len(PAGES)} pages)")
