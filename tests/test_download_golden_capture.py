"""Tests for fixtures/download_golden_capture.sh.

The script is bash, not Python, so these tests exercise it as a subprocess. Each one builds a
small ZIP and a throwaway manifest (pointed at via the GOLDEN_CAPTURE_MANIFEST env var the script
reads) whose archive URL is a file:// path, so the script's real curl command runs and no network
access is needed. The script guards its "main" run behind
`[[ "${BASH_SOURCE[0]}" == "${0}" ]]`, so sourcing it from a small bash wrapper makes
`install_sample` and the hashing helpers callable in isolation.

Covers the failure paths raised in review on PR #22, and G-14's move from Drive to Zenodo:
- a frame-count mismatch is caught and fails loudly
- a content-hash mismatch (same count, different bytes) is caught and fails loudly, not just the
  count
- an archive whose own hash is wrong is never unpacked, and one that can't be fetched changes
  nothing
- the missing-tool early exit
- the happy path, including that SHA256SUMS.local is written with the portable hasher (sha256sum
  or shasum -a 256, whichever is on PATH)
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import stat
import subprocess
import zipfile
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
SCRIPT = REPO_ROOT / "fixtures" / "download_golden_capture.sh"


Files = list[tuple[str, str]]


def _write_zip(path: Path, files_by_sample: dict[str, Files]) -> Path:
    """An archive laid out like the published ones: <top folder>/<sample>/<photo>, with the
    README and manifest copy that sit beside the samples."""
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("top/README.txt", "about")
        for sample, files in files_by_sample.items():
            for name, content in files:
                archive.writestr(f"top/{sample}/{name}", content)
    return path


def _archive_block(zip_path: Path, sha256: str | None = None) -> dict[str, str]:
    return {
        "doi": "10.5281/zenodo.0",
        "filename": "set.zip",
        "sha256": sha256 or hashlib.sha256(zip_path.read_bytes()).hexdigest(),
        "url": zip_path.as_uri(),
    }


def _content_sha256(files: Files) -> str:
    """Mirror the script's sample_content_hash(): sha256 of the "<sha256 of file>  <basename>"
    lines, in filename order (the script's `find | sort` sorts paths, then hashes each file --
    it never sorts by hash), hashed again as one blob.

    F-08 (#196): sorting the combined "hash  name" strings instead, as this helper used to,
    sorts primarily by hash -- a different order from the script's whenever a hash's lexicographic
    order doesn't happen to match its file's name order. The two only agreed before by chance of
    the specific fixture names/content used here.
    """
    entries = [
        f"{hashlib.sha256(content.encode()).hexdigest()}  {name}"
        for name, content in sorted(files, key=lambda pair: pair[0])
    ]
    return hashlib.sha256(("\n".join(entries) + "\n").encode()).hexdigest()


def _capture(sample_id: str, files: Files, **overrides: object) -> dict:
    return {
        "sample_id": sample_id,
        "frames": len(files),
        "content_sha256": _content_sha256(files),
        **overrides,
    }


def _manifest(
    tmp_path: Path, captures: list[dict], archive: dict | None = None
) -> Path:
    data: dict = {"captures": captures}
    if archive is not None:
        data["archive"] = archive
    path = tmp_path / "manifest.json"
    path.write_text(json.dumps(data))
    return path


def _run_install_sample(
    tmp_path: Path, manifest: Path, sample: str, zip_path: Path, expected: int
) -> subprocess.CompletedProcess[str]:
    dest_root = tmp_path / "out"
    dest_root.mkdir(exist_ok=True)
    wrapper = tmp_path / "run.sh"
    wrapper.write_text(
        f"""#!/usr/bin/env bash
set -euo pipefail
source "{SCRIPT}"
install_sample "{sample}" "{zip_path}" "{expected}"
"""
    )
    wrapper.chmod(wrapper.stat().st_mode | stat.S_IEXEC)
    env = dict(os.environ)
    env["GOLDEN_CAPTURE_MANIFEST"] = str(manifest)
    env["GOLDEN_CAPTURE_OUT_DIR"] = str(dest_root)
    return subprocess.run(
        ["bash", str(wrapper)],
        cwd=dest_root,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


def _run_sample_ids(tmp_path: Path, manifest: Path) -> subprocess.CompletedProcess[str]:
    wrapper = tmp_path / "run_sample_ids.sh"
    wrapper.write_text(
        f"""#!/usr/bin/env bash
set -euo pipefail
source "{SCRIPT}"
sample_ids
"""
    )
    wrapper.chmod(wrapper.stat().st_mode | stat.S_IEXEC)
    env = dict(os.environ)
    env["GOLDEN_CAPTURE_MANIFEST"] = str(manifest)
    env["GOLDEN_CAPTURE_OUT_DIR"] = str(tmp_path / "out")
    return subprocess.run(
        ["bash", str(wrapper)], env=env, capture_output=True, text=True, check=False
    )


def _run_main(
    manifest: Path, out_dir: Path, path: str | None = None
) -> subprocess.CompletedProcess[str]:
    env = dict(os.environ)
    env.pop("GOLDEN_CAPTURE_OUT_DIR", None)
    if path is not None:
        env["PATH"] = path
    env["GOLDEN_CAPTURE_MANIFEST"] = str(manifest)
    bash = shutil.which("bash")
    assert bash
    return subprocess.run(
        [bash, str(SCRIPT), str(out_dir)],
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


@pytest.mark.parametrize(
    "manifest_name",
    [
        "golden_capture_manifest.json",
        "specimen_capture_manifest.json",
        "robustness_capture_manifest.json",
    ],
)
def test_committed_manifest_matches_its_committed_sha256(manifest_name: str) -> None:
    # F-08: each manifest's committed .sha256 is the checksum of the versioned inventory manifest
    # (fixtures/README.md) -- it only catches an accidental edit to the manifest if something
    # actually checks the two still agree. G-08 added the specimen set's, G-11 the robustness set's.
    manifest_path = REPO_ROOT / "fixtures" / manifest_name
    sha_path = manifest_path.with_suffix(".sha256")
    expected_line = sha_path.read_text(encoding="utf-8").strip()
    expected_hash, _, expected_name = expected_line.partition("  ")
    assert expected_name == manifest_name
    actual_hash = hashlib.sha256(manifest_path.read_bytes()).hexdigest()
    assert actual_hash == expected_hash


@pytest.mark.parametrize(
    "manifest_name",
    [
        "golden_capture_manifest.json",
        "specimen_capture_manifest.json",
        "robustness_capture_manifest.json",
    ],
)
def test_committed_manifest_names_its_zenodo_archive(manifest_name: str) -> None:
    # G-14: the script downloads whatever this block says, and fixtures/README.md gives readers
    # the same hash to check a manual download against, so the two have to agree.
    fixtures = REPO_ROOT / "fixtures"
    archive = json.loads((fixtures / manifest_name).read_text(encoding="utf-8"))[
        "archive"
    ]
    record = archive["doi"].removeprefix("10.5281/zenodo.")
    assert archive["url"] == (
        f"https://zenodo.org/records/{record}/files/{archive['filename']}?download=1"
    )
    assert len(archive["sha256"]) == 64
    readme = (fixtures / "README.md").read_text(encoding="utf-8")
    row = next(
        line
        for line in readme.splitlines()
        if line.startswith(f"| `{archive['filename']}`")
    )
    assert archive["sha256"] in row
    assert manifest_name in row


def test_specimen_manifest_lists_every_specimen_with_its_hash_and_cad() -> None:
    # G-08: one capture per G-02 specimen, 25-30 frames each (the story's criterion), every one
    # hash-locked so the downloader refuses rather than falls back to a count-only check, and
    # each mapped to the reference CAD it will be compared against (G-04). G-09 added G-05's
    # two printed parts, the control and the 4 mm hole shift (D-069), under the same rules.
    data = json.loads(
        (REPO_ROOT / "fixtures" / "specimen_capture_manifest.json").read_text(
            encoding="utf-8"
        )
    )
    sample_ids = [capture["sample_id"] for capture in data["captures"]]
    assert sample_ids == [f"g02_0{i}" for i in range(1, 7)] + ["g05_00", "g05_02"]
    for capture in data["captures"]:
        assert 25 <= capture["frames"] <= 30, capture["sample_id"]
        assert len(capture["content_sha256"]) == 64
        int(capture["content_sha256"], 16)
        assert capture["drive_folder_id"]
    cad = {entry["sample_id"]: entry for entry in data["reference_cad"]}
    assert sorted(cad) == sample_ids
    for entry in cad.values():
        assert (REPO_ROOT / entry["path"]).is_file(), entry["path"]
        assert entry["path"].endswith(entry["filename"])
    assert cad["g05_00"]["filename"] == "g05_00_control_50x32x20mm.stl"
    assert cad["g05_02"]["filename"] == "g05_02_hole_shift_4mm.stl"


def test_robustness_manifest_lists_the_three_g11_parts_with_hash_and_cad() -> None:
    # G-11: one capture per printed robustness part, 25-30 frames each (G-08's convention),
    # every one hash-locked so the downloader refuses rather than falls back to a count-only
    # check. The glossy and dark parts are g02_04 itself in another filament, so they map to its
    # CAD; the thin tray maps to the hollowed g11_01.
    data = json.loads(
        (REPO_ROOT / "fixtures" / "robustness_capture_manifest.json").read_text(
            encoding="utf-8"
        )
    )
    sample_ids = [capture["sample_id"] for capture in data["captures"]]
    assert sample_ids == ["g11_glossy", "g11_dark", "g11_thin"]
    for capture in data["captures"]:
        assert 25 <= capture["frames"] <= 30, capture["sample_id"]
        assert len(capture["content_sha256"]) == 64
        int(capture["content_sha256"], 16)
        assert capture["drive_folder_id"]
    cad = {entry["sample_id"]: entry for entry in data["reference_cad"]}
    assert sorted(cad) == sorted(sample_ids)
    assert cad["g11_glossy"]["filename"] == "g02_04_pentagon_r22x25mm.stl"
    assert cad["g11_dark"]["filename"] == "g02_04_pentagon_r22x25mm.stl"
    assert cad["g11_thin"]["filename"] == "g11_01_thin_wall_pentagon_r22x25mm.stl"
    for entry in cad.values():
        assert (REPO_ROOT / entry["path"]).is_file(), entry["path"]
        assert entry["path"].endswith(entry["filename"])


def test_robustness_manifest_hash_locks_the_two_vlm_stills() -> None:
    # G-11 criterion 2: A-01's screen-photo and wrong-part controls, formalised by file hash.
    # The screen photo has its own Drive file; the wrong part is golden s-05's IMG_4161.jpeg,
    # the same bytes A-01 used, so it points at that sample instead of a second copy on Drive.
    # The downloader only fetches `captures`; these are verified by hash after a manual download.
    data = json.loads(
        (REPO_ROOT / "fixtures" / "robustness_capture_manifest.json").read_text(
            encoding="utf-8"
        )
    )
    stills = {still["still_id"]: still for still in data["stills"]}
    assert sorted(stills) == ["g11_screen_photo", "g11_wrong_part"]
    assert stills["g11_screen_photo"]["role"] == "screen_photo"
    assert stills["g11_screen_photo"]["drive_file_id"]
    assert stills["g11_wrong_part"]["role"] == "wrong_part"
    golden = json.loads(
        (REPO_ROOT / "fixtures" / "golden_capture_manifest.json").read_text(
            encoding="utf-8"
        )
    )
    golden_ids = {capture["sample_id"] for capture in golden["captures"]}
    assert stills["g11_wrong_part"]["golden_sample_id"] in golden_ids
    for still in stills.values():
        assert len(still["content_sha256"]) == 64
        int(still["content_sha256"], 16)
        assert still["filename"].lower().endswith((".jpg", ".jpeg"))


@pytest.mark.parametrize("missing", ["curl", "python3"])
def test_a_missing_tool_is_named_before_anything_is_written(
    tmp_path: Path, missing: str
) -> None:
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    for tool in {"dirname", "curl", "python3"} - {missing}:
        found = shutil.which(tool)
        assert found
        (bin_dir / tool).symlink_to(found)

    result = _run_main(tmp_path / "manifest.json", tmp_path / "out", path=str(bin_dir))

    assert result.returncode == 1
    assert f"{missing} is required" in result.stdout
    assert not (tmp_path / "out").exists()


def test_install_sample_succeeds_on_matching_count_and_hash(tmp_path: Path) -> None:
    files = [("a.jpg", "AAA"), ("b.jpg", "BBB")]
    zip_path = _write_zip(
        tmp_path / "set.zip", {"s-test": files, "s-other": [("c.jpg", "C")]}
    )
    manifest = _manifest(tmp_path, [_capture("s-test", files)])

    result = _run_install_sample(tmp_path, manifest, "s-test", zip_path, 2)

    assert result.returncode == 0, result.stdout + result.stderr
    assert "content hash verified" in result.stdout
    # Only this sample's photos: not the README beside it, and not another sample's.
    assert sorted(p.name for p in (tmp_path / "out" / "s-test").iterdir()) == [
        "a.jpg",
        "b.jpg",
    ]


def test_install_sample_fails_on_frame_count_mismatch(tmp_path: Path) -> None:
    files = [("a.jpg", "AAA")]  # only 1 file, but expected below says 2
    zip_path = _write_zip(tmp_path / "set.zip", {"s-test": files})
    manifest = _manifest(tmp_path, [_capture("s-test", files)])

    result = _run_install_sample(tmp_path, manifest, "s-test", zip_path, 2)

    assert result.returncode == 1
    assert "expected 2 JPEGs, found 1" in result.stdout


def test_install_sample_fails_on_content_hash_mismatch(tmp_path: Path) -> None:
    """Same file count, different bytes: the P1 review gap. The first version of the script only
    checked the count, so a swapped or corrupted file would have passed silently."""
    original = [("a.jpg", "AAA"), ("b.jpg", "BBB")]
    swapped = [("a.jpg", "AAA"), ("b.jpg", "CORRUPTED")]
    zip_path = _write_zip(tmp_path / "set.zip", {"s-test": swapped})
    manifest = _manifest(tmp_path, [_capture("s-test", original)])

    result = _run_install_sample(tmp_path, manifest, "s-test", zip_path, 2)

    assert result.returncode == 1
    assert "content hash mismatch" in result.stdout
    assert not (tmp_path / "out" / "s-test").exists()


def test_install_sample_never_writes_outside_its_own_folder(tmp_path: Path) -> None:
    zip_path = tmp_path / "set.zip"
    with zipfile.ZipFile(zip_path, "w") as archive:
        archive.writestr("top/../../../s-test/a.jpg", "AAA")
    files = [("a.jpg", "AAA")]
    manifest = _manifest(tmp_path, [_capture("s-test", files)])

    result = _run_install_sample(tmp_path, manifest, "s-test", zip_path, 1)

    assert result.returncode == 0, result.stdout + result.stderr
    assert [p.relative_to(tmp_path).as_posix() for p in tmp_path.rglob("a.jpg")] == [
        "out/s-test/a.jpg"
    ]


def test_sample_ids_reads_every_sample_from_the_manifest(tmp_path: Path) -> None:
    # #196: main() looped over a hardcoded s-01..s-05 list instead of the manifest.
    manifest = _manifest(tmp_path, [_capture(s, []) for s in ("s-01", "s-02", "s-09")])

    result = _run_sample_ids(tmp_path, manifest)

    assert result.returncode == 0, result.stdout + result.stderr
    assert result.stdout.splitlines() == ["s-01", "s-02", "s-09"]


def test_main_installs_exactly_the_manifests_samples_not_a_hardcoded_list(
    tmp_path: Path,
) -> None:
    # #196: main()'s own loop (not just sample_ids() in isolation) must actually drive off the
    # manifest. A manifest using sample ids outside the old hardcoded s-01..s-05 is the only way
    # to prove it: this would fail looking up a hardcoded id if the old behaviour came back.
    files_a, files_b = [("x.jpg", "AAA")], [("y.jpg", "BBB")]
    zip_path = _write_zip(
        tmp_path / "source.zip",
        {"zz-alpha": files_a, "zz-beta": files_b, "zz-extra": files_a},
    )
    manifest = _manifest(
        tmp_path,
        [_capture("zz-alpha", files_a), _capture("zz-beta", files_b)],
        _archive_block(zip_path),
    )
    out_dir = tmp_path / "out"

    result = _run_main(manifest, out_dir)

    assert result.returncode == 0, result.stdout + result.stderr
    assert "set.zip: downloaded, hash verified" in result.stdout
    assert "zz-alpha: 1 JPEGs, content hash verified" in result.stdout
    assert "zz-beta: 1 JPEGs, content hash verified" in result.stdout
    # The ZIP is gone once everything is verified, and the sample the manifest doesn't list was
    # left in it.
    assert sorted(p.name for p in out_dir.iterdir()) == [
        "SHA256SUMS.local",
        "zz-alpha",
        "zz-beta",
    ]
    digest = hashlib.sha256(b"AAA").hexdigest()
    assert f"{digest}  ./zz-alpha/x.jpg" in (out_dir / "SHA256SUMS.local").read_text()


def test_main_refuses_an_archive_with_the_wrong_hash(tmp_path: Path) -> None:
    files = [("a.jpg", "AAA")]
    zip_path = _write_zip(tmp_path / "source.zip", {"s-test": files})
    manifest = _manifest(
        tmp_path, [_capture("s-test", files)], _archive_block(zip_path, sha256="0" * 64)
    )
    out_dir = tmp_path / "out"

    result = _run_main(manifest, out_dir)

    assert result.returncode == 1
    assert "set.zip: hash mismatch" in result.stdout
    assert not (out_dir / "s-test").exists()
    assert not (out_dir / "set.zip").exists()  # never takes the name a verified ZIP has


def test_main_reuses_a_verified_zip_and_replaces_a_bad_one(tmp_path: Path) -> None:
    files = [("a.jpg", "AAA")]
    zip_path = _write_zip(tmp_path / "source.zip", {"s-test": files})
    archive = _archive_block(zip_path)
    out_dir = tmp_path / "out"
    out_dir.mkdir()

    # A wrong file under the ZIP's name is downloaded again, not trusted.
    (out_dir / "set.zip").write_text("half a download")
    result = _run_main(
        _manifest(tmp_path, [_capture("s-test", files)], archive), out_dir
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert "set.zip: downloaded, hash verified" in result.stdout

    # A good one is used as it is: the URL here goes nowhere.
    shutil.copy(zip_path, out_dir / "set.zip")
    archive["url"] = (tmp_path / "gone.zip").as_uri()
    result = _run_main(
        _manifest(tmp_path, [_capture("s-test", files)], archive), out_dir
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert "set.zip: already downloaded, hash verified" in result.stdout


def test_main_keeps_the_zip_when_a_sample_fails(tmp_path: Path) -> None:
    files = [("a.jpg", "AAA")]
    zip_path = _write_zip(tmp_path / "source.zip", {"s-test": files})
    manifest = _manifest(
        tmp_path, [_capture("s-test", files, frames=2)], _archive_block(zip_path)
    )
    out_dir = tmp_path / "out"

    result = _run_main(manifest, out_dir)

    assert result.returncode == 1
    assert (out_dir / "set.zip").read_bytes() == zip_path.read_bytes()


def test_main_fails_loudly_when_the_manifest_has_no_captures_key(
    tmp_path: Path,
) -> None:
    # Review of PR #226: `done < <(sample_ids)` (a process substitution) hid sample_ids()'s exit
    # status from both `set -e` and `pipefail`. With a misspelled "captures" key, sample_ids()'s
    # own python -c raised KeyError and exited non-zero, but the loop still ran zero times and
    # main() printed that the download was complete and exited 0.
    manifest = tmp_path / "manifest.json"
    manifest.write_text(json.dumps({"capture": []}))  # misspelled on purpose

    result = _run_main(manifest, tmp_path / "out")

    assert result.returncode != 0
    assert "KeyError: 'captures'" in result.stderr  # the real cause, not just a failure
    assert "download complete" not in result.stdout


def test_main_fails_loudly_when_the_manifest_has_no_archive(tmp_path: Path) -> None:
    manifest = _manifest(tmp_path, [_capture("s-test", [("a.jpg", "AAA")])])

    result = _run_main(manifest, tmp_path / "out")

    assert result.returncode != 0
    assert "KeyError: 'archive'" in result.stderr
    assert "curl" not in result.stderr  # stopped before trying to download anything


def test_main_fails_loudly_on_an_empty_captures_list(tmp_path: Path) -> None:
    result = _run_main(_manifest(tmp_path, []), tmp_path / "out")

    assert result.returncode != 0
    assert "No samples listed" in result.stdout
    assert "download complete" not in result.stdout


def test_install_sample_fails_when_the_manifest_has_no_hash_recorded(
    tmp_path: Path,
) -> None:
    # #196: a sample with no content_sha256 recorded printed "content hash verified" even
    # though the comparison was silently skipped -- the hash check never ran. F-08's own
    # acceptance criteria is explicit that this must fail ("The downloader fails when a sample
    # has no hash"), not just report accurately and continue (review of PR #226).
    files = [("a.jpg", "AAA"), ("b.jpg", "BBB")]
    zip_path = _write_zip(tmp_path / "set.zip", {"s-test": files})
    manifest = _manifest(tmp_path, [_capture("s-test", files, content_sha256="")])

    result = _run_install_sample(tmp_path, manifest, "s-test", zip_path, 2)

    assert result.returncode == 1
    assert "content hash verified" not in result.stdout
    assert "no content_sha256 recorded" in result.stdout
    assert not (tmp_path / "out" / "s-test").exists()  # never swapped in


def test_install_sample_leaves_the_old_copy_untouched_on_count_mismatch(
    tmp_path: Path,
) -> None:
    # #196: the sample's folder was deleted before downloading, so a failed or partial download
    # destroyed the last verified copy instead of leaving it in place.
    dest = tmp_path / "out" / "s-test"
    dest.mkdir(parents=True)
    (dest / "old.jpg").write_text("OLD")
    files = [("a.jpg", "AAA")]  # only 1 file, but expected below says 2
    zip_path = _write_zip(tmp_path / "set.zip", {"s-test": files})
    manifest = _manifest(tmp_path, [_capture("s-test", files)])

    result = _run_install_sample(tmp_path, manifest, "s-test", zip_path, 2)

    assert result.returncode == 1
    assert (dest / "old.jpg").read_text() == "OLD"  # untouched
    assert not (dest / "a.jpg").exists()  # the bad copy never got swapped in


def test_main_leaves_the_old_copy_untouched_when_the_download_fails(
    tmp_path: Path,
) -> None:
    dest = tmp_path / "out" / "s-test"
    dest.mkdir(parents=True)
    (dest / "old.jpg").write_text("OLD")
    files = [("a.jpg", "AAA")]
    archive = _archive_block(_write_zip(tmp_path / "source.zip", {"s-test": files}))
    archive["url"] = (tmp_path / "gone.zip").as_uri()

    result = _run_main(
        _manifest(tmp_path, [_capture("s-test", files)], archive), tmp_path / "out"
    )

    assert result.returncode != 0
    assert "download complete" not in result.stdout
    assert (dest / "old.jpg").read_text() == "OLD"  # untouched


def test_install_sample_clears_a_stale_temp_folder_from_an_older_failed_run(
    tmp_path: Path,
) -> None:
    # Review of PR #226: a temp folder left behind by an older failed run (a different PID)
    # kept getting listed in SHA256SUMS.local next to the real sample on every later run,
    # since nothing ever cleaned it up. install_sample clears any `$dest.tmp.*` for this
    # sample at the start of its own next attempt.
    stale = tmp_path / "out" / "s-test.tmp.99999"
    stale.mkdir(parents=True)
    (stale / "stale.jpg").write_text("STALE")
    files = [("a.jpg", "AAA")]
    zip_path = _write_zip(tmp_path / "set.zip", {"s-test": files})
    manifest = _manifest(tmp_path, [_capture("s-test", files)])

    result = _run_install_sample(tmp_path, manifest, "s-test", zip_path, 1)

    assert result.returncode == 0, result.stdout + result.stderr
    assert not stale.exists()
