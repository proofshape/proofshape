# ProofShape

**Check a part's shape before it ships, with the supplier's phone and a printed board.**

A buyer uploads a CAD file and a tolerance table. The supplier puts the part on a printed
calibration board and photographs it with a phone, guided by the screen. A server builds a 3D
model in real millimetres, aligns the CAD to it, and returns a **Pass / Fail / Rescan /
Unverifiable** report with a deviation heat map.

It is a coarse check: heights to under 1 mm, walls to a few millimetres, on hand-sized parts. It
catches gross defects before a part ships. It complements a coordinate measuring machine (CMM)
and does not replace one.

**CS595 capstone · Fall 2026 · San Francisco Bay University** · Third place at the SFBU Capstone
Expo, 5 December 2026.

<p align="center">
  <img src="submissions/assets/expo/hero-scene.png" width="640"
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

On the M2 Max demo host, 30 photos go from upload to a measured model in 47–50 s (R-36).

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
  photo is taken, and the buyer is sent to a CMM (I-10, D-079).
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
the pinned dependencies in `requirements.txt`.

**Run the tests and checks** (the same ones CI runs on every pull request):

```bash
source .venv/bin/activate
ruff check . && ruff format --check . && python -m pytest -q
cd capture && npm ci && npm test && npm run typecheck && npm run lint
```

**Try the capture app without the service.** `cd capture && npm run dev:device`, then open the
printed `https://<LAN-IP>:5173` on a phone on the same Wi-Fi and accept the self-signed
certificate. It answers from a mock service with a canned model. Use the order code `PO-48213-A`.

**Run the whole system on a Mac** (the demo host, D-049, D-072). Terminal 1, at the repository
root:

```bash
PROOFSHAPE_RECON_DEVICE=mps PROOFSHAPE_BUYER_KEY=<key> GEMINI_API_KEY=<key> \
  uvicorn recon.service:app --host 127.0.0.1 --port 8000 --workers 1
```

Terminal 2, in `capture/`:

```bash
PROOFSHAPE_RECON_PROXY=http://127.0.0.1:8000 npm run dev:device
```

`PROOFSHAPE_BUYER_KEY` is a secret you choose; the buyer page asks for it before it creates an
order. Then create an order on `https://<LAN-IP>:5173/buyer.html` with the CAD of the part you're
scanning, print the sheet at 100% scale, and open the capture link on the phone. The service
refuses any order code that isn't in its store. Without a Gemini key, no part can Pass. More
detail is in [capture/README.md](capture/README.md) and [recon/README.md](recon/README.md).

**The hosted page** at https://proofshape.github.io/proofshape/ only captures during a
reconstruction window the team approves and runs on AWS. Outside one, it says the service isn't
configured (C-21, [runbook](docs/c21-expo-runbook.md)).

**Test data.** The five golden capture sets live on the team's shared Drive, never in git.
`bash fixtures/download_golden_capture.sh` fetches them. Print the board from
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
scripts/        helpers: dev setup, story-state checker, measurement scripts, deck and poster builders
docs/           manual, decisions, glossary, accuracy review, sprint plan, progress log, runbooks
stories/        the backlog: one file per story, indexed in stories/README.md
submissions/    what was handed in to the course: proposal, decks, reports, the expo poster
```

Each code directory has its own README with the details for each story built there.

## Documentation

| If you want to | Read |
|---|---|
| Use the system as a buyer or supplier, or print the board | [docs/manual.md](docs/manual.md) |
| Know why something is the way it is | [docs/decisions.md](docs/decisions.md) |
| Know what a term means | [docs/glossary.md](docs/glossary.md) |
| See how accurate it is, and how that was measured | [docs/accuracy-review-2026-11-20.md](docs/accuracy-review-2026-11-20.md) |
| See the original proposal | [submissions/2026-09-05-proposal.md](submissions/2026-09-05-proposal.md) |
| See the expo poster | [submissions/expo-poster.pdf](submissions/expo-poster.pdf) |
| See what was built and when | [docs/progress-log.md](docs/progress-log.md), [stories/README.md](stories/README.md) |
| Contribute, human or AI | [AGENTS_START_HERE.md](AGENTS_START_HERE.md), read first every session |

## How we worked

The work was split into small stories, each one pull request, across eight lanes: foundations,
reconstruction, capture, inspection, ground truth, generative AI, cross-cutting and planning. The
[story index](stories/README.md) is the live record of what is Done.

- Every change reached `main` through a pull request approved by another team member, with CI
  passing.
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
