# ProofShape

**Check a part's shape before it ships, with the supplier's phone and a printed board.**

A buyer uploads a CAD file and a tolerance table. The supplier puts the part on a printed
calibration board and photographs it with a phone, guided by the screen. A server builds a 3D
model in real millimetres, aligns the CAD to it, and returns a **Pass / Fail / Rescan /
Unverifiable** report with a deviation heat map.

It is a coarse check, and its accuracy has been measured only on a few hand-sized printed parts
on the board. Against calipers, heights read within 0.86 mm (the 95th percentile of five
comparisons, D-073), but in-plane edges only within 5.3 mm (eleven comparisons, D-078). It is
meant to screen for gross shape errors before a part ships, and it doesn't guarantee to catch
them: a planted 4 mm hole shift read the same as its control (#407). It complements a coordinate
measuring machine (CMM) and does not replace one.

**CS595 capstone · Fall 2026 · San Francisco Bay University** · Third place at the SFBU Capstone
Expo, 5 December 2026.

<p align="center">
  <img src="docs/assets/hero-scene.png" width="640"
       alt="A reconstructed part on the ChArUco board, with the 29 phone camera positions that photographed it drawn above it">
</p>
<p align="center"><sub>One real session: the 29 camera positions the phone shot from, and the
model built from them, coloured by deviation from the CAD.</sub></p>

---

## The problem

A buyer can't see a part before it ships. A supplier's photo doesn't measure anything, and a
proper inspection means sending the part to a lab. ProofShape gives the buyer a measured answer
from equipment every supplier already has: a phone and a printer.

## How it works

1. **The buyer creates an order** with a CAD file (STL, OBJ or GLB) and a tolerance per feature.
   An optional assistant turns a plain-English description into the tolerance table, which the
   buyer then reviews. The order comes with a printable sheet: the ChArUco board, the order code
   and a QR code.
2. **The supplier shoots a guided orbit** in the phone's browser, with no app to install. An
   arrow leads them through 13 positions around and above the part, and an option takes each
   photo automatically when the phone is on target. Each photo is checked on the phone for blur,
   exposure and duplicates before it is uploaded.
3. **The server reconstructs a metric model.** The board gives each photo its camera pose and the
   true scale. Meta's VGGT model predicts depth, and the depth is fused into one mesh. Every
   vertex is labelled **Observed** only if at least two photos from different angles saw it
   consistently.
4. **The server inspects it.** It registers the CAD to the model, checks for ambiguous
   orientations on symmetric parts, measures the deviation of the Observed surface, and applies
   the verdict rules below. A vision-language model (Gemini) checks sampled photos for a screen,
   a hand in the way, bad lighting or the wrong part.
5. **The report** gives the verdict, what to do next, the reason codes, the heat map, the
   observed fraction and a plain-language summary. It fits a phone screen and prints to PDF.

In R-36's home runs on the M2 Max demo host, 30 photos went from upload to a measured model in
47–50 s.

```mermaid
flowchart LR
  B[Buyer page<br/>CAD + tolerances] --> O[(Order store)]
  P[Phone browser<br/>guided capture] -->|photos + gyro| S[Reconstruction service]
  O --> S
  S --> R[Board pose and scale<br/>VGGT depth<br/>fusion, Observed labels]
  R --> I[CAD registration<br/>deviation, verdict<br/>VLM check]
  I --> Rep[Condition report<br/>heat map, PDF]
```

## The rules the verdict follows

These are the project's hard rules. Each one is a recorded decision in
[docs/decisions.md](docs/decisions.md).

- **Surface the camera didn't see never counts.** It is never measured, so it can't produce a
  Pass or a Fail. If nothing was observed, the answer is Rescan (D-005, D-080).
- **No CAD, no verdict.** Without a design to compare against, you get a measured model and
  nothing more (D-004).
- **It refuses tolerances it can't measure.** When an order is created, any critical tolerance
  below the measured method floor (about 3.69 mm) makes the order Unverifiable before a single
  photo is taken. Every session on it reports Unverifiable and tells the buyer to use a CMM
  (I-10, D-079). The buyer page doesn't show this yet: it first appears in the report.
- **Fail and Rescan are different answers.** A Fail is about the part: an observed deviation
  beyond the tolerance plus its own uncertainty. A Rescan is about the measurement: it isn't
  trustworthy yet, and the reason codes say why. A false Rescan costs one more capture. A false
  Pass ships a bad part.
- **An AI never decides the verdict.** The VLM can only turn a Pass into a Rescan, never into a
  Fail (D-084). Generative shape completion is never part of the model you see and never measured
  (D-058). The report's summary is built from the verdict's own fields in code, not written by a
  language model (D-082).

## How well it measures

Only these figures are measured, all on the ChArUco board and on small samples. Treat anything
else as an estimate.

| What | Figure | Source |
|---|---|---|
| Height noise floor (σ_floor) | 0.86 mm | G-04, D-073: five printed parts against calipers |
| Wall (in-plane) noise floor | 5.278 mm | R-37, D-078: eleven caliper-measured edges |
| Smallest critical tolerance accepted | about 3.69 mm (0.70 × 5.278) | I-10, D-077 |
| Top faces against the CAD | median within 0.12 mm, on all ten parts | [Accuracy review](docs/accuracy-review-2026-11-20.md) (P-41) |
| Walls against the CAD | 0.1–2.1 mm inside (median per part), single readings up to 5.6 mm | same |
| Tolerance at which a good part first Passes | 3.7–6 mm | same |
| Ten parts captured through the app, in two rooms | 3 and 2 Pass, the rest Rescan, no Fail | G-15 (P-42) |

The accuracy-review figures compare each model with its nominal CAD, so they mix print error,
reconstruction error and registration error. Most of G-15's Rescans were orientation ambiguity
on symmetric parts, which is the intended answer (D-061).

## What it can't do yet

- **Small in-plane defects.** A planted 4 mm hole shift reads like its control, so the
  planted-defect check isn't met (X-03, #407).
- **Intake on the buyer page.** The page still warns that tolerances aren't checked, and it
  doesn't show an Unverifiable order, so a supplier can capture one anyway (P-43).
- **A clean surface.** A thin skin of board a few millimetres above it can still be labelled
  Observed (#292). Measurement skips it outside the CAD's outline (D-086).
- **A reliable scale cross-check.** It is implemented, but it isn't a reliable diagnostic yet
  (R-42, #456).
- **A Pass without Gemini.** With no API key, or when a sampled photo can't be checked, the best
  result is a Rescan.
- **Transparent parts, walls thinner than about 2 mm, and dark finishes** reconstruct poorly.
- **Android** was checked once, on a Galaxy A15 in Chrome. Use an iPhone in Safari where you can
  (C-23, #483, #484).

The full list, with every verdict and error code, is in [the operating manual](docs/manual.md).

---

## Running it

You need Python 3.11 and Node 24. Real reconstruction needs an Apple Silicon Mac or a CUDA GPU.
The 32 GB M2 Max demo host takes a full 30-photo session. An 18 GB Mac manages about 14 photos
(#146).

**Set up the development environment** (one command, from the repository root):

```bash
./scripts/bootstrap_dev_env.sh
```

It creates `.venv`, installs the `recon` and `inspection` packages in editable mode, and installs
the pinned dependencies in `requirements.txt`. That is enough for the tests and the mock service
below, but not for real reconstruction.

**Run the tests and checks** (the same ones CI runs on every pull request):

```bash
source .venv/bin/activate
ruff check . && ruff format --check . && python -m pytest -q
cd capture && npm ci && npm test && npm run typecheck && npm run lint
```

**Try the capture app without the service.** `cd capture && npm run dev:device`, then open the
printed `https://<LAN-IP>:5173` on a phone on the same Wi-Fi and accept the self-signed
certificate. It answers from a mock service with a canned model. Use the order code `PO-48213-A`.

**Run the whole system on a Mac** (the demo host, D-049, D-072). Real reconstruction also needs
torch, torchvision and VGGT (`requirements-gpu.txt`), and the VGGT weights, a one-time 4.7 GB
download. The bootstrap script installs none of them. Do the
[one-time setup in the R-36 runbook](recon/README.md#one-time-setup-from-a-clean-checkout)
first: it gives the tested versions, a check that Metal is visible, the weights download, and a
buyer key kept in `~/.proofshape_buyer_key`, readable only by you.

Terminal 1, at the repository root. The second line asks for the Gemini key without showing it.
Press Enter to leave it empty: the service still runs, but no part can Pass without the key.

```bash
export PROOFSHAPE_BUYER_KEY="$(cat ~/.proofshape_buyer_key)"
printf 'Gemini API key: '; read -rs GEMINI_API_KEY; echo; export GEMINI_API_KEY
PROOFSHAPE_RECON_DEVICE=mps PYTHONPATH=.:inspect .venv/bin/uvicorn recon.service:app --host 127.0.0.1 --port 8000 --workers 1
```

Terminal 2, in `capture/`:

```bash
PROOFSHAPE_RECON_PROXY=http://127.0.0.1:8000 npm run dev:device
```

It prints the Mac's address on your network. Open `buyer.html` at that address on the Mac and
paste the buyer key: `pbcopy < ~/.proofshape_buyer_key` copies it without showing it. Create an
order with the CAD of the part you're scanning, print the sheet at 100% scale, and open the
capture link on the phone. The service refuses any order code that isn't in its store. The
[R-36 runbook](recon/README.md#r-36--demo-day-on-the-m2-max-runbook) covers the rest: a warm-up
run, a `curl` fallback for creating the order, what to do when something fails, and shutting
down. [capture/README.md](capture/README.md) has more on the capture app.

**The hosted page** at https://proofshape.github.io/proofshape/ is not a live reconstruction
service. The capstone's AWS backend was permanently decommissioned on 20 December 2026.
Use the local Mac or mock-service paths above. The [C-21 runbook](docs/c21-expo-runbook.md)
is retained as a historical record; any future hosted deployment needs a separate team decision.

**Test data.** The test photos are never in git. They are public on Zenodo,
[10.5281/zenodo.25445588](https://doi.org/10.5281/zenodo.25445588).
`bash fixtures/download_golden_capture.sh` fetches and checks the five golden capture sets, and
[fixtures/README.md](fixtures/README.md#the-public-archive) covers the other two sets. Print the board from
`fixtures/charuco_board.pdf` at 100% scale, and check that a square measures 20 mm.

## Repository layout

```
recon/          reconstruction service (Python, FastAPI): board pose, VGGT, fusion, provenance,
                orders, the capture agent and the VLM check
inspect/        CAD registration, deviation and verdict logic (importable as `inspection`)
capture/        the phone web app (TypeScript, Vite): capture, buyer page, model viewer, report
contracts/      openapi.yaml, the interface between capture and recon (v1.10.0)
tests/          the Python test suite
fixtures/       the ChArUco board PDF, reference CAD files, caliper readings, and the capture
                sets' manifests, checksums and download script (never the photos)
scripts/        helpers: dev setup, story-state checker, measurement scripts
docs/           manual, decisions, glossary, accuracy review, progress log, runbooks
stories/        the backlog: one file per story, indexed in stories/README.md
```

Each code directory has its own README with the details for each story built there.

## Documentation

| If you want to | Read |
|---|---|
| Use the system as a buyer or supplier, or print the board | [docs/manual.md](docs/manual.md) |
| Know why something is the way it is | [docs/decisions.md](docs/decisions.md) |
| Know what a term means | [docs/glossary.md](docs/glossary.md) |
| See how accurate it is, and how that was measured | [docs/accuracy-review-2026-11-20.md](docs/accuracy-review-2026-11-20.md) |
| See the original proposal, the expo poster, the final report or the final deck | [the `final-submission` release](https://github.com/proofshape/proofshape/releases/tag/final-submission) |
| See what was built and when | [docs/progress-log.md](docs/progress-log.md), [stories/README.md](stories/README.md) |
| Contribute, human or AI | [AGENTS_START_HERE.md](AGENTS_START_HERE.md), read first every session |

## How we worked

The work was split into small stories, each one pull request, across eight lanes: foundations,
reconstruction, capture, inspection, ground truth, generative AI, cross-cutting and planning. The
[story index](stories/README.md) is the live record of what is Done.

- Every change reached `main` through a pull request approved by another team member, with CI
  passing. After the final presentation the team dropped the approval rule: since 14 Dec 2026,
  the author merges their own pull request (D-087).
- One person per story, claimed on `main` before work started (D-037). A story is marked Done,
  with its measured hours, in its own pull request before it merges (D-038).
- Tests were written alongside the code. Fixtures, model weights and secrets are never committed.
- AI coding assistants were used throughout, under the rules in [AGENTS.md](AGENTS.md). Every
  change they made was reviewed by a person before it merged.

## Team

- Tabeen Raoof ([@TabeenRaoof](https://github.com/TabeenRaoof))
- Yashi Dalwala ([@dalwalyk](https://github.com/dalwalyk))
- Mamadou B Jallow ([@mbj1994](https://github.com/mbj1994))

Advised by Prof. Ahmed Banafa.

## Licence

Our own code is MIT (see [LICENSE](LICENSE)). The reconstruction model weights we build on carry
**non-commercial research licences**. That limits commercial use of a deployed system, not
publication of this repository or the coursework. The VLM check, the capture agent and the
tolerance-table assistant call Google's Gemini API, under Google's terms.
