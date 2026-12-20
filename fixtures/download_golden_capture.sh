#!/usr/bin/env bash
set -euo pipefail

# Download a capture set's photos from the public Zenodo archive (G-14). The manifest names the
# set's ZIP, its URL and its SHA-256; the default manifest is F-06's golden set. Photos remain
# outside git. Until 2026-12-20 this read the team's Google Drive, which is no longer public.
#
# The ZIP's own hash is checked first. Then, for each sample, the script verifies both the
# expected JPEG count and the expected content hash recorded in the manifest, so an archive that
# doesn't hold what this commit's manifest expects is caught instead of silently producing a
# different input on two developers' machines. It writes local per-file SHA-256 hashes after
# download so repeated downloads can be diffed by hand too.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${GOLDEN_CAPTURE_OUT_DIR:-${1:-$ROOT_DIR/fixtures/data/golden_capture}}"
MANIFEST="${GOLDEN_CAPTURE_MANIFEST:-$ROOT_DIR/fixtures/golden_capture_manifest.json}"

# Portable SHA-256: prefer sha256sum (GNU coreutils, Linux/CI), fall back to
# the BSD/macOS-native `shasum -a 256`. The project's documented local dev
# path is native Apple Silicon (D-010/D-012), which does not ship coreutils
# by default, so relying on sha256sum alone breaks there.
sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  else
    shasum -a 256 "$1" | awk '{print $1}'
  fi
}

sha256_stdin() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum | awk '{print $1}'
  else
    shasum -a 256 | awk '{print $1}'
  fi
}

# Combined content hash for one sample directory: sha256 of the sorted
# "<per-file sha256>  <basename>" lines. Changes if any file's bytes change,
# or if a file is added/removed/renamed — independent of the JPEG count
# check, which alone would miss a same-count file swap.
sample_content_hash() {
  local dir="$1"
  find "$dir" -type f \( -iname '*.jpg' -o -iname '*.jpeg' \) -print0 \
    | sort -z \
    | while IFS= read -r -d '' f; do
        printf '%s  %s\n' "$(sha256_file "$f")" "$(basename "$f")"
      done \
    | sha256_stdin
}

sample_ids() {
  python3 -c "
import json, sys
data = json.load(open(sys.argv[1]))
for c in data['captures']:
    print(c['sample_id'])
" "$MANIFEST"
}

expected_count() {
  python3 -c "
import json, sys
data = json.load(open(sys.argv[2]))
for c in data['captures']:
    if c['sample_id'] == sys.argv[1]:
        print(c['frames'])
        sys.exit(0)
sys.exit(1)
" "$1" "$MANIFEST"
}

archive_field() {
  python3 -c "
import json, sys
print(json.load(open(sys.argv[2]))['archive'][sys.argv[1]])
" "$1" "$MANIFEST"
}

expected_content_sha256() {
  python3 -c "
import json, sys
data = json.load(open(sys.argv[2]))
for c in data['captures']:
    if c['sample_id'] == sys.argv[1]:
        print(c.get('content_sha256', ''))
        sys.exit(0)
sys.exit(1)
" "$1" "$MANIFEST"
}

# Fetch the set's ZIP unless a copy with the right hash is already there: one left by a run that
# failed later on, or put there by hand. The download goes to a .part file, so a ZIP under its
# final name has always passed the hash check.
fetch_archive() {
  local url="$1" zip="$2" expected_hash="$3"
  if [[ -f "$zip" && "$(sha256_file "$zip")" == "$expected_hash" ]]; then
    echo "$(basename "$zip"): already downloaded, hash verified"
    return 0
  fi

  curl -fL --retry 3 -o "$zip.part" "$url"
  local actual_hash
  actual_hash="$(sha256_file "$zip.part")"
  if [[ "$actual_hash" != "$expected_hash" ]]; then
    echo "$(basename "$zip"): hash mismatch (expected $expected_hash, got $actual_hash)."
    echo "$(basename "$zip"): left at $zip.part, not used."
    exit 1
  fi
  mv "$zip.part" "$zip"
  echo "$(basename "$zip"): downloaded, hash verified"
}

# Write one sample's files from the ZIP into a directory. Python rather than `unzip`, which the
# script would otherwise have to ask for too. Only the file's own name is used, never the path
# stored in the ZIP, so nothing can be written outside the directory.
extract_sample() {
  python3 -c "
import pathlib, shutil, sys, zipfile
archive, sample, dest = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
with zipfile.ZipFile(archive) as z:
    for info in z.infolist():
        path = pathlib.PurePosixPath(info.filename)
        if not info.is_dir() and path.parent.name == sample:
            with z.open(info) as src, open(dest / path.name, 'wb') as out:
                shutil.copyfileobj(src, out)
" "$1" "$2" "$3"
}

install_sample() {
  local sample="$1"
  local zip="$2"
  local expected="$3"
  local dest="$OUT_DIR/$sample"
  local tmp_dest="$dest.tmp.$$"

  # Unpack into a sibling temp directory and verify there first, so a failed or partial run
  # never destroys the last verified copy at $dest. Only swapped in on success; left in place on
  # failure for inspection rather than cleaned up silently. A leftover temp directory from an
  # *older* failed run of this same sample is cleared first, so it doesn't keep getting listed in
  # SHA256SUMS.local next to the real sample on every later run; the directory this run itself
  # may leave behind on failure is still there for inspection.
  rm -rf "$dest".tmp.*
  rm -rf "$tmp_dest"
  mkdir -p "$tmp_dest"
  extract_sample "$zip" "$sample" "$tmp_dest"

  local count
  count="$(find "$tmp_dest" -type f \( -iname '*.jpg' -o -iname '*.jpeg' \) | wc -l | tr -d ' ')"
  if [[ "$count" != "$expected" ]]; then
    echo "$sample: expected $expected JPEGs, found $count (in $tmp_dest, not swapped in)"
    exit 1
  fi

  local expected_hash actual_hash
  expected_hash="$(expected_content_sha256 "$sample")"
  if [[ -z "$expected_hash" ]]; then
    echo "$sample: no content_sha256 recorded in the manifest; refusing rather than a"
    echo "$sample: count-only check (fixtures/README.md: the hash catches a same-count"
    echo "$sample: file swap or corruption the count alone would miss)."
    echo "$sample: left at $tmp_dest, not swapped in."
    exit 1
  fi
  actual_hash="$(sample_content_hash "$tmp_dest")"
  if [[ "$actual_hash" != "$expected_hash" ]]; then
    echo "$sample: content hash mismatch (expected $expected_hash, got $actual_hash)."
    echo "$sample: the photos in the archive differ from the ones this manifest records."
    echo "$sample: left at $tmp_dest, not swapped in."
    exit 1
  fi

  rm -rf "$dest"
  mv "$tmp_dest" "$dest"
  echo "$sample: $count JPEGs, content hash verified"
}

main() {
  local tool
  for tool in curl python3; do
    if ! command -v "$tool" >/dev/null 2>&1; then
      echo "$tool is required, and it isn't on PATH."
      exit 1
    fi
  done

  mkdir -p "$OUT_DIR"

  # Command substitution, not `done < <(sample_ids)`: a process substitution's exit status is
  # invisible to both `set -e` and `pipefail`, so a broken manifest (a KeyError from a misspelled
  # "captures", or an empty list) would otherwise run the loop zero times and still exit 0.
  local samples
  samples="$(sample_ids)"
  if [[ -z "$samples" ]]; then
    echo "No samples listed in $MANIFEST"
    exit 1
  fi

  # Assigned one by one, not passed as `fetch_archive "$(...)"`: a failing substitution in an
  # argument list doesn't stop the script, so a manifest without an archive block would go on to
  # run curl with an empty URL.
  local url filename archive_hash zip sample expected
  url="$(archive_field url)"
  filename="$(archive_field filename)"
  archive_hash="$(archive_field sha256)"
  zip="$OUT_DIR/$filename"
  fetch_archive "$url" "$zip" "$archive_hash"

  for sample in $samples; do
    expected="$(expected_count "$sample")"
    install_sample "$sample" "$zip" "$expected"
  done
  # Only reached once every sample is verified. A failed run keeps the ZIP, so a retry doesn't
  # download it again.
  rm -f "$zip"

  (
    cd "$OUT_DIR"
    : > SHA256SUMS.local
    find . -type f \( -iname '*.jpg' -o -iname '*.jpeg' \) -print0 \
      | sort -z \
      | while IFS= read -r -d '' f; do
          printf '%s  %s\n' "$(sha256_file "$f")" "$f"
        done >> SHA256SUMS.local
  )

  echo "Capture download complete: $OUT_DIR"
  echo "Local content hashes: $OUT_DIR/SHA256SUMS.local"
}

# Only run when executed directly, not when sourced (tests source this file
# to exercise install_sample() and the hashing helpers in isolation).
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  main "$@"
fi
