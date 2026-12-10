"""Write the final report's contents-page numbers from a PDF of it (P-38).

The report is a .docx, and docx-js can't compute page numbers, so build_final_report.js takes them
from submissions/assets/final/report-pages.json. This script writes that file from a LibreOffice
PDF of the report:

    node scripts/build_final_report.js /tmp/report.docx
    soffice --headless --convert-to pdf --outdir /tmp /tmp/report.docx
    python scripts/final_report_pages.py /tmp/report.pdf
    node scripts/build_final_report.js            # now with page numbers

Word paginates almost, but not exactly, as LibreOffice does, so check the contents page after a
large edit. Each entry is found as the first page after the contents page with a line, or two
consecutive lines, that read exactly as the heading does.
"""

from __future__ import annotations

import json
import re
import sys
from itertools import pairwise
from pathlib import Path

import pypdfium2 as pdfium

OUT = (
    Path(__file__).resolve().parents[1]
    / "submissions"
    / "assets"
    / "final"
    / "report-pages.json"
)
ENTRY = re.compile(r"^(?:(\d+|A)\s+)?(.+?)\s*\.{3,}\s*\d*$")


def _lines(page) -> list[str]:
    text = page.get_textpage().get_text_range()
    return [
        re.sub(r"\s+", " ", line).strip() for line in text.splitlines() if line.strip()
    ]


def find_pages(pages: list[list[str]]) -> tuple[dict[str, int], list[str]]:
    """Map each contents entry to the page its heading is on, from each page's text lines.

    Returns the page map, keyed as build_final_report.js keys it, and the entries not found.
    Page numbers are 1-based, matching the footer, which counts the cover as page 1.
    """
    contents = next(i for i, lines in enumerate(pages) if "Contents" in lines)
    found: dict[str, int] = {}
    missing: list[str] = []
    for line in pages[contents]:
        m = ENTRY.match(line)
        if not m:
            continue
        key = f"{m.group(1)} {m.group(2)}" if m.group(1) else m.group(2)
        for i in range(contents + 1, len(pages)):
            lines = pages[i]
            # a long heading can wrap onto a second line
            if key in lines or key in (f"{x} {y}" for x, y in pairwise(lines)):
                found[key] = i + 1
                break
        else:
            missing.append(key)
    return found, missing


def main(pdf_path: str) -> int:
    doc = pdfium.PdfDocument(pdf_path)
    found, missing = find_pages([_lines(doc[i]) for i in range(len(doc))])
    for key in missing:
        print(f"not found: {key}", file=sys.stderr)
    OUT.write_text(json.dumps(found, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {OUT} ({len(found)} of {len(found) + len(missing)} entries)")
    return 0 if not missing else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
