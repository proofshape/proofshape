"""The final deliverables (P-38 report, P-39 deck and demo runbook).

The generators are Node, so they run as subprocesses, as in test_generator_scripts.py. The
contents-page helper, scripts/final_report_pages.py, is tested directly on synthetic page text.
"""

from __future__ import annotations

import importlib.util
import json
import re
import subprocess
import zipfile
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = REPO_ROOT / "scripts"
needs_node = pytest.mark.skipif(
    not (SCRIPTS_DIR / "node_modules").is_dir(),
    reason="scripts/node_modules not installed; run `npm install` in scripts/",
)

# Made-up IDs: the real ones live only in an untracked file (P-40), keyed by full name.
FAKE_IDS = {
    "Mamadou Jallow": "900001",
    "Yashi Dalwala": "900002",
    "Tabeen Raoof": "900003",
}


def _node(script: str, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["node", script, *args],
        cwd=SCRIPTS_DIR,
        capture_output=True,
        text=True,
        timeout=120,
        check=False,
    )


def _docx_text(path: Path) -> str:
    with zipfile.ZipFile(path) as archive:
        xml = archive.read("word/document.xml").decode("utf-8")
    return "".join(re.findall(r"<w:t[^>]*>(.*?)</w:t>", xml, flags=re.DOTALL))


def _pptx_text(path: Path) -> str:
    with zipfile.ZipFile(path) as archive:
        xml = "".join(
            archive.read(n).decode("utf-8")
            for n in archive.namelist()
            if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)
        )
    return "".join(re.findall(r"<a:t>(.*?)</a:t>", xml, flags=re.DOTALL))


@needs_node
def test_final_report_has_student_ids_only_when_given_an_ids_file(tmp_path):
    """The repository is public (D-013): the committed report carries names and handles only."""
    ids_path = tmp_path / "student-ids.json"
    ids_path.write_text(json.dumps(FAKE_IDS))
    plain, private = tmp_path / "plain.docx", tmp_path / "private.docx"
    for args in ([str(plain)], [str(private), "--ids", str(ids_path)]):
        result = _node("build_final_report.js", *args)
        assert result.returncode == 0, result.stderr

    plain_text, private_text = _docx_text(plain), _docx_text(private)
    for name, student_id in FAKE_IDS.items():
        assert name in plain_text
        assert student_id not in plain_text
        assert student_id in private_text
    assert "Student ID" not in plain_text


@needs_node
def test_final_report_refuses_an_ids_file_that_misses_a_member(tmp_path):
    ids_path = tmp_path / "student-ids.json"
    ids_path.write_text(json.dumps({"Mamadou Jallow": "900001"}))
    out_path = tmp_path / "report.docx"

    result = _node("build_final_report.js", str(out_path), "--ids", str(ids_path))

    assert result.returncode != 0
    assert "Yashi Dalwala" in result.stderr
    assert not out_path.exists()


@needs_node
def test_final_report_with_ids_refuses_to_write_inside_the_repository(tmp_path):
    """Without an output path, --ids would overwrite the tracked submissions/final-report.docx."""
    ids_path = tmp_path / "student-ids.json"
    ids_path.write_text(json.dumps(FAKE_IDS))
    tracked = REPO_ROOT / "submissions" / "final-report.docx"
    inside = REPO_ROOT / "submissions" / "report-with-ids.docx"
    before = tracked.read_bytes()

    for args in (["--ids", str(ids_path)], [str(inside), "--ids", str(ids_path)]):
        result = _node("build_final_report.js", *args)
        assert result.returncode != 0
        assert "outside the repository" in result.stderr

    assert tracked.read_bytes() == before
    assert not inside.exists()


@needs_node
def test_final_report_refuses_an_unknown_option(tmp_path):
    """A mistyped --id must not turn the IDs file into the output path and overwrite it."""
    ids_path = tmp_path / "student-ids.json"
    ids_path.write_text(json.dumps(FAKE_IDS))

    result = _node("build_final_report.js", "--id", str(ids_path))

    assert result.returncode != 0
    assert "unknown option --id" in result.stderr
    assert json.loads(ids_path.read_text()) == FAKE_IDS


@needs_node
def test_deck_report_and_runbook_quote_the_same_key_figures(tmp_path):
    """P-39: every figure on a slide matches the report. The shared ones come from final_facts.js."""
    deck, report, runbook = (
        tmp_path / "deck.pptx",
        tmp_path / "report.docx",
        tmp_path / "runbook.docx",
    )
    for script, out in (
        ("build_final_deck.js", deck),
        ("build_final_report.js", report),
        ("build_final_runbook.js", runbook),
    ):
        result = _node(script, str(out))
        assert result.returncode == 0, result.stderr

    deck_text, report_text, runbook_text = (
        _pptx_text(deck),
        _docx_text(report),
        _docx_text(runbook),
    )
    for figure in ("0.86 mm", "3.6946", "31–51 s"):
        assert figure in deck_text, figure
        assert figure in report_text, figure
        assert figure in runbook_text, figure
    for figure in ("5.278", "88.9%", "0.29 mm", "67.63 s", "87.2%"):
        assert figure in deck_text, figure
        assert figure in report_text, figure
    # the intake never checks against 0.70 × 0.86, so no deliverable quotes it as a threshold
    for text in (deck_text, report_text, runbook_text):
        assert "0.602" not in text


def _load_pages_helper():
    spec = importlib.util.spec_from_file_location(
        "final_report_pages", SCRIPTS_DIR / "final_report_pages.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_find_pages_maps_contents_entries_to_heading_pages():
    find_pages = _load_pages_helper().find_pages
    pages = [
        ["ProofShape"],
        [
            "Contents",
            "Executive summary.........3",
            "1 Introduction......4",
            "15 Team process and individual contributions.....",
            "A Appendix: evidence index....9",
        ],
        ["Executive summary", "text mentioning 1 Introduction inline"],
        ["1 Introduction", "body"],
        ["body", "15 Team process and individual", "contributions"],  # wrapped heading
        ["A Appendix: evidence index"],
    ]

    found, missing = find_pages(pages)

    assert found == {
        "Executive summary": 3,
        "1 Introduction": 4,
        "15 Team process and individual contributions": 5,
        "A Appendix: evidence index": 6,
    }
    assert missing == []


def test_find_pages_reports_a_heading_it_cannot_find():
    """A line that only starts with the heading's words is not the heading."""
    find_pages = _load_pages_helper().find_pages
    pages = [
        ["Contents", "2 System overview......5"],
        ["2 System", "overview is mentioned here"],
        ["body"],
    ]

    found, missing = find_pages(pages)

    assert found == {}
    assert missing == ["2 System overview"]
