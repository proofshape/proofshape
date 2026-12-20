# Progress log

Running chronological journal of what has been decided, built and shipped. Complements — does
not replace — the per-story files in `stories/`, which stay the source of truth for a story's
own detail, and `sprint-plan.md`, which is the schedule.

**This file is the history.** One entry per story completed, pull request reviewed, or
measurement run. Newest at the bottom. Never delete an old entry — if something turned out to
be wrong, append a correction rather than editing the original, because the mistake is usually
more instructive than the fix.

**Why it earns its keep here:** the entries since the last class presentation *are* the "what we
did" slide. Keep this current and the biweekly review takes minutes to prepare instead of an
evening.

---

## Entry template

```
## YYYY-MM-DD — <ID> <short title> (<built | reviewed | merged | measured>)

**Who:** @member
**What changed:** one or two sentences.
**Command / how to reproduce:** the exact command, if there was one.
**Result:** numbers if there are numbers; "works" is not a result.
**Concluded:** what we now believe that we did not before.
**Next:** what this unblocks, or what it forces us to decide.
```

Keep entries short. Three or four lines is a good entry. If it needs more, most of it probably
belongs in the story file instead.

---

## 2026-09-05 — project scaffolding created (built)

**Who:** all three
**What changed:** `AGENTS.md`, `CLAUDE.md`, `docs/decisions.md`, `docs/glossary.md`,
`docs/story-template.md` and this log. The story backlog was split from one file into
`stories/<ID>.md` with `stories/README.md` kept as the index.
**Concluded:** twenty-two stories are written out for foundations and the reconstruction engine,
totalling 93 hours, of which about 42 sit on a serial chain that no amount of parallelism
shortens.
**Next:** F-01, F-05 and F-06 are Ready and have no dependencies — one each, starting day one.

## 2026-09-05 — proposal presented; repository restructured (shipped)

**Who:** all three
**What changed:** the proposal and its deck were presented to the class. Afterwards the folder
was reorganised: coursework deliverables into `submissions/` dated by hand-in, working documents
into `docs/`, the story index into `stories/README.md`, plus a `README.md` and `.gitignore`.
**Concluded:** the presentation happened on 5 September, three days earlier than the M0 date the
plan assumed. Whether the M0 spike ran before it is not recorded here — someone should note it.
**Next:** initialise the git repository and push, which is story F-01.

## 2026-09-05 — F-01: repository created, protected, and moved to an org (built)

**Who:** @TabeenRaoof
**What changed:** repo created public, MIT licence, eight branch protection rules applied, then
transferred from the personal account to the new `proofshape` organisation.
**Result:** both gates proven, not just configured — a merge without approval was refused
("base branch policy prohibits the merge") and a direct push to `main` was rejected (GH006).
All eight rules verified intact after the transfer.
**Concluded:** `enforce_admins` means nobody can bypass, including the owner, so with one
collaborator **no pull request can merge at all**. Correct behaviour, but it makes adding the
other two members the hard blocker on all further work.
**Next:** add collaborators, then PR #1 can be approved. F-02 and F-03 become Ready on merge.

## 2026-09-11 — F-02: repository skeleton and module boundaries (built)

**Who:** @dalwalyk
**What changed:** `/recon`, `/capture`, `/inspect`, `/contracts`, `/fixtures`, `/scripts` created,
each with a `README.md`. Root `pyproject.toml` registers `recon` as an editable package;
`inspect` deliberately left unregistered (D-030 — it collides with the standard library
`inspect` module). Root README gained a "Running each part" section.
**Command / how to reproduce:** `pip install -e .` from a clean venv.
**Result:** installs cleanly; `import recon` works; `import inspect` still resolves to the
standard library, confirmed in a scratch venv.
**Concluded:** the `inspect/` directory name (fixed by D-020) and a top-level Python import of
the same name can't both exist safely — packaging has to route around it, not the directory.
**Next:** F-04 (CI skeleton) and F-07 (reproducible dev environment) become Ready on merge.

## 2026-09-14 — F-02 marked Done; found a merged-but-corrupted story file (build)

**Who:** @TabeenRaoof
**What changed:** PR #6 merged, but `stories/F-02.md` was left at `State: In review` — the third
time this exact gap has hit us — and worse, the file was actually **corrupted**: it had two
`State:`/`Owner:` blocks stacked back to back (`In review`/`@dalwalyk` immediately followed by
`Ready`/`_unclaimed_`, the pre-merge content from `main`). Fixed: de-duplicated the header, set
`State: Done`, filled the completion record (PR #6, merged 2026-09-14, reviewed by
@TabeenRaoof — actual hours left blank, real data). Flipped `stories/README.md` and `F-02` to
`Done`, and `F-04` (its only remaining dependency) to `Ready`. `F-07` stays `Blocked` — it also
needs F-05, which is only `Ready`, not `Done`.
**Result:** verified by reading `git show <merge-commit>^1:stories/F-02.md` and
`^2:stories/F-02.md` directly — both parents made a single-line edit to the same `State:` and
`Owner:` lines, and the merge silently kept both instead of conflicting.
**Concluded:** GitHub's `mergeable: MERGEABLE` only means no conflict *markers* were left — it
does not mean the merged content is *correct*. A clean two-parent line-merge can still silently
duplicate a small, adjacent block instead of flagging it as a conflict, especially when both
sides touch only a line or two. We checked `mergeable` before every approval in this session and
treated it as sufficient; it isn't. This is a new failure mode, distinct from the state-drift
bug `scripts/check_story_states.py` (still unmerged, on PR #5) already guards against — that
script would have caught the *un-updated* state, but not this *duplicated* one, since the file's
first `State:` line was still technically correct.
**Next:** worth a follow-up: `check_story_states.py`'s regex only reads the *first* `**State:**`
match in a file. If a duplicate block like this recurs, the script would silently read the first
(possibly stale) one and miss the corruption entirely. Consider having it also flag a file with
more than one `**State:**` line, once PR #5 merges.

## 2026-09-13 — F-03: interface contract v1, frozen (built)

**Who:** @TabeenRaoof
**What changed:** `contracts/openapi.yaml` (five operations: createSession, uploadFrame,
finishSession, getReconstruction, getVerdict), ten example request/response files under
`contracts/examples/`, `tests/test_contract.py` (six tests, written alongside each schema per
D-029), and a new `CONTRIBUTING.md` recording the contract's change rule. Tier 1 is specified in
full; the verdict result is an envelope only, with tolerance-table internals marked
`x-proofshape-extends-at` for the not-yet-written inspection stories. D-031 reconciles F-03's
"all three approvals" with the sprint plan's "two approvals" (GitHub can't count the author's
own approval, so they're the same rule); D-032 records what v1 freezes and what it deliberately
leaves open.
**Command / how to reproduce:** `pip install -e ".[dev]"` then `pytest tests/ -v`.
**Result:** 13 tests pass (7 pre-existing plus 6 new). Confirmed each new test actually catches
its own defect, not just passes: mutated an unobserved region to `contributes_to_verdict: true`
(caught — D-005 hard rule), added a fifth verdict value (caught), deleted a required example
(caught — this also surfaced a real gap, four documented error responses had no example, fixed
by adding them plus a missing `no_cad_uploaded` error code the getVerdict 404 case needed and
didn't have), and renamed an operationId without renaming its examples (caught — orphan check).
All four mutations reverted after confirming.
**Concluded:** writing the "every operation has an example" test before filling in every example
found a real spec gap (missing error examples, a missing error code) that reading the acceptance
criteria alone did not surface — the same pattern as F-02's review-caught issues, just caught
before review this time.
**Next:** R-14 (reconstruction endpoint) and the S1 mock service can now build against a real
contract. Flagged separately, not fixed here: PR #11 (F-04)'s CI runs only ruff, no pytest job,
so the existing test suites don't gate any merge yet, and `required_status_checks` on `main` is
still empty so no CI result can block a merge — both are F-04's own acceptance criteria to meet.
Also flagged: an untracked, unrelated `capture/test.py` (a LeetCode exercise) is sitting in the
capture lane and should be removed before F-04's ruff job starts linting it.

## 2026-09-14 — F-04 closed out; required status checks wired up (built)

**Who:** @TabeenRaoof
**What changed:** #11 and #12 (F-04's Python and TypeScript CI lanes) merged this morning, but
neither PR set `State: Done`, updated the index, or filled the completion record — the exact
gap `AGENTS.md`'s merge-time DoD steps and `AGENTS_START_HERE.md` exist to catch, caught this
time by the mechanical check (`check_story_states.py`) rather than by either PR itself.
Corrected: `stories/F-04.md` → `State: Done`, `Owner: @dalwalyk` (was "Yashi" — the same
naming-convention nit flagged in review, fixed here since nobody else had), completion record
citing both PR numbers. Index row → `Done`. Separately, registered `ruff` and `typescript` as
required status checks on `main`'s branch protection — an admin-only setting that had been
sitting open since F-01, and the one piece of F-04's acceptance criteria (a lint failure
actually blocks a merge) that no amount of code in either PR could satisfy on its own.
**Command / how to reproduce:** `gh api .../branches/main/protection/required_status_checks
--method PATCH` with `contexts: ["ruff", "typescript"]`; `python3
scripts/check_story_states.py --fix` for the story bookkeeping.
**Result:** `required_status_checks.contexts` now lists both checks (confirmed by reading the
protection settings back, not just assuming the PATCH took). `check_story_states.py` reports
all states consistent afterward.
**Concluded:** actual hours for F-04 are unknown — neither PR recorded them — so the completion
record's hour field stays `<n>` rather than guessed, per D-033.
**Next:** nothing downstream depends on F-04, so this wasn't blocking anyone; it was purely
bookkeeping hygiene.

## 2026-09-15 — F-03 closed out; PR #16's D-031 claim corrected (built)

**Who:** @TabeenRaoof
**What changed:** PR #16 (@mbj1994) proposed keeping F-03 `In review` on the theory that D-031
required a second explicit approval before it could close, since @dalwalyk's review on PR #13
was recorded as `COMMENTED` rather than `APPROVED`. Checked the actual text: both `CONTRIBUTING.md`
and D-031 scope the two-approval rule to changes made **after v1 is frozen** — PR #13 is what
froze v1, so the rule never applied to PR #13's own merge, which needed and got the standard
single approval (from `@mbj1994`, who also merged it). The Codex review bot flagged the same
misreading independently, citing the same two sources. Requested changes on #16 rather than
approving it — it also turned out to be stale, opened before PR #15 merged, so its F-04 content
would have reverted that already-landed fix. Separately, correct the one real, valid point PR #16
surfaced: F-03 genuinely was still stuck `In review` despite a fully valid merge, because nobody
ran the merge-time DoD steps — the same gap class PR #15 fixed for F-04, just for a different
story. Also filled the Notes section, which @dalwalyk's own review on #13 correctly flagged as
still the unfilled template.
**Result:** `stories/F-03.md` → `State: Done`, completion record filled (PR #13, 4.5 h actual
against a 3 h estimate — the honest number I flagged at the time, not the estimate). Index
row → `Done`. `check_story_states.py` reports consistent afterward; nothing further unblocks
since R-14 also needs R-08, still `Blocked`.
**Concluded:** the class of bug PR #15 first caught (a merged story never closed out) isn't
unique to F-04 — `check_story_states.py` can't detect it at all, since it only flags file/index
*disagreement*, and a story stuck `In review` with both file and index agreeing looks
consistent to that script. Worth a genuine follow-up: teach the script to also flag any story
whose state is `In review` or `Claimed` while its own linked PR shows `MERGED`, rather than
relying on someone noticing by hand a second time.
**Next:** none — F-03 has no dependents besides R-14, which also needs R-08.

## 2026-09-17 — progress-review deck built for the 18 Sept review (built)

**Who:** @TabeenRaoof
**What changed:** built `submissions/2026-09-18-progress-review-deck.pptx` — 15 slides covering
how the project was planned (stories, the GitHub gate, the decisions log), what has shipped,
and the change of plan from three per-person lanes to all three of us on foundations and then
the reconstruction engine. Includes a re-planned Gantt reflecting that shape, and six
screenshots taken during the work — a story file, the definition-of-done checklist on a live
PR, a reviewer blocking a merge for missing tests, the approval gate, the GPU smoke test
passing, and a golden-capture frame. Assets live in `submissions/assets/2026-09-18/`, with a
narrowly scoped `.gitignore` exception so they can be committed without ever whitelisting
capture photographs. The generator is
committed at `scripts/build_review_deck.js` so the next six reviews are assembly rather than
invention, which is the only way the 18-person-hour review budget in D-015 survives.
**Command / how to reproduce:** `cd scripts && npm install && node build_review_deck.js
../submissions/2026-09-18-progress-review-deck.pptx`
**Result:** every figure in the deck was read from the repository rather than recalled — 4 of 7
foundation stories Done, 19 pull requests (15 merged, 2 closed, 2 open), 32 decisions logged,
13 tests green, 2 required CI checks, 79 golden-capture frames across 3 sessions. The deck
states plainly that there is no runnable pipeline yet and that M1 (25 Sept) will slip to early
October, because the critical-chain arithmetic in `stories/README.md` has said so since it was
written.
**Concluded:** the lane change is real and documentable, not a retrofit. The archived
pre-proposal draft (`docs/archive/team-proposal-v2.md`) has a "Lanes (to argue about)" section
with one owner per lane, and the submitted proposal still carries a Lane/Owner table with 97
hours budgeted per person. D-019 and D-020 replaced that with backend-first and
lanes-are-places on 4 September; what we have actually *done* since confirms it — all three of
us have worked only in foundations, and nobody has touched `capture/` or `inspect/`.
**Next:** see the marker below.

---

## ► NEXT DECK: covers 18 Sept → next review (~2 Oct 2026)

**Read this before building the next progress deck.** The 18 September deck covers everything up
to and including 17 September. **The next one starts from 18 September** — do not re-present
foundations, the GitHub process, or the lane change; the professor has seen all three. Those
slides exist to be cut, not repeated.

What the next deck needs to answer, using the standing four-slide template:

1. **What we said we would do** — this is already on record, from slide 13 of the 18 Sept deck:
   F-05, F-06, F-07, then R-02, R-01, R-04. The commitment made out loud was *"the golden capture
   going into the reconstruction model and a metric point cloud coming out — a running pipeline,
   not slides."* Hold the next deck to exactly that sentence.
2. **What works now** — a demo or a recording. If R-01 runs, show it running. Per the sprint plan's
   own rule, from R2 onward keep a screen recording of the working path in case the pod or the
   network fails in the room.
3. **What slipped** — M1 (25 Sept) was already flagged as slipping to early October *before* the
   gate. Report what actually happened against that, honestly, including real actual-hours
   numbers now that D-033 requires them.
4. **What we will have by the review after** — the next chain stories, R-06 onward.

Also carry forward, still open as of this entry:
- **O-003 — the review cadence is still unconfirmed.** The plan assumed every second Friday from
  11 September (R1 11 Sept, R2 25 Sept), but the real review is 18 September, which matches
  neither. Re-anchor the review dates in `docs/sprint-plan.md` once the actual schedule is known,
  rather than leaving the Gantt carrying dates nobody has verified.
- **Actual hours are missing on F-01 and F-04.** If anyone can still remember them, fill them in;
  if not, they stay blank, which is what D-033 requires.

---

## 2026-09-21 — F-05 shared GPU workspace (merged)

**Who:** @mbj1994
**What changed:** PR #21 merged the shared Lightning AI GPU workspace, GPU smoke-test tooling,
D-036, and downstream wording updates for F-07/R-15. Story close-out now records the measured
4 h actual and marks F-05 Done.
**Command / how to reproduce:** `bash scripts/start_gpu_workspace.sh` in the shared Lightning
Studio; full local verification on the reviewed branch was `pytest`, `ruff check .`,
`ruff format --check .`, and `python3 scripts/check_story_states.py`.
**Result:** all three members verified the shared T4 workspace; reviewer reported 20 pytest tests
passing on the final reviewed head. F-07 is now Ready because F-02 and F-05 are both Done.
**Concluded:** the remote GPU foundation is complete; Lightning is the primary shared GPU path,
with RunPod retained as fallback per D-036.
**Next:** claim F-07 and finish the reproducible development environment; F-06 is Ready and unclaimed (its own PR is separate and still under review).

---

## 2026-09-21 — F-06 golden capture set (merged)

**Who:** @mbj1994
**What changed:** PR #22 merged the golden capture set: five capture sets over four rigid shapes
(one reflective metal padlock shot under two lighting conditions), all JPEGs kept outside git behind
`fixtures/download_golden_capture.sh`, a Drive-backed `golden_capture_manifest.json` with per-sample
content checksums, and the s-04 triangular-prism reference CAD committed in-repo under
`fixtures/reference_cad/`.
**Command / how to reproduce:** `bash fixtures/download_golden_capture.sh` (needs `gdown`); the
mocked-Drive tests run offline via `python -m pytest tests/test_download_golden_capture.py`.
**Result:** review over two rounds tightened the real gaps — the gitignore reference-CAD exception,
Drive link sharing (401 for non-owners), per-sample content hashing (a same-count byte swap had
passed silently), macOS `shasum` fallback, and offline downloader tests. Reshooting two objects for
sample quality pushed actual to 6 h against a 5 h estimate.
**Concluded:** the only source of real photographs for the entire backend push is locked and
verifiable; captured bytes never enter git.
**Next:** F-06 satisfied for R-01/R-02; reconstruction can consume the golden capture.

---

## 2026-09-24 — F-07 reproducible dev environment (merged)

**Who:** @dalwalyk (PR #24), @mbj1994 (PR #25)
**What changed:** `scripts/bootstrap_dev_env.sh` is the one command for the dev environment, with
`requirements.txt` pinning every dependency. PR #24 delivered the bootstrap plus the Apple Silicon
clean-checkout verification; PR #25 added detection of Lightning's managed `cloudspace` Conda
environment so the same command works on the shared Studio (which refuses a second `.venv`), and
removed a duplicate editable install.
**Command / how to reproduce:** `bash scripts/bootstrap_dev_env.sh`, then `python -m pytest -q`.
**Result:** verified both halves of the acceptance criterion — Apple Silicon from a clean checkout
(reviewer, @TabeenRaoof) and the shared Lightning Tesla T4 (31 pytest passed, `ruff` clean,
`bash scripts/start_gpu_workspace.sh` → GPU CHECK: PASS, PyTorch 2.8.0+cu128, one Tesla T4).
Actual 3 h against a 3 h estimate.
**Concluded:** one command reproduces the environment on both the laptop and the shared GPU Studio;
Phase 1 foundations (F-01 through F-07) are all Done.
**Next:** R-01 (run the reconstruction model on the golden capture) is now unblocked — F-05, F-06,
and F-07 are all Done.

---

## 2026-09-25 — R-02 board detection and per-frame pose (PR open)

**Who:** @TabeenRaoof (PR #29)
**What changed:** `recon/board_pose.py` detects the D-034 ChArUco board in each frame and solves
a camera-from-board pose in millimetres (SQPnP + LM), reporting every failed frame with a reason.
Intrinsics come from the EXIF 35 mm-equivalent focal until R-03. Corrected D-034: the calib.io
print is OpenCV's `setLegacyPattern(True)` layout, not `False`; with `False` no frame got a pose.
**Command / how to reproduce:** `python -m recon.board_pose <capture folder>`, on each golden
sample after verifying it against the manifest's count and `content_sha256`.
**Result:** 138/142 frames posed across s-01…s-05 (26/26, 29/30, 25/27, 29/30, 29/29), every one
with the part partly hiding the board. Median reprojection RMS was 1.39–2.86 px per sample with
EXIF-only K; that's a self-consistency figure, not an accuracy claim. The 4 failures were checked
by eye (1 blurred, 3 near-table-level grazing views). 3.5 h actual against a 5 h estimate.
**Concluded:** metric board poses exist for the whole golden capture; the board definition in
code is now tested against the committed print file.
**Next:** on merge, R-03 (intrinsics from the board) unblocks, and R-04 needs only R-01.

---

## 2026-09-26 — R-02 merged; close-out

**Who:** @mbj1994 (review, approval and merge of PR #29); @TabeenRaoof (close-out)
**What changed:** R-02 set to `Done` in its story file and the index, and
`check_story_states.py --fix` flipped R-03 `Blocked` → `Ready`. Both were missed at merge time,
the same slip D-025's PR-template checkbox exists to catch, so they're done here in a separate PR.
**Next:** R-03 claimed by @TabeenRaoof. R-04 still waits on R-01.

---

## 2026-09-26 — R-01 first real VGGT runs on the shared T4 (in review)

**Who:** @dalwalyk
**What changed:** `recon/vggt_runner.py` loads a golden-capture folder, runs VGGT-1B and writes
`poses.npz`, `depth.npz`, `points.ply` and `run.json` (per-stage wall-clock timings) per run.
`requirements-gpu.txt` pins VGGT to an upstream commit and leaves the Studio's PyTorch alone.
**Command / how to reproduce:** on the Lightning Studio, `pip install -r requirements-gpu.txt`,
`bash fixtures/download_golden_capture.sh`, then
`python -m recon.vggt_runner fixtures/data/golden_capture/s-04`.
**Result:** PASS on s-04 (yellow prism, 30 frames, 6,091,680 points), s-01 (padlock, 26 frames)
and s-03 (rounded object, 27 frames) on the Tesla T4 in fp16. Single measurements on s-04:
model load 22.14 s, preprocess 14.70 s, inference 16.11 s, total 60.92 s. The s-01 and s-03
figures are in `stories/R-01.md`. The s-04 cloud shows the prism on a single, flat board plane.
Poses and depth are in VGGT's arbitrary scale, not metric. Findings: the `facebook/VGGT-1B`
weights are CC-BY-NC-4.0 (non-commercial); VGGT ignores EXIF orientation, and feeding the raw
sensor buffers gave coherent clouds; Google Drive rate-limited the fixture download once.
**Concluded:** the reconstruction backbone runs end to end on the shared GPU and emits the
output layout that R-11/R-12 should match (D-009).
**Next:** review, plus a clean-checkout run by a second member. After merge, R-04 has both its
dependencies (R-01, R-02) Done, and R-11/R-12 unblock. The weights are not yet on Teamspace
Drive (D-036), because no Drive mount was visible from the Studio.

---

## 2026-09-26 — Claim ownership shown in the backlog index (D-037)

**Who:** @TabeenRaoof
**What changed:** `stories/README.md` gains an **Owner** column. A claim now writes the claimer's
`@github-handle` in both the story file and the index. If an AI assistant claims, it writes the
person's handle, never its own name. The instructions are in `stories/README.md`, `AGENTS.md`,
`AGENTS_START_HERE.md`, `README.md`, the story template, the PR template and the sprint plan.
`check_story_states.py` now reports owner mismatches, missing or stray owners, non-handle and
AI-assistant owners, and any index row it can't parse (such rows used to be skipped silently).
**Command / how to reproduce:** `python3 scripts/check_story_states.py`, and
`python -m pytest tests/test_check_story_states.py`.
**Result:** all 22 current rows filled from their story files and consistent; 15 checker tests
pass, and the owner-match and unparsed-row tests each fail if their check is removed.
**Next:** #31 (R-01) merged first; its index row was carried into the new layout while
resolving #32. The R-03 claim branch already uses the Owner cell. R-01's owner handle
(`@yashidalwala`; the GitHub account is `@dalwalyk`) needs confirming by its owner.

---

## 2026-09-27 — R-01 and R-03 closed out; R-04, R-11, R-12 unblocked

**Who:** @TabeenRaoof (close-out). R-01 was merged by @dalwalyk (#31), R-03 by @mbj1994 (#33).
**What changed:** R-01 and R-03 set to `Done` in their story files and the index, with
completion records naming the owner, date and PR. `check_story_states.py --fix` then flipped
R-04 (needs R-01, R-02), R-11 and R-12 (need R-01) from `Blocked` to `Ready`.
**Result:** both merges had skipped the merge-time state step, three merges in a row now
(R-02, R-01, R-03), so the index showed finished work as `In review` and kept R-04, the
bottleneck story, `Blocked`. The actual hours in both completion records are left as
`<n> h actual` for their owners to fill in; they weren't measured by the person closing out.
**Next:** R-04 is the chain story and is `Ready`. R-11 and R-12 are available in parallel.

---

## 2026-09-28 — Set `Done` before merge, not after (D-038)

**Who:** @TabeenRaoof, with the ordering fix from @dalwalyk's review
**What changed:** the merge-time state change is now required as a commit pushed to a story's
own pull request before it merges, not as a follow-up action taken at or after the merge click.
`AGENTS.md`'s definition of done, its refusal list, `AGENTS_START_HERE.md`, `stories/README.md`
step 6, `README.md`, and the PR template all restate the rule this way. Recorded as D-038.
Also tightened D-037's claim instructions: a claim must reach `main` as its own small pull
request right away, not sit on an unmerged branch, closing the gap that lost a claim earlier
this session.
**Command / how to reproduce:** `python3 scripts/check_story_states.py` and
`python -m pytest tests/test_check_story_states.py`.
**Result:** no code behaviour changes; instructions and one decision entry only. Existing 93
tests pass, `ruff` clean, story states consistent. The PR's first draft said to push the state
commit "once approved, then merge" — @dalwalyk caught in review that `main` dismisses a stale
approval on every new commit (D-013), so a commit pushed after approval always forces a second
approval round. Fixed before merge: the state commit now has to be pushed *before* the approval
the PR merges on, not after.
**Concluded:** the same failure — a story merged without its state flipped — had already
happened three times in a row (R-02, R-01, R-03), each needing its own separate close-out pull
request. The fix follows D-037's pattern: make the artifact (the PR) incomplete without the
step, rather than relying on someone remembering it at the moment they're about to merge. That
this rule's own first draft conflicted with an existing decision (D-013) before anyone had even
approved it is itself a small instance of the same lesson.
**Next:** watch whether this actually holds on R-04's PR, the next one to close.

---

## 2026-09-28 — R-11 MASt3R GPU feasibility and adapter implementation started

**Who:** @mbj1994
**What changed:** claimed R-11 on main, pinned MASt3R upstream commit
`f5209afc300cec36239a7ac992263f36847bbba0`, verified it on the shared Lightning T4, then
added the MASt3R adapter and the single D-009 backend selector. VGGT remains the default.
**Measured result:** two-frame s-04 MASt3R inference passed in 1.96 s with 3.12 GiB peak
allocated GPU memory. Four-frame sparse global alignment passed in 13.72 s with 3.26 GiB peak,
returning four poses, four intrinsics matrices and finite dense depth/confidence at 384×512.
These are smoke tests only, not the story's required same-golden-capture wall-clock result.
**Compatibility finding:** the tested s-04 frame had EXIF orientation 1. The R-11 loader now
ignores EXIF orientation deliberately so other golden captures stay compatible with R-01/R-02's
stored-pixel convention. Camera-to-world poses are inverted to the R-01 camera-from-world
convention, and MASt3R uses the same four output filenames as VGGT.
**Next:** run the repository tests/Ruff on Lightning, then run the completed MASt3R path on all
30 s-04 frames and record its real wall-clock result before moving the story to review.


---

## 2026-09-28 — R-11 full s-04 MASt3R run and downstream compatibility check

**Who:** @mbj1994
**Command / how to reproduce:** run `recon.reconstruction_runner` on the 30-frame s-04 golden
capture with the MASt3R backend, writing to `fixtures/data/recon_runs/s-04-mast3r`, then pass
that output unchanged into `recon.metric_alignment` with the existing s-04 board poses.
**Measured result:** MASt3R PASS, 30 frames, 5,898,240 points, **249.89 s total wall-clock** on
the shared Lightning GPU. R-04 then consumed the MASt3R output without downstream code changes,
paired 29 frames, and PASSed with **12.167 mm RMS camera-centre alignment residual**.
The residual is a reconstruction/board-pose alignment diagnostic, not an object-accuracy or
tolerance result.
**Concluded:** R-11 has now demonstrated its required same-golden-capture wall-clock and the
R-01 output contract is usable by an existing downstream stage. Repository tests/Ruff and the
normal Definition-of-Done checks still need to be clean before R-11 moves to review.

## 2026-09-28 — R-04 closed by splitting its known-size tolerance judgment into R-16

**Who:** @yashidalwala (PR #39), reviewed by @TabeenRaoof.
**What changed:** R-04's known-size acceptance criterion originally asked for a measurement
*and* a stated tolerance. The measurement is now recorded — the s-04 specimen's B-C edge
reconstructs at 60.27 mm against @TabeenRaoof's caliper mean of 60.011 mm (PR #35), a 0.26 mm
(~0.4%) difference — but no tolerance exists anywhere in the project to judge that difference
against; it can only come from the ground-truth calibration study (`G-01` through `G-05`), which
hasn't run yet. A first attempt to close the gap anyway with a derived, provisional tolerance
(D-039, 3x the alignment RMS) was proposed, reviewed, and reverted in the same PR before merge —
@TabeenRaoof caught that it violated the "no promised numbers" rule for the same reason D-032
already declined to set I-01's tolerance-table fields early. Rather than leave R-04 open
indefinitely on a criterion it cannot control, its acceptance criteria were reworded to match
what it actually delivers (transform, board-frame mm output, per-frame residuals, and the raw
known-size comparison), and the tolerance judgment was split into a new story, **R-16**, which
carries the full measurement inline and stays `Blocked` on `R-04, G-03, G-04` until the real
study produces a number to apply. R-04 is now `Done` (9 h actual, est 6 h); `R-05` and `R-06`
cascaded from `Blocked` to `Ready`.
**Also in this PR:** removed an unverifiable "0.50 degrees" orientation-difference claim from
R-04's notes (flagged by @TabeenRaoof on PR #35 — no code in the repo computes that figure).
**Result:** 98 tests pass, `ruff` clean, `check_story_states.py` consistent. `docs/decisions.md`
has no D-039 entry — it was reverted in the same PR that proposed it, before any merge, so the
"a decision number doesn't carry its caveats forward" risk never materialized on `main`.
**Next:** R-05 and R-06 are `Ready` and unclaimed. R-16 stays `Blocked` until `G-01`–`G-05` exist
and produce a real tolerance; those aren't written up yet — `stories/README.md` deliberately
keeps Phase 3 titles-only until the sprint boundary, same reasoning as D-032.

## 2026-09-29 — C-01 minimal upload page (PR #52)

**Who:** @TabeenRaoof (PR #52).
**What changed:** the thin capture thread's first story — a plain-HTML page in `capture/` that
calls `createSession`, `uploadFrame` and `finishSession` against the frozen contract
(`contracts/openapi.yaml`, F-03), proving the wire format end to end before anything builds the
real app shell (C-04) around an assumption about it. Backed by a three-route local stub
(`capture/stub/contract-stub.ts`) that loads its canned bodies from `contracts/examples/*.json`
at startup so it can't drift from the contract — explicitly not the fuller S1 "mock service"
`docs/sprint-plan.md` describes.
**Also in this PR:** the first npm project outside `scripts/`, so it settles `capture/`'s tooling
— Vite + vanilla TypeScript + Vitest, local to `capture/`, Node 24 (**D-040**) — and moves
`.github/workflows/typescript-ci.yml` from a Node-20 root-`package.json` placeholder (which never
actually ran a test) to `capture/package.json` with `npm test` wired in, since Vitest 5 requires
Node ≥22.12. Also records how `gyro` actually travels inside the multipart `uploadFrame` request
(**D-041**), since the contract's own JSON example can't represent a multipart body's parts.
**Result:** 29 capture tests pass, `tsc`/`eslint`/`prettier` clean; repo-wide `pytest` (115),
`ruff` and `check_story_states.py` unaffected. Verified by mutation (sent `gyro` as `{x, y, z}`,
confirmed both `api.test.ts` and `page.test.ts` failed loudly, reverted) and by hand against the
real `npm run dev` server with `curl`, not just the test suite. C-01 is now `Done` (3 h actual,
est 3 h); `C-02` and `C-03` cascaded from `Blocked` to `Ready`.
**Next:** C-02 and C-03 are `Ready` and unclaimed. The thin capture thread is still behind
schedule (three sprints' allocated hours passed before this story started) — worth someone
picking up C-02 or C-03 soon rather than letting it slip further.

## 2026-09-29 — R-06 closed by splitting visual verification into R-17

**Who:** @dalwalyk (PR #54), reviewed by @mbj1994.
**What changed:** `recon/part_segmentation.py` keeps only geometry above the board plane and
inside the printed ChArUco pattern's footprint. Two things in the acceptance criteria needed
resolving against other files before any filtering logic could be written, both recorded in
`stories/R-06.md`'s notes: "sheet footprint" reads as the printed pattern's rectangle (160x120 mm,
`board_pose.py`'s `BOARD_SQUARES_X/Y * BOARD_SQUARE_MM`) rather than the physical, undetected
A4/Letter paper edge — `docs/glossary.md` defines "reference sheet" as "the ChArUco board" for
tier 1, and no code anywhere detects the actual paper outline; and "above the board plane" means
negative z, per `board_pose.py`'s own z-into-the-table convention, pinned by an explicit unit test
rather than left to a comment given this project's history with exactly this kind of sign mistake
(D-034's legacy-pattern flag). `read_ply` was added to `vggt_runner.py` (symmetric to the existing
`write_ply`; no PLY reader existed anywhere before this), and `apply_similarity_transform` was
extracted out of `metric_alignment.py`'s `AlignmentResult.transform_points` for reuse, with no
behaviour change. The story's third criterion — visual confirmation on all five golden
objects — needed real R-01/R-04 output that the implementing session's machine had no GPU access
to produce or check, so rather than leave R-06 open indefinitely on a criterion it couldn't
control, it was split into a new story, **R-17**, the same move R-04 made for its known-size
tolerance judgment (split to R-16). R-06 is now `Done` (4 h actual, est 4 h); `R-07` cascaded from
`Blocked` to `Ready`.
**Result:** 135 tests pass, `ruff` clean, `check_story_states.py` consistent.
**Next:** R-07 (TSDF fusion, the next chain story) and R-17 (the split-out visual check, needs
GPU Studio access) are both `Ready` and unclaimed.

## 2026-09-29 — R-07 closed by splitting real-golden-object mesh production into R-18

**Who:** @dalwalyk (PR #57), reviewed by @mbj1994.
**What changed:** `recon/tsdf_fusion.py` fuses R-01's per-frame depth into a metric TSDF volume
in the board frame (voxel-projection based: project every voxel into every frame's camera,
compare against that frame's measured depth, truncate and accumulate a running weighted average)
and extracts a mesh via marching cubes (`scikit-image`, primary) or Poisson reconstruction
(Open3D, lazily imported fallback). The load-bearing piece, worked out before writing any fusion
code: TSDF fusion needs each frame's camera pose *in the board frame*, which R-04 never produced
(it only gives points there). `recon/metric_alignment.py` gained
`apply_similarity_transform_to_extrinsic` to derive it — `R_board = R_o @ rotation.T`,
`t_board = scale * t_o - R_board @ translation`, with depth pre-scaled by `scale` — checked not
just by inspection but by composition: a cross-check test confirms unprojecting scaled depth
through the derived board extrinsic lands on exactly the same points `apply_similarity_transform`
gives directly. Masking reuses R-06's `segment_part` directly on each frame's unprojected
board-frame points, so board/table/hand pixels never contribute, and `extract_mesh_marching_cubes`
masks never-observed voxels out of `skimage.measure.marching_cubes` so unobserved space can never
fabricate a surface — the hard rule's "unobserved geometry never asserts anything," applied at the
meshing level. `scikit-image` was added to `requirements.txt`/CI (CPU-only, needed by every run);
Open3D was deliberately kept out of it, lazy-imported only inside the Poisson path, the same
pattern R-01 uses for torch/VGGT. Same gap as R-06→R-17: "produces a mesh for every golden object"
needed real R-01/R-04 output this session's machine had no GPU access to produce, so it was split
into a new story, **R-18** (checked for ID collisions across every branch first, same as R-17
was). R-07 is now `Done` (3 h actual, est 6 h); `R-08`, `R-09` and `R-13` all cascaded from
`Blocked` to `Ready`.
**Result:** 165 tests pass (1 skipped — the Open3D Poisson success-path test, since Open3D isn't
installed in CI; the not-installed error-message path is tested instead), `ruff` clean,
`check_story_states.py` consistent.
**Next:** R-08, R-09 and R-13 are all `Ready` and unclaimed — three chain/off-chain stories now
open at once. R-18 (the split-out real-data mesh check, needs GPU Studio access) is also `Ready`.

## 2026-09-30 — R-08 mesh cleanup and GLB export (PR #60)

**Who:** @dalwalyk (PR #60), reviewed by @mbj1994.
**What changed:** `recon/mesh_cleanup.py` takes R-07's raw fused mesh through: keep the largest
connected component (`scipy.sparse.csgraph` on a face-adjacency graph, dropping disconnected TSDF
noise), fill small boundary holes, decimate to a target triangle count, export a GLB. Hole-filling
is hand-rolled: boundary loops are found by walking edges used by exactly one face in the direction
induced by that face's own winding, so a 3-edge loop closes with one triangle directly and a longer
loop gets a correctly-wound centroid fan — loops longer than a configurable threshold are left open
on purpose, on the same "don't assert unobserved geometry" principle as the hard rule, even though
this story runs before R-09's per-vertex provenance exists to label anything. Unlike R-06/R-07, none
of this story's criteria need real captured photos, so it closed end-to-end with synthetic-mesh
tests in one session — no follow-up story.
**Dependency decision:** `fast-simplification` (real quadric decimation) and `pygltflib` (real GLB
read/write) are both core to this story's primary criteria — not a fallback like R-07's Open3D — so
both are real `requirements.txt`/CI dependencies. `scipy` pinned explicitly now that it's imported
directly. "Loads in a browser" is checked by `pygltflib` round-trip (a genuinely malformed GLB won't
parse back either), noted honestly as not a literal browser session rather than claimed as fully
verified — cheap enough to spot-check yourself that it didn't need its own story. No measured
numbers exist for target triangle count, "small holes," or a file-size limit; the defaults
(50,000 triangles, 15 MiB, 8-edge holes) are documented, configurable assumptions, same as
R-06/R-07's precedent. R-08 is now `Done` (3 h actual, est 4 h); `R-14` cascaded from `Blocked` to
`Ready`.
**Result:** 182 tests pass (1 skipped, unrelated — R-07's Open3D Poisson path), `ruff` clean,
`check_story_states.py` consistent.
**Next:** R-14 (Reconstruction endpoint, the last chain story before container deploy) is `Ready`
and unclaimed, alongside R-09, R-13, R-17 and R-18 from earlier entries.

## 2026-09-30 — R-13 per-stage latency table: mechanism done, not yet closed

**Who:** @TabeenRaoof.
**What changed:** `recon/timing.py` (new) renders any runner's `timings` dict as one table —
stage, seconds, share of total — and is now the single thing `vggt_runner.main`,
`mast3r_runner.main` and the unified `reconstruction_runner.main` all call, replacing three
separate copies of the same print loop. The unified CLI was actually the one place dropping the
per-stage detail down to just `total_s`, even though each backend's own entry point already had
it. `find_capture_frames` is now its own timed stage (`find_frames_s`) in both `vggt_runner` and
`mast3r_runner` — the one stage that was running untimed in the gap before `total_s`.
**Not marking R-13 `Done`:** its third acceptance criterion needs all three backbones recorded
on the same capture, and `colmap_runner.py` doesn't exist on `main` yet (R-12 is still open);
even once it lands, that measurement needs the shared Lightning GPU, not available this
session. `State` stays `Claimed`. See `stories/R-13.md`'s Notes for the full reasoning,
including why "backbones" is read as scoped to the three reconstruction methods and not R-07's
fusion stage, and a caught mistake: an early test asserted stage order on the *on-disk* `run.json`,
which is always written with `sort_keys=True` and therefore always alphabetical regardless of
when each stage ran — fixed to check the in-memory dict instead, which is what the table-printing
code path actually reads.
**Result:** 191 tests pass (1 skipped, unrelated), `ruff` clean, `check_story_states.py`
consistent.
**Next:** whoever picks up R-12 should expect a small, normal merge collision in
`reconstruction_runner.py` (both touch the same dispatcher). Once R-12 merges and someone with
GPU access runs VGGT, MASt3R and COLMAP on `s-04` with this code, record the real table in
`stories/R-13.md` and close it out.

## 2026-09-30 — R-09 per-vertex provenance (PR #65)

**Who:** @dalwalyk (PR #65), reviewed by @TabeenRaoof.
**What changed:** `recon/provenance.py` labels every mesh vertex Observed or Unobserved — the
mechanism behind the hard rule ("unobserved geometry can never pass or fail a part"). A frame only
counts as observing a vertex if the vertex also projects within a depth-consistency tolerance of
that frame's *measured* depth at the landed pixel (the occlusion check, reusing R-07's `fuse_tsdf`
logic via a newly-shared helper, `metric_alignment.project_points_to_camera`) — otherwise the back
face of any non-convex part would be miscounted as seen by a frame that's actually looking through
the object at its front. Observed requires two or more such observing frames whose widest pair's
triangulation angle clears a threshold; a vertex seen twice by nearly-coincident cameras stays
Unobserved, pinned by its own test. Two things needed resolving against existing docs before
writing any labelling logic: `docs/glossary.md`'s "Observed" definition matches this story's own
acceptance criteria exactly (view count + triangulation angle only) and deliberately excludes the
older course proposal's "σ below the tier's floor" clause — that's R-10's job, which depends on
R-09, not the reverse, so the story file's own criteria won over the older proposal doc. Vertex-
color GLB encoding (white = Observed, no color asserted yet; grey = Unobserved) follows
`contracts/openapi.yaml`'s "labels travel as vertex colors" spec and the proposal's own "drawn
gray" convention. `mesh_cleanup.write_glb`/`read_glb` gained an optional vertex-colors parameter;
`write_glb` stayed fully backward compatible, though `read_glb`'s return arity did change (2-tuple
to unconditional 3-tuple) — both existing call sites were updated, and the PR description was
corrected after review to state that precisely rather than call it a no-op. `provenance_run`
accepts either R-07's raw `mesh.ply` or R-08's cleaned `mesh_clean.glb` (R-09 depends only on R-07;
R-08 is a sibling, not a prerequisite), and persists the raw per-observation table to
`observations.npz` specifically for R-10 to reuse without recomputing projections. Nothing in this
story's criteria needs real captured photos, so it closed end-to-end with synthetic-mesh tests in
one session — no follow-up story, same as R-08. R-09 is now `Done` (3 h actual, est 5 h); `R-10`
cascaded from `Blocked` to `Ready`.
**Review notes:** two real fixes requested and made — the completion record's PR number was still
a placeholder, and both dated entries used the UTC calendar day instead of the local (Pacific) day
the work was actually done (the same mistake as PR #62's R-08 close-out, now the second occurrence
of this exact class of error).
**Result:** 225 tests pass (1 skipped, unrelated), `ruff` clean, `check_story_states.py`
consistent.
**Next:** R-10 (per-vertex uncertainty, builds directly on `observations.npz`) is `Ready` and
unclaimed, alongside R-13/R-14/R-17/R-18 from earlier entries.

## 2026-09-30 — C-02 camera permissions: mechanism and tests done, device check still open

**Who:** @TabeenRaoof.
**What changed:** `capture/src/camera.ts` (`mountCameraCheck`, `describeCameraError`,
`isGetUserMediaSupported`) adds the camera-permission check to C-01's existing page, as its own
`#camera-app` section rather than touching `page.ts`. Added `@vitejs/plugin-basic-ssl` and a new
`npm run dev:device` script (`HTTPS=true vite --host`) since Vite has had no `--https` CLI flag
since v3 — gated on an env var so C-01's existing plain-HTTP `npm run dev` is untouched. Verified
both modes actually serve (`curl -k` against `localhost` and the printed LAN IP for `dev:device`).
**Not marking C-02 `Done`:** two of its three acceptance criteria are checkable only by a human
tapping the button on a real iPhone over real HTTPS — no device, no network path to one, in this
session. `State` stays `Claimed`; `stories/C-02.md`'s Tests section has a manual-check template
ready to fill in once that happens.
**Verified by mutation, not just written:** the synchronous-`getUserMedia`-call requirement (the
hardest of the three criteria to get right, and the one most prone to silently regressing) has an
automated regression test — temporarily made the click handler `async` with a leading `await
Promise.resolve()`, confirmed it broke two tests for exactly that reason, reverted.
**Result:** 38 capture tests pass (29 from C-01, 9 new); `tsc`/`eslint`/`prettier` clean;
repo-wide `pytest` (225), `ruff` and `check_story_states.py` unaffected.
**Next:** hand-off to run `npm run dev:device` on a real iPhone and record the manual check —
once that's in, C-02 can close and C-03 (already `Ready`, depends on C-01 not C-02) can proceed
independently in the meantime.

## 2026-09-30 — R-10 per-vertex uncertainty (PR #71)

**Who:** @dalwalyk (PR #71), reviewed by @TabeenRaoof.
**What changed:** `recon/uncertainty.py` computes σ per vertex — standard deviation of depth
residuals (`measured_depth_mm - z_cam_mm`) across the frames that observe it, the conventional
meaning of σ per `docs/glossary.md` and D-006, neither of which pins down the exact statistic
beyond "spread." Observed vertices whose σ exceeds a threshold are downgraded to Unobserved (the
pipeline's only other state); a vertex with fewer than two observations gets `NaN`, not a
fabricated zero, and is left untouched by the downgrade step. The threshold is deliberately not
σ_floor — σ_floor needs the October calibration study and doesn't exist yet, the same situation
D-032 already settled for I-01's tolerance-table fields — so `DEFAULT_SIGMA_DOWNGRADE_THRESHOLD_MM`
(3.0 mm) is this story's own configurable, unmeasured assumption, same pattern as every prior
story's defaults. This story turned out unusually self-contained: it depends only on R-09's
*persisted output* (`mesh_provenance.glb`, `observations.npz`), not on camera poses or depth maps,
so the end-to-end test needed no fake capture run at all. `recon/provenance.py` gained
`colors_to_labels` (the inverse of `labels_to_colors`) so this story could recover R-09's labels
from the GLB's vertex colors directly. "σ distribution reported per golden object" is split out
to a new story, **R-19**, same resolution as R-06→R-17 and R-07→R-18. R-10 is now `Done` (2 h
actual, est 5 h).
**Review note:** the completion record initially shipped with a placeholder PR number
(`PR #nn`) even though `State: Done` was already set — @TabeenRaoof caught it (requesting the
real PR number, not just actual hours, per AGENTS.md's carve-out) and it was fixed in a follow-up
commit before approval.
**Result:** 238 tests pass (1 skipped, unrelated), `ruff` clean, `check_story_states.py`
consistent.
**Next:** R-19 (the split-out real-data σ distribution, needs GPU Studio access) is `Ready` and
unclaimed, alongside R-13/R-14/R-17/R-18 from earlier entries.

## 2026-10-01 — C-02 closed: manual check caught two real bugs no automated test could

**Who:** @TabeenRaoof, manual check performed on a real iPhone 16 (iOS 26.6, Safari 26.6).
**What changed:** the hand-off above led directly to two real fixes, both invisible to the full,
green 38-test suite because happy-dom doesn't render video at all:
- **Grant path:** the permission-granted indicator appeared and `getUserMedia` resolved, but the
  preview stayed blank — `<video>.srcObject` doesn't start playback on its own. Added `autoplay`
  and an explicit `.play()` call, plus a test (a spy on `.play()`) verified by mutation to
  actually fail if the call is removed.
- **Deny path:** the message had the right text but rendered in plain body-text color — present,
  but not actually noticeable, which doesn't meet this story's own "visible" wording. Fixed with
  bold/red error styling (a targeted fix for this one criterion, not the general UI polish still
  deferred to C-04), with tests locking in that error states are styled and the success state
  isn't.
**Result:** both the grant and deny paths re-verified working on the real device after each fix.
38 capture tests still pass (extended with new assertions, not new test cases), `ruff`/
`check_story_states.py` unaffected. C-02 is now `Done` (2 h actual, est 2 h).
**Concluded:** this is exactly the case `AGENTS.md`'s manual-check exception exists for — the
automated suite correctly covered everything it was capable of covering (including a real
regression guard for the hardest criterion, the synchronous `getUserMedia` call), and the manual
check caught the two things that genuinely needed a real device and a real browser.
**Next:** C-03 (gyro permission flow) is `Ready` and unclaimed, independent of C-02.

## 2026-10-01 — C-03 closed: manual check found nothing to fix, by design not luck

**Who:** @dalwalyk, manual check performed on a real iPhone 18 Pro Max (iOS 27.0, Safari).
**What changed:** `capture/src/gyro.ts` gained `isOrientationPermissionRequestNeeded`,
`describeOrientationError`, and `mountGyroCheck`, extending C-01's existing `parseGyroInput`
rather than replacing it. Built the same way @TabeenRaoof built C-02 (PR #72): everything that
doesn't need a real device was built and tested first, with the on-device grant/deny check left
as a written manual-check template; `State` stayed `Claimed`, not `Done`, until the real check
ran. Built directly on review lessons from PR #72, not just read about them — that review
surfaced two real bugs and a reuse problem in C-02, and all three had a direct analog here,
closed from the start rather than repeated: the missing-`autoplay`/`.play()` bug's analog
(requesting permission but never attaching the `deviceorientation` listener) is closed by a test
that dispatches a synthetic orientation event and asserts the DOM actually updates, not just that
status says "granted"; the double-click stream-leak analog is closed by disabling the button
synchronously for the duration of a pending `requestPermission()` call and guarding the listener
against being attached more than once; the `requireElement`/`requireButton` triplication finding
is closed by a new shared `capture/src/dom.ts` instead of a third copy.
**Manual check result:** both grant and deny worked on the first attempt — no fixes needed. Unlike
C-02's own device check, which caught two real bugs invisible to automated tests, this one found
nothing, and that's attributed to the two bug classes C-02's check caught having already been
identified and closed during this story's own build (see above), not to luck. One real platform
behaviour recorded for whoever does the next manual check on this app: once granted, iOS Safari
remembers the permission per site and won't re-prompt on reload — getting back to the deny prompt
required clearing that site's data in Settings → Safari → Advanced → Website Data first, not just
reloading.
**Review note:** the completion record initially shipped with a placeholder PR number (`PR #nn`)
even though `State: Done` was already set — @mbj1994 caught it, requesting the real PR number per
AGENTS.md's carve-out, and it was fixed in a follow-up commit before approval.
**Result:** 58 capture tests pass, `typecheck`/`lint`/`format:check` clean, repo-wide `pytest`/
`ruff`/`check_story_states.py` unaffected (a `capture/`-only change). C-03 is now `Done` (5 h
actual, est 2 h).
**Next:** R-17, R-18 and R-19 (the split-out golden-set/real-data criteria from R-06, R-07 and
R-10) are `Ready` and unclaimed.


## 2026-10-01 — R-14 reconstruction endpoint merged (PR #77)

**Who:** @mbj1994, reviewed and approved by @dalwalyk.
**What changed:** added the real FastAPI reconstruction service for the frozen F-03 `/v1`
contract: session creation, multipart frame + D-041 gyro upload, finish handoff, reconstruction
polling, structured contract errors, and GLB download. The service runs the existing R-02 board
pose → selected reconstruction backend → R-04 metric alignment → R-07 fusion → R-08 cleanup
chain, then applies R-09 provenance and R-10 uncertainty before serving the final labelled GLB.
Session state is file-backed under `PROOFSHAPE_DATA_DIR`; orphaned pending jobs are failed
explicitly after a service restart rather than leaving clients polling forever. Upload/finish race
conditions now return the documented `session_already_finished` envelopes instead of 500s, and
unexpected pipeline exceptions are converted into a terminal failed reconstruction.
**Contract note:** F-03's frozen `ErrorCode` enum has no dedicated malformed-request code. R-14
keeps malformed gyro uploads contract-valid for v1 using an allowed code with a message that
explicitly says it is not a VLM decision; a dedicated request-validation code requires the D-031
sprint-boundary contract process.
**Verification:** final CI passed Python pytest, Ruff lint/format and TypeScript checks. A real
Lightning smoke run on `fixtures/data/golden_capture/s-04` with VGGT returned
`status: complete`, `metric: true`, `reference_tier_used: charuco_board`, and a downloadable
996,488-byte GLB through `getReconstruction`. The measured stage timings for that run were
14.657 s board detection, 68.094 s reconstruction, 0.014 s metric alignment, 3.488 s fusion and
0.860 s export.
**Result:** R-14 is `Done` at 4 h actual (est 5 h); R-15 is now `Ready`.
**Next:** R-15 can be claimed for the Lightning container/deployment story.


## 2026-10-05 — R-19 golden-set sigma distributions completed (PR #87)

**Who:** @mbj1994, reviewed and approved by @dalwalyk.
**What changed:** completed the real-data R-19 check across all five golden captures and recorded per-object sigma distributions from the existing uncertainty pipeline.
- s-01: count 6,811; mean 1.588 mm; median 1.620 mm; p90 2.190 mm; 136 vertices downgraded.
- s-02: count 7,000; mean 1.504 mm; median 1.486 mm; p90 2.225 mm; 162 downgraded.
- s-03: count 5,623; mean 1.936 mm; median 2.077 mm; p90 2.743 mm; 593 downgraded.
- s-04: count 1,294; mean 1.834 mm; median 1.853 mm; p90 2.696 mm; 264 downgraded.
- s-05: count 2,151; mean 1.867 mm; median 1.927 mm; p90 2.647 mm; 193 downgraded.
**Finding:** the current 3.0 mm sigma downgrade threshold removed about 2% to 17% of defined Observed vertices depending on sample. That is neither nearly everything nor nothing across the five runs, so R-19 deliberately does not retune the threshold. The 3.0 mm value remains an unmeasured assumption pending the calibration study.
**Verification:** real Lightning GPU runs produced the required provenance and uncertainty outputs for all five golden objects; final Python CI and TypeScript CI passed on the D-038 close-out commit, and story-state consistency was clean in review.
**Result:** R-19 is `Done` at 1.33 h actual (est 1 h).
**Next:** keep the threshold unchanged until calibration. These measured distributions are a real-data baseline only for vertices retained as Observed after the 3.0 mm downgrade; they are not an uncensored pre-threshold uncertainty distribution and should not be used to calibrate the threshold itself.

## 2026-10-06 — R-18 golden-set TSDF mesh check: 2/5 pass, 3/5 flagged (PR #89)

**Who:** @dalwalyk, reviewed and approved.
**What changed:** ran `fuse_run` (R-07's TSDF fusion) on all five golden objects, real data, on the
shared Lightning pod. R-01/R-02/R-04 outputs already existed for all five from R-19's earlier
chain run, so this needed no fresh GPU reconstruction. Each resulting mesh was visually checked,
with the `--method poisson` fallback tried wherever the default marching-cubes output looked
degenerate.
**Result:** 2 of 5 pass cleanly — s-01 and s-02, which are the *same physical padlock* under two
lighting conditions, both via the Poisson fallback (no PoissonRecon warning, face/vertex ratio
≈2.0, smooth and continuous). 3 of 5 — s-03 (rounded object), s-04 (triangular prism), s-05
(rectangular prism) — show real reconstruction noise with both the default and Poisson methods;
PoissonRecon itself emitted `bad average roots` warnings for s-03 and s-05 specifically.
**Finding:** the pass/fail split exactly follows object identity, not chance — the only two
passing runs are the same physical object, and all three failing runs are three different
objects. That points at `segment_part`'s default height/footprint parameters suiting the
padlock's size and not the other three objects' geometry, per this story's own acceptance
criteria, which already names that class of cause as not automatically a fusion-logic defect.
Deliberately not chased further within this 1 h story — recorded precisely (per-object result,
exact warning text, the shared-object pattern) in `stories/R-18.md` rather than silently passed
or endlessly tuned, so the parameter-tuning work can be scoped properly as its own task later.
**Result:** R-18 is `Done` at 3 h actual (est 1 h).
**Next:** a future story to tune `segment_part`'s height/footprint parameters for s-03/s-04/s-05
would close this gap; not yet filed, since it needs someone to actually do the tuning work, not
GPU access someone currently lacks (the usual reason this project splits a story).

## 2026-10-06 — Audit of all closed R-stories: PR numbers and dates verified, 4 date errors found

**Who:** @dalwalyk, with Claude.
**What changed:** reviewed all 15 R-stories currently `State: Done` (R-01 through R-12, R-14,
R-18, R-19) for close-out honesty — not a fresh code-level re-review of each implementation, but
a systematic check that each one's completion record is real rather than drifted or fabricated:
- Every referenced PR number confirmed real and actually merged (`gh pr view`), not a stale or
  invented reference.
- Every completion-record date checked against the actual local (Pacific) timestamp of that
  story's specific close-out commit — not the PR's merge timestamp, which can be a day or more
  later than the close-out commit once a branch needs re-syncing with a moving `main` before it
  can land (confirmed this distinction matters directly: R-11's record looked suspicious against
  its PR's merge time but was actually correct against its own `mark story Done` commit).
- R-01 and R-03's `<n>` actual-hours placeholder checked against D-033 and confirmed as the
  explicitly sanctioned "stays blank" state (same as F-01 and F-04), not a violation.
- The "split to follow-up" references (R-06→R-17, R-07→R-18, R-10→R-19, R-04→R-16) confirmed to
  resolve to real, existing stories with consistent dependency chains.
**Finding:** 4 of 15 — R-03, R-04, R-06, R-07 — had a completion-record date one day later than
the true local date of their close-out commit, the same recurring UTC-vs-local mistake previously
caught by @TabeenRaoof on R-08 (PR #62), R-09 (PR #65) and R-10 (PR #73), but these 4 had slipped
through uncaught until now. All four carried the identical wrong date in *both* the story file's
completion record and the matching `docs/progress-log.md` entry header, confirming one shared
mistake at the time of writing rather than two independent ones. Fixed in a separate PR (#91),
each correction verified directly against that story's own close-out commit's local timestamp
before changing anything, not inferred from the pattern alone.
**Result:** 11 of 15 Done R-stories had no issues at all. 4 had a dating error now corrected.
Zero fabricated or stale PR references found.
**Next:** nothing blocking — this was a verification pass, not new work. Worth keeping in mind for
future close-outs: date by the close-out commit's own local timestamp
(`git log --format='%ad' --date=format-local:'%Y-%m-%d %Z' -1 <commit>`), not by session "today"
or by a PR's eventual merge time if the branch needed resyncing first.

## 2026-10-07 — C-06 frame gate closed (PR #97)

**Who:** @dalwalyk, with Claude, reviewed and approved.
**What changed:** `capture/src/frame_gate.ts` adds the three on-device frame checks the proposal
calls for — `checkBlur` (Laplacian variance), `checkExposure` (histogram clipping at the sensor
extremes), `checkDuplicate` (gyro delta plus image difference) — returning the three frozen error
codes (`frame_rejected_blur`/`frame_rejected_exposure`/`frame_rejected_duplicate`) that R-14 has
reserved since F-03 but, until now, only ever produced server-side, after a frame already
uploaded. `FrameGateResult` mirrors `api.ts`'s existing `ApiResult` discriminated-union style
rather than inventing a new one. All three are pure functions over a minimal structural
`FramePixels` type — not the DOM `ImageData` class, so no browser/jsdom/happy-dom dependency —
making this the one story in the capture thread so far with no manual-check exception at all.
**Two real design calls recorded in the story's notes:** the duplicate check requires *both* the
gyro delta and the image difference to be below threshold before flagging a duplicate (AND, not
OR) — a single signal is a weaker, noisier proxy, and discarding a real captured frame on a false
positive matters more for a one-shot physical capture than being slightly less aggressive about
trimming genuine duplicates; and the gyro delta is the max of the three per-axis absolute deltas
rather than a combined Euclidean distance, since alpha/beta/gamma are different physical rotation
axes and combining them into one number would need a rotation-geometry justification this story
didn't need.
**Result:** 70 capture tests pass (12 new), `typecheck`/`lint`/`format:check` clean, repo-wide
`pytest`/`ruff`/`check_story_states.py` unaffected (a `capture/`-only change). C-06 is `Done`
(3 h actual, est 3 h).
**Next:** C-04 (app shell) is still `Ready` and unclaimed — C-06 doesn't depend on it or get
depended on by it, so either can proceed independently. C-05 (live camera) remains `Blocked` on
C-04.

## 2026-10-07 — R-13 closed: real three-backbone measurement recorded (PR #98)

**Who:** @TabeenRaoof, reviewed and approved by @dalwalyk.
**What changed:** R-13's mechanism (per-stage timing shared across all three backbones) shipped
in PR #66 on 2026-09-30; the one remaining acceptance criterion — "recorded for all three
backbones" — needed a real measurement, which this PR supplies: all 30 real `s-04` golden-capture
frames run through VGGT, MASt3R and COLMAP on the shared Lightning T4.
- **VGGT:** PASS, 80.21 s total (model_load 45.0%, preprocess 24.6%, inference 20.7%).
- **MASt3R:** PASS, 265.90 s total — roughly 3.3x VGGT, almost entirely in `alignment_s` (79.6%
  of its total), consistent with iterative global alignment versus VGGT's single forward pass.
- **COLMAP:** REFUSED, 28/30 frames registered. Recorded as a legitimate, complete data point,
  not a gap to fix here — R-12 is designed to refuse rather than fabricate geometry when it can't
  register every frame, and the acceptance criterion is "recorded for all three backbones," not
  "all three succeed."
**Verified, not just read:** every print format (`RECON RUN: PASS - backend=..., N frames, M
points` and `RECON RUN: REFUSED - backend=..., registered=N/M, reason=...`) was checked against
`recon/reconstruction_runner.py`'s actual code during review, byte-for-byte. VGGT's and MASt3R's
stage percentages don't sum to exactly 100% on their own — traced to `total_s` being an
independently measured wall-clock span (`time.perf_counter()`, start to end), not the sum of the
named sub-stages, so a small untracked-overhead gap is expected, legitimate behavior, not an
inconsistency in the reported numbers.
**Result:** `pytest` 295 passed/1 skipped, `ruff` clean, `check_story_states.py --fix` reports
nothing to fix. R-13 is `Done`; actual hours left blank (same reasoning as R-01/R-03's completion
records — this story's real effort spans the original PR #66 session and a separate later
measurement session, and no single accurate number exists without the owner's own time
tracking).
**Next:** nothing blocked on R-13. R-15 (container/deploy) remains `Claimed` by @TabeenRaoof,
still pending its final live-redeploy verification.

## 2026-10-08 — C-04 app shell: mechanism and tests done, device check still open (PR #102)

**Who:** @dalwalyk, with Claude, reviewed by @TabeenRaoof.
**What changed:** `capture/src/shell.ts` (`mountAppShell`) replaces C-01/C-02/C-03's three
isolated demo sections (`#app`/`#camera-app`/`#gyro-app`) with one real flow: create a session
(reusing `api.ts`'s `createSession`), then request camera and gyro permission together, reusing
`camera.ts`'s/`gyro.ts`'s existing logic via two new exported functions
(`requestCameraPermission`, `requestGyroPermission`) rather than reimplementing it.
`mountCameraCheck`/`mountGyroCheck`/`page.ts` and their own tests are untouched — only
`index.html`/`main.ts` now mount the new shell. App-level state (`AppState`: session id,
camera/gyro granted, latest gyro reading) is a plain object returned by `mountAppShell`, not a
module-level singleton — the same lesson C-03's own `listening` flag already taught this
codebase about state leaking across test mounts.
**A real constraint the acceptance criteria didn't spell out:** iOS requires `getUserMedia`/
`requestPermission()` with no leading `await`, but the criteria describes "creates a session,
then requests permission," and session creation is itself an awaited network call. Resolved by
starting all three operations synchronously before awaiting any of them — verified by a
regression test (`button.click()`, no `await` in the test, assert both permission mocks already
fired), not just reasoned about.
**Caught in review, confirmed by reproduction, not just reading:** @TabeenRaoof found that
`createSession` can genuinely reject (real network failure, invalid JSON, an unexpected status),
not just resolve `ok:false` — nothing caught it, so the click handler's async IIFE aborted
mid-flight, leaving the Start button disabled forever with camera/gyro results never reflected
even though their real permission prompts had already fired. Fixed with `try`/`catch` around the
session await; camera/gyro are still awaited and reflected regardless of how session creation
turns out. A new regression test was confirmed to actually fail against the pre-fix code (not
just pass against the fix) before being kept.
**Two real bugs caught while writing tests, not assumed:** happy-dom's own `MediaStream` class
doesn't implement `getTracks()`, which `requestCameraPermission` calls to stop the stream
immediately after confirming it opened (this story only needs to prove permission was granted;
C-05 is the story that keeps a stream running) — fixed by giving the test fixture a working fake
rather than relying on happy-dom's incomplete real class. Separately, adding this story's
`shell.test.ts` as a second file needing the same fixed fetch port `page.test.ts` already used
produced a real `EADDRINUSE`, since Vitest runs test files in parallel by default — fixed with
`fileParallelism: false` in `vite.config.ts`.
**Not marking C-04 `Done`:** the one new thing on a real device — requesting both permissions
back-to-back in one flow, which neither C-02 nor C-03 tested in combination — can only be
checked by a human tapping the button on a real iPhone. `State` stays `Claimed`;
`stories/C-04.md`'s Tests section has a manual-check template ready to fill in once that happens.
**Result:** 80 capture tests pass (10 new); `tsc`/`eslint`/`prettier` clean, stable across
repeated runs; repo-wide `pytest` (305)/`ruff`/`check_story_states.py` unaffected.
**Next:** hand off to run the real-device check — once that's in, C-04 can close and C-05 (live
camera, currently `Blocked` on C-04) can proceed.

## 2026-10-11 — C-10 reconstruction result and mock service merged (PR #121)

**Who:** @mbj1994, reviewed and approved by @TabeenRaoof.
**What changed:** the live capture shell now finishes a session, polls the frozen-contract
`getReconstruction` endpoint through pending/complete/failed states, shows reference tier,
metric status, observed fraction and warnings, and explicitly says "No dimensional claims" for
non-metric results. The existing capture stub now serves canned reconstruction responses plus a
small renderable GLB, preserving HTTPS behind the device dev server; timeout/fetch-error states
can resume polling the same finished session.
**Result:** TypeScript and Python CI passed on the final reviewed head. C-10 closed at 1.5 h
actual against a 3 h estimate, with no frozen OpenAPI change.
**Concluded:** the capture app now has a contract-faithful post-finish path that works without
the paid reconstruction deployment and never turns a non-metric result into a dimensional claim.
**Next:** C-11 (model viewer) is now Ready and can render the GLB returned by this path.

## 2026-10-12 — R-21 height cut measured from the real board surface (PR #125)

**Who:** @TabeenRaoof, reviewed and approved by @mbj1994.
**What changed:** R-06's segmentation cut 2 mm above z=0, which R-04 doesn't actually put the
board on — R-17 measured it 1.6–5.4 mm off, with tilt up to 0.9°, costing up to a quarter of a
part's height (s-04). `recon/part_segmentation.py` gained `measure_board_surface`: a robust plane
fit on in-footprint near-board points, with the height threshold set from the fitted plane's own
point-density layer rather than a fixed margin, so it still clears the raised second board layer
R-17 found on s-01/s-02. `segment_part` now takes that fitted `BoardSurface` instead of defaulting
to z=0. `recon/tsdf_fusion.py`'s `fuse_run` fits the same surface from its own valid-depth pixels
and uses it for both the mask and the voxel grid's z bounds, so the fused mesh (and the deployed
service, which calls `fuse_run` directly) keep the same base. Chose to measure in R-06 rather than
fix R-04's alignment at the source (D-044), since R-22 was mid-flight on a different R-04 scale
question at the same time and touching R-04 would have moved the ground under that measurement.
Also fixed a latent crash in `fuse_run`, found while writing this story's tests: `segment_part`'s
finiteness check rejected the whole per-frame array if any single pixel had non-finite depth,
which `vggt_runner.py` already anticipates as a real case elsewhere.
**Result:** real-data rerun on all five golden objects: measured offsets 0.9–5.4 mm, tilt
0.23–0.78°, new height thresholds 2.5–6.0 mm (below R-17's old, over-cut thresholds on three of
five objects; s-01 and s-02 are exceptions, where the old cut happened to sit under the real
board's own noisy top rather than above it). s-04's base cut dropped from R-17's 7.4 mm (a
quarter of the part) to 2.5 mm. `fuse_run` smoke-tested end to end on s-04's real data. Repo-wide
`pytest` (325)/`ruff`/`check_story_states.py` clean on the merged head; R-21 closed at 1.5 h
actual against a 3 h estimate.
**Concluded:** the segmented point cloud and fused mesh now keep the part's full base on all five
golden objects, without reintroducing the raised second board layer R-17 flagged. D-044 records
the R-06-vs-R-04 decision and the full real-data numbers. The reviewer's close-out comments on the
second-member clean-checkout run and the golden-set visual pass/fail were left as non-blocking
rather than confirmed complete before merge — worth a follow-up check rather than assuming done.
**Next:** R-20's mesh rerun (confidence-filtered fusion) now sees an intact base rather than one
with the bottom cut off, making its before/after comparison against R-18 more telling.



## 2026-10-15 — C-11 model viewer merged (PR #131)

**Who:** @mbj1994, reviewed and approved by @TabeenRaoof.
**What changed:** C-11 added the interactive Three.js GLB viewer, wired it to completed reconstruction results, preserved raw GLB download access, and added explicit failed/missing-URL/load-error states. The real iPhone Safari device check confirmed rendering, one-finger orbit, pinch zoom, and GLB retrieval.
**Result:** TypeScript, pytest, and ruff CI passed on the reviewed head; the second-member clean checkout passed typecheck, lint, format check, tests, and dev startup. C-11 is Done at 5 h actual against a 3 h estimate.
**Next:** C-12 is Ready. The separate HTTP/2 contract-stub issue found during device verification is tracked outside C-11 and did not block this merge.



## 2026-10-15 — R-24 provenance counts only confidence-trusted observations (PR #143)

**Who:** @TabeenRaoof, reviewed and approved by @dalwalyk (including a clean-checkout run).
**What changed:** R-09's `compute_observations` let any depth-consistent pixel count as a frame
observing a vertex, including pixels R-20 had already dropped from `points.ply` and from fusion
for sitting at VGGT's confidence floor. So the hard rule's own mechanism could accept evidence the
rest of the pipeline had rejected. It now requires a boolean trusted-pixel mask
(`confidence_keep_mask`'s output, no "trust everything" default), and `provenance_run` resolves
the threshold the same way `fuse_run` does. The default is the run's own `run.json`, and an
explicit `min_confidence` (CLI `--min-confidence`) overrides it. That rule moved out of `fuse_run`
into a shared `recon.vggt_runner.resolve_min_confidence`, so the two stages can't drift apart.
`provenance.json` now records the threshold, its source, the dropped-pixel count and the
observation count.
**Result:** 16 new tests; removing the trust check makes 4 of them fail. Full suite 404 passed,
1 skipped. Golden-set rerun on all five objects, re-fused on current code, R-08-cleaned, and
labelled at 0.0 vs 1.0001 on the same mesh: confidence removed 2.8–4.5% of observations, and
`observed_fraction` fell 0–0.54 points (s-03 most: 39.76% → 39.22%). It always moved toward
Unobserved, never up. These are the first real-data `observed_fraction` figures recorded; neither
R-09 nor R-20 had any. R-10 sigma moved by ≤0.02 mm. R-19's finding still holds (3.0 mm downgrades
3.8–8.5%, neither everything nor nothing), but its per-object numbers describe the pre-R-20/R-21
pipeline, so a dated pointer was added to R-19's notes. R-24 closed at 0.9 h actual against a 3 h
estimate.
**Concluded:** fusion and provenance now trust the same pixels by construction. On today's meshes
the effect is small, consistent with those meshes already being fused from trusted pixels only.
The reviewer raised three non-blocking points, left for a later change rather than pushed after
approval:
- `service.py` has no error handling around `provenance_run` for the `run.json` errors `fuse_run`
  already maps. This can't happen today, because fusion reads the same file first.
- The three confidence report fields are built separately in provenance and fusion.
- `depth_conf` is upcast to float64 where float32 would do.

**Next:** none of the three needs its own story. The first is worth picking up by whichever story
next touches `service.py`'s pipeline. Two process notes:
- The venv's editable install points `recon` at the main checkout, so a script run from a git
  worktree silently imports the main checkout's code. `python -m pytest` from the worktree is
  unaffected.
- On macOS, `pytest tests/test_vggt_runner.py tests/test_tsdf_fusion.py`, in that order, segfaults
  natively. That is pre-existing; the full suite passes.



## 2026-10-15 — C-12 observed/unobserved colouring (reviewed)

**Who:** @mbj1994 (PR #142), reviewed by @TabeenRaoof; changes requested.
**What changed:** nothing merged yet. The PR remaps `recon/provenance.py`'s baked white/grey
vertex colours to a display palette. It adds a legend with a reserved Inferred slot, plus a
drift-guard test against the Python constants. Codex's colour-space comment was already fixed in
0ef1ba6.
**Result:** CI (pytest, typescript, ruff) green on head 775519b; 12 inline comments, three
blocking:
- `write_glb` emits no material, so GLTFLoader's default `metalness: 1` likely renders the palette
  near-black on faces away from the key light. This comes from reading three r180 and GLTFLoader;
  nobody has seen it on a device yet.
- The in-place remap is not idempotent: a geometry shared by two meshes turns entirely magenta.
  Reproduced with three 0.180.
- `remapModelProvenanceColors` has no tests.

The story's required one-line legibility addition to C-11's device check is also missing.
**Concluded:** the colour mapping and the drift guard are correct. The rendering path around them
has not been checked on a device, so the palette can't be called legible until the device check
the story already asks for is run.
**Next:** the author addresses the blocking comments, runs the device check, and re-requests
review. C-12 already shows Done on its branch (D-038); its actual hours need updating to include
the extra work.



## 2026-10-16 — F-01, R-13 and R-15 actual hours recorded

**Who:** @TabeenRaoof, owner of all three.
**What changed:** the three completion records had been closed as `<n> h actual` because only the
owner could supply the number. Now filled in by the owner: F-01 2 h (est 2), R-13 3.5 h (est 3),
R-15 5 h (est 4). The "left blank" notes in R-13 and R-15 now say who filled them in and when;
the earlier entries here that say "left blank" stay as they were.
**Next:** three Done stories still show `<n> h actual` for their owners to fill in: F-04 and R-01
(@dalwalyk), and R-03 (@mbj1994).



## 2026-10-16 — C-08 next-view scoring merged (PR #144)

**Who:** @TabeenRaoof, reviewed and approved by @dalwalyk.
**What changed:**
- New `recon/next_view.py` generates candidate camera views on a hemisphere over the part:
  25–40 cm, at most 60° from vertical, 147 by default, every limit and density an overridable
  constant. It scores each view by how many under-observed vertices it would see unoccluded,
  using Open3D `RaycastingScene` on the CPU, and ranks them best first.
- "Under-observed" is R-09's `Unobserved` after R-10's downgrade, reused through R-09's own
  constants rather than redefined.
- The hemisphere is centred on the part's footprint, not the board's corner origin, which is
  ~100 mm from the board's centre.
- Ties on the count break on how square-on the view is. A thin CLI reads R-10's
  `mesh_uncertainty.glb`.
- Open3D 0.18.0 is now pinned in `requirements.txt` (D-047), so the tests run in CI. Because of
  that, R-07's "Open3D not installed" test fakes the missing import instead of skipping, and
  R-07's Poisson test now runs in CI.

**Result:**
- Tests: all three of the story's synthetic tests pass. Full suite 463 passed, 0 skipped, on
  macOS and on Linux CI.
- Dependency cost: CI's install step went from 22 s to 55 s.
- Speed: on synthetic spheres, a full 147-candidate scoring run took 0.33 s at 45k vertices, and
  the raycasting alone ~1 s at 179k. That's one laptop, not a golden-object figure.
- Review: three non-blocking findings. Two were fixed before merge: defaults recomputed when
  overrides are given, and equal radii producing duplicate candidates. The third, batching the
  raycasts, was measured to make no difference and left as is.
- C-08 closed at 4 h actual against a 4 h estimate.

**Not confirmed:** no review or PR record says C-08 was run on a second member's machine from a
clean checkout. That box on PR #144's checklist was never ticked. A clean-venv install on the
author's machine and Linux CI both passed, but neither is the same check.
**Next:**
- Nothing has been run on a real golden object yet: there are no local R-10 outputs, and making
  them needs the GPU pipeline.
- Wiring the scorer into C-07's arrow is still a step no story owns.

Process note: `main` requires branches to be up to date, and it moved twice after the
re-approval, before C-08 could merge. Both times, updating the branch through GitHub (a merge of `main` that left the PR's own diff
unchanged) kept the existing approval rather than dismissing it.



## 2026-10-17 — P-22 planning lane: planning work gets stories (D-052)

**Who:** @TabeenRaoof (PR #153).
**What changed:** a P (Planning) lane, so planning, backlog, document and review work gets stories
and actual hours the way code does. D-052 sets the boundary: a story's own claim, close-out,
log entry and follow-up stories stay in that story's hours; P takes the work no single story owns,
plus work on someone else's story after it merged. `check_story_states.py` now accepts `—` as the
estimate for past work that never had one, and still rejects anything else that isn't `<number> h`.
**Result:** 23 P stories. P-01..P-19 record past work, from the 2026-09-05 proposal to the 2 Oct
review: 18 `Done`, plus P-17 (the manual refresh, #149) `In review`. P-20 and P-21 (midterm deck
and report) are claimed, P-22 is this PR, and P-23 (refresh the sprint plan) is Blocked until
P-17 is `Done`, since its manual pointer waits for #149. Every past
actual is `<n> h actual` until its owner fills it in. P-22 itself closed at 1 h actual (est 3).
Full suite 475 passed, 0 skipped after merging `main`. The checker has twelve new test cases.
Six failed before their fix: `—` read as an estimate on a P story, `.. h` and `. h` rejected,
and `—` reported on an F, R or C story. The other six are guards that passed before and after:
`-`, a blank and `TBD` are still rejected, and `2.5 h`, `10 h` and `3h` are still read.
**Review:** @mbj1994 requested changes. P-22's actual hours were filled in. `AGENTS.md`'s
definition of done now points to D-052 in this PR instead of waiting for P-23. @mbj1994 confirmed
their own name on P-01 and P-21. Also fixed: P-20's estimate became `—`, because it was set two
days into the work, and D-052's D-028 note was rechecked after D-047 merged.
@dalwalyk then requested changes (2026-10-17). This entry had called P-23 Ready when the index
says Blocked, and the story template gave no cue for `—`; both are fixed. A follow-up comment
found that the estimate pattern read `.. h` as an estimate, a gap since before this PR. The
pattern now needs a digit, with tests. `stories/README.md` now points to `AGENTS.md` for the two
P-lane exceptions rather than restating them. A second round from @dalwalyk the same day
found two more problems, both fixed. The checker read `—` on any lane, though D-052 allows it
only for P stories; a `—` elsewhere is now reported. And this entry's dates disagreed with
P-22's record, because a UTC date had slipped in. All dates are now 2026-10-17, local time.
**Next:** owners fill in their hours, and @dalwalyk confirms or removes their name on P-01, P-14
and P-21. #149 carries P-17's `Done` commit before it merges, which unblocks P-23.



## 2026-10-17 — P-17 operating manual refresh (PR #149)

**Who:** @TabeenRaoof. Reviewed by @dalwalyk and @mbj1994.
**What changed:** `docs/manual.md` had not changed since 2026-09-25. Each section's status now
matches `main`, with a new **In review** status for work that exists only in an open pull request
(today, C-13 in #146). Supplier capture (§5) and the result viewer (§8.1) are Works now against
the mock service. A new §0 says which README to use to run the app or the service. §9 lists the
codes the phone and the service actually return today, including that `vlm_veto` currently means
a malformed upload. §7 and §10 state the measured 4–9% scale error (R-22) and say not to read
dimensions off a model until R-23 lands. `AGENTS.md`'s repo map now lists the manual.
**Review:** both reviewers requested changes on the first version, and all three findings were
fixed. §9 gained `session_not_found` and `session_already_finished`. Its order-code row no
longer says only the mock checks codes, since the real service rejects a blank one. §5 no longer
calls C-08 In review after #144 merged. @dalwalyk re-checked the technical claims against the
code and approved. @mbj1994's change request was dismissed as addressed, since one approval is
enough. Not done: @dalwalyk's suggestion to add a manual line to the PR template.
**Result:** P-17 closed at 1 h actual (no estimate, D-052). Docs only; full suite 475 passed on
the merged branch. P-23 moved from Blocked to Ready.
**Next:** when #146 (C-13) merges, it flips the manual's eight **In review (C-13, PR #146)**
lines to Works now. P-23 (refresh the sprint plan; point the manual at D-052) is up for grabs.



## 2026-10-18 — P-24 ground-truth lane written up (G-01..G-09)

**Who:** @TabeenRaoof (PR #156). The claim, #155, was reviewed by @dalwalyk, who caught that
G-06..G-09 had no named scope until the claim listed them.
**What changed:** the G lane was five titles. It now has nine stories in a new Ground truth
section of `stories/README.md`, in critical-path order toward σ_floor: printer characterisation
on the SFBU lab printer, a specimen batch the size check can measure, calipering, error and
σ_floor for the board reference, the 2/4/8 mm defect ladder, calipering the golden-set parts and
the board sheet, the reliability curve that sets `k`, and photographing the batch and the ladder
as fixture sets. Every story measures against calipered prints, not CAD, and writes its method
down before measuring. `fixtures/README.md` defines the caliper-reading file they all write.
G-10 (sheet and card references) and G-11 (robustness set) stay titles-only.
**Result:** G-01 is Ready, G-06 is Claimed by @TabeenRaoof, and the other seven are Blocked. The
checker is consistent and `--fix` changes nothing. There's no code and no new decision. P-24
closed at 2.5 h actual, including the review round (no estimate was made before the work).
**Next:** G-01 (book the lab) and G-06 (caliper s-04, s-05 and the board sheet) can start now.
G-04 waits on R-23 (#152). Its PR, and G-07's, should get both reviewers before any measuring
starts, since that is where a method mistake becomes a wrong number.



## 2026-10-20 — P-25 inspection lane written up (I-01..I-05)

**Who:** @TabeenRaoof (PR #159). The claim, #158, was reviewed by @dalwalyk and also recorded
D-053, the `inspect/` import name.
**What changed:** the inspection lane was ten titles. Its first five are now stories in a new
Inspection section of `stories/README.md`, written from the settled method (proposal §7.1,
D-008): the synthetic mesh generator, which also puts D-053's package in place (`inspection`
at `inspect/inspection/`); CAD loading for ASCII and binary STL and GLB, with no unit conversion
because the pipeline's own GLBs hold raw millimetres; FPFH + RANSAC candidate poses with the
free-scale residual in the convention R-05's code defines; Tukey point-to-plane ICP; and the
orientation-ambiguity check, which keeps symmetry-equivalent poses separate so it can't be a
no-op on a symmetric part. No tolerance, `k` or σ_floor appears; every threshold is a declared
parameter (D-003, #157). `pyproject.toml`'s comment and `inspect/README.md` now point to D-053.
I-06..I-10 stay titles-only behind G-04 and D-032, and I-11 (OBJ loading) is added.
**Result:** I-01 and I-02 are Ready, I-03..I-05 Blocked, none claimed. The checker is consistent
and `--fix` changes nothing. P-25 closed at 2 h actual (no estimate was made before the work).
**Next:** I-01 and I-02 can start now and in parallel. I-03 needs both.



## 2026-10-20 — P-21 midterm report opened for review (PR #160)

**Who:** @TabeenRaoof, drafted with Claude; review requested from @dalwalyk and @mbj1994.
**What changed:** the midterm report draft (started locally 2026-10-16) lands in the repository,
so the team can review it as a pull request instead of a shared file. `scripts/build_midterm_report.js`
is the committed generator (the review artifact, same pattern as `scripts/build_review_deck.js`),
`submissions/midterm-report-draft.docx` its output, and figures in `submissions/assets/2026-10-16/`.
Content was refreshed against `main` on this date rather than left at its 16 October numbers: 41 of
44 foundations/reconstruction/capture stories done (was 40–42, hedged), 141 pull requests merged
(was 131), 656 tests passing (was 680, which had assumed two still-open pull requests merged),
48 decisions (was 49, same reason), C-08 shown merged rather than in review, and R-23 shown as its
own open pull request (#152) rather than "the next story." The figures were also recompressed from
print resolution to what a Word page actually needs, 8.7 MB to 1.6 MB, which is why the acceptance
criterion's "8 MB" note in `stories/P/P-21.md` is now "1.6 MB."
**Result:** `node scripts/build_midterm_report.js` runs clean; the `.docx` passes schema/relationship
validation. Full Python suite 475 passed on `main`; capture suite 181 passed. `check_story_states.py`
reports no change (P-21 stays `Claimed`; this PR advances it without closing it, same precedent as
R-15's and C-13's own non-closing pull requests).
**Next:** @dalwalyk and @mbj1994 read their own sections (Table 2 in the report names which), fill in
their student ID and surname, and fact-check their section against the code before approving — that
review also stands in for @dalwalyk's still-outstanding P-21 co-ownership confirmation (D-052).
Section 10's "C-13, pull request #146" wording, and the capture/progress/appendix numbers that
depend on it, need a follow-up pass once #146 or #152 actually merges.



## 2026-10-20 — P-21 correction: the report's content window is the start of term through Thursday 15 October, nothing after (PR #160)

**Who:** @TabeenRaoof, with Claude.
**What changed:** the entry directly above this one refreshed the report against `main` as it stood
when PR #160 was opened — which pulled in facts that landed *after* Thursday 15 October, the
content boundary this deliverable is supposed to hold to. Specifically it reported C-08 as merged,
R-23 as claimed with its own open pull request, the P/G/I lanes as existing, and — the one that
mattered most — C-13's phone session (order 600) as a **successful** real-phone reconstruction.
That session's own close-out commit is timestamped 2026-10-16 00:17 PDT, seventeen minutes past
the boundary; nothing in the report should have cited it.
Corrected against the verified state at the boundary: `main` at commit `3a373ed` (2026-10-15
21:52 PDT, the day's last commit) and C-13's own branch at `d296be9` (23:29 PDT, its last commit
before the post-boundary close-out) — not from memory. Section 10 now stops at the diagnosis (two
real-phone sessions, 19 and 17 frames, zero poses — frames from the live preview carry no EXIF
focal length) and the fix (D-050: calibrate from the board), with the fix validated only by
reprocessing the first failed session's own saved frames offline (0.20 px calibration RMS, 18/19
posed, observed fraction 0.17) — a live device confirmation was still pending as of this report.
Counts corrected to the boundary's real numbers: 40 of 44 stories, 130 merged pull requests, 45
decisions, 585 tests (404 Python + 181 TypeScript on `main`; C-13's own branch separately 418
Python + 203 TypeScript). `stories/P/P-21.md` gets a new acceptance criterion stating the boundary
explicitly, so it doesn't drift again on the next push.
**Flagged, not fixed here:** Figure 13 (the Gantt chart) is a cropped image from the midterm slide
deck and still shows "Today · 16 Oct" with the capture app marked fully done — its own caption now
says so plainly. The deck itself has the same post-boundary content throughout and has not been
corrected.
**Result:** `node scripts/build_midterm_report.js` builds clean (13 figures, 10 tables, down from
14/11 — the phone-session figure and the sessions table are gone, and the now-orphaned
`fig_phone_session.jpg` asset is removed); the `.docx` passes schema/relationship validation. Full
Python suite 475 passed; `ruff` clean; `check_story_states.py` consistent.
**Next:** same as before — @dalwalyk and @mbj1994 read their sections and fill in student ID and
surname. Additionally: whoever picks up C-13 next should know its live device confirmation is the
thing this report is explicitly *not* claiming yet, and the deck (P-20) needs the same correction
pass before it's fit to open for review.
**Review:** @mbj1994 requested changes on four wordings that overstated the 15 October
state, all fixed: the Tier 1 row now says the components were built but the end-to-end phone
connection was not yet confirmed and the VLM is not built; Figure 1's caption says the same
about the live link (Section 10.3); Stage 1 detects the board and solves pose where enough
corners are found, matching §5.1's 138 of 142; and R-05 compares three scale sources, not three
independent ones, since D-039 makes the board pitch the anchor. The team table's surnames and
student IDs are still for @mbj1994 and @dalwalyk to fill in.
**Close-out (2026-10-23):** @dalwalyk filled in their name and ID, and one team list now feeds
both the cover page and Table 2, with @TabeenRaoof's ID added. P-21 is `Done` at 10 h actual
(4 h @TabeenRaoof, 3 h each @dalwalyk and @mbj1994, as @TabeenRaoof reported). @dalwalyk
confirmed their share directly; @mbj1994's is unconfirmed. The final report shows Mamadou without
a surname or student ID, which were never supplied, and drops the cover's instructor and date
lines. Figure 13 now comes from #165's corrected timeline slide. @mbj1994's 10-21 change request,
whose four points were all fixed in `c1729ac`, was dismissed so the report could close.

## 2026-10-22 — I-01 synthetic mesh generator and the `inspection` package (merged)

**Who:** @dalwalyk (PR #170), reviewed by @TabeenRaoof and @mbj1994.
**What changed:** `inspect/inspection/` now exists (D-053's package layout) with
`inspection.synthetic`: densify a CAD mesh to a target edge length, apply a fixed
CAD-to-board-frame rotation composed with a random yaw/xy pose, add Gaussian noise along each
vertex's normal, label a connected patch of vertices Unobserved, and export via
`recon.mesh_cleanup.write_glb` with `recon.provenance`'s label colours. 16 new tests in
`tests/test_synthetic.py`, 2 more in `tests/test_packaging.py` for D-053's own acceptance check.
**Review round caught a real bug, confirmed numerically, before merge:** the CAD-to-board-frame
flip was `diag(1, 1, -1)` (determinant −1, a mirror), not a rotation — every synthetic part came
out as its own mirror image. @TabeenRaoof reproduced it by fitting a proper similarity from CAD
to output on a chiral tetrahedron and an s-04-shaped prism (both came back with the enclosed
volume's sign flipped and tens of mm of residual) and caught that the test fixture's equal legs
had hidden the bug — its own mirror image looked identical to itself. Fixed to `diag(1, -1, -1)`
(a proper 180° rotation about x); the fixture is now scalene; `det(rotation) == +1` and
signed-volume-sign tests added. Also caught: the sidecar recorded only a patch vertex *count*,
so a same-sized but different patch passed every test (fixed by recording
`patch_vertex_indices` and asserting set equality); and the Docker image no longer built,
because `pyproject.toml` now names the `inspection` package explicitly but the Dockerfile never
copied `inspect/inspection/` into the build context (fixed with one more `COPY`). All three
fixes were mutation-tested by hand: reverting each one individually fails exactly the test(s)
meant to catch it.
**Result:** I-01 is Done, 3 h actual (est 4). Full suite 495 passed, ruff and
`check_story_states.py` clean. I-02 was already Ready and independent; I-03 still needs both.
**Worth knowing if you pull this:** any existing `.venv` needs
`./scripts/bootstrap_dev_env.sh` (or `pip install -e .`) re-run after this merge, or
`import inspection` fails and the test suite stops at collection — @TabeenRaoof hit exactly that
with an older environment during review.



## 2026-10-23 — P-26 first generative-AI stories written up (A-01, A-04, A-06, A-08, A-10, A-11)

**Who:** @TabeenRaoof (PR #174, reviewed by @dalwalyk). The claim was #168.
**What changed:** generative AI is a third of the course requirement, never cut (D-017), and was
overdue from S2/S3. Six stories in a new Generative AI section of `stories/README.md`, written
from the proposal (§6.5–§6.7, §8.3, §9):
- A-01: VLM frame supervision on sampled frames with a pinned Gemini Flash-Lite model; one atomic
  result file per frame, never a silent pass, and the key redacted in both deploy calls.
- A-10: a spike to choose the diffusion-based completion model.
- A-04: the completion stage, K samples stored beside the pipeline with the verdict mesh and σ
  byte-identical.
- A-11: one D-031 request to show the VLM hint and give malformed uploads their own error code.
- A-06: the agent's five tools as typed, deterministic server functions.
- A-08: the deterministic capture policy the agent falls back to.

A-02, A-03, A-05, A-07 and A-09 stay titles-only.
**Result:** A-01, A-06, A-10 and A-11 are Ready; A-04 and A-08 Blocked; none claimed. The checker
is consistent and `--fix` changes nothing. P-26 closed at 1.5 h actual. No code, no new decision.
**Next:** A-01, A-06, A-10 and A-11 can start now. A-11 and any A-06 contract change are D-031
requests, timed for the Oct 30 or Nov 13 sprint boundary.





## 2026-10-20 — P-20 midterm deck corrected to the 15 October cutoff (PR #165)

**Who:** @TabeenRaoof. Follows the same correction made to P-21's midterm report (PR #160)
earlier the same day, applied to the deck.
**What changed:** the deck drafted on 16 October, before this lane existed, described the first
real-phone session as verified working end to end. It wasn't: that session's own close-out
commit, `9e8942b`, is timestamped 2026-10-16 00:17 PDT, seventeen minutes past this
deliverable's own cutoff (start of term through Thursday 15 October, nothing after — now its
own acceptance criterion in `stories/P/P-20.md`, matching P-21's). The deck was rebuilt from a
new generator script, `scripts/build_midterm_deck.js`, committed as the reviewable artifact the
same way `scripts/build_midterm_report.js` was for P-21. Every number was checked against `main`
at commit `3a373ed` (2026-10-15 21:52 PDT, the day's last commit) and, where slide 10 cites
C-13's own branch directly, against that branch's last commit before midnight, `d296be9`
(23:29 PDT): stories done 40/44 (not 42), 130 PRs merged (not 131), 585 tests passing — 404
Python + 181 TypeScript (not 680), 45 decisions (not 49), capture app 11/13 (not 13/13, a real
bug in the original draft since C-13 was already described elsewhere as open). Slide 10 no
longer claims a working phone session; it now shows the two failed attempts (deployment
chicken-and-egg, then zero poses from missing EXIF focal length) and the fix, D-050, validated
offline only, with live-device confirmation stated as not yet done. Slide 13's Gantt chart was
corrected in the chart code itself, not just captioned: the "Today" line moved from 16 to 15
Oct, and no bar marked done extends past the 15th.
**Result:** figures reused from P-21's already cutoff-checked set in
`submissions/assets/2026-10-16/`, plus one new crop for the title slide. Full suite and
`check_story_states.py` pass on the branch. `State` stays `Claimed`, matching P-21's pattern —
this PR advances the story, it does not close it.
**Next:** @dalwalyk and @mbj1994 present 10 of the 15 slides between them, so the PR asks both
to read their own sections against the code as it stood on 15 October before approving. Once
C-08, C-13 and R-23 actually land, both the deck and the report need a second pass with the
post-cutoff numbers, as next-steps material rather than another correction.
**Review:** @dalwalyk requested changes on one thing: slide 3's system diagram drew the
capture app's link to the service in the same solid "Done" style as the built stages, with the
caveat only in the presenter notes. That connector now uses slide 13's "In progress" style
(amber, dashed) and says "live link not yet confirmed" on the slide itself. The deck was
presented, and P-20 closed at 3 h actual (no estimate was made before the work).



## 2026-10-23 — P-21 final midterm report

**Who:** @TabeenRaoof.
**What changed:** @TabeenRaoof reviewed the whole report and edited it in Google Docs, kept as
`submissions/midterm-report-draft-v2.docx`. A review against the code produced
`submissions/midterm-report.docx`, the version to submit. Five corrections: the board-visibility
note (R-02 needs 6 of 35 corners, not all of them), the M2 Max sentence pointed at §10.3, two
rewordings restored, and the reference-list tabs the Google Docs round trip dropped.
**Result:** the final validates as a Word document, has all 13 figures at their original
resolution, and differs from v2 only in those five places. Mamadou Jallow's name and student ID
are filled in.
**Next:** the generator script no longer reproduces the final; regenerating would lose the hand
edits. Submit `submissions/midterm-report.docx`.

## 2026-10-26 — A-01 claim merged and VLM implementation prepared

**Who:** @mbj1994.
**What changed:** claim #206 merged after syncing main and passing Python/Ruff/TypeScript CI.
A-01 now samples asynchronous Gemini observations into separate atomic evidence, with
strict validation, bounded work, explicit unchecked paths and deployment-key redaction.
**Validation:** fake-client tests cover blocked uploads, sampling/reference selection,
response failures, join timeouts, lifecycle and key preservation. Real API/Lightning
checks and account/tier confirmation remain pending; no measured result is claimed.
**Next:** draft implementation PR, live evidence, second-member run and measured hours
before the D-038 Done commit and final approval.

## 2026-10-26 — A-01 owner-run Gemini manual check passed

**Who:** @mbj1994, from a fresh Windows checkout, Python 3.11.6, project `ProofShape`,
free API tier. The owner ran the API check and pasted the saved report's parsed results;
the assistant reviewed and recorded that evidence rather than executing the API calls.
**What was measured:** s-04's 30 JPEGs matched the manifest content hash. Sampling checked
frames 0, 5, 10, 15, 20, 25 and 29 (7 calls). A real phone photograph of the screen and
the s-05 red rectangular prism each used a reference/control pair (2 calls each).
All 11 replies were checked, with returned model `gemini-3.5-flash-lite`, no failure
reason, and reported token counts: 21,356 prompt + 699 candidate = 22,055 total tokens.
**Result:** all six later golden samples reported the same part and no screen; the
screen control reported `screen_photo: true`; the red prism reported `same_part: false`.
Exact observations, token counts and hints are in `stories/A/A-01.md`. This is one manual
control run, not a general accuracy, latency or cost measurement. Photographs and the
original JSON remain ignored local data; no key or photograph is committed.
**Next:** second-member clean-checkout evidence and measured owner hours, then the D-038
Done/index commit before final approval on #207. This owner's run does not satisfy the
second-member requirement. Normal production smoke testing follows merge; no Lightning
deployment or A-02 veto policy was tested here.

## 2026-10-26 — A-01 actual hours confirmed

**Who:** @mbj1994.
**Record:** the owner confirmed 4 h actual for A-01, including setup and testing, against
the 7 h estimate. The story and PR #207 now record that measured actual; no completion
date or second-member evidence is inferred from the hours confirmation.
**Next:** second-member clean-checkout run, then the D-038 Done/index commit and teammate
approval on the final head. The story remains In review until that evidence is available.

## 2026-10-26 — P-27 review of every Done story: issues #178–#201 and ten follow-up stories

**Who:** @TabeenRaoof (PR #204, approved by @dalwalyk; @mbj1994 reviewed with comments). The
claim was #203.
**What changed:** all 69 Done stories were reviewed against `main` at `82b10f4` on 2026-10-23.
The suites were green there (509 Python and 181 capture tests; lint, format, typecheck and the
story checker clean), so the defects sit in behaviour the tests don't cover. The 24 code bugs
became issues #178–#201, each re-checked at `bb75a63` with file and line links, then bundled
into ten stories in a new Review follow-ups section of `stories/README.md`:
- R-25: provenance's occlusion check has no facing test, so surface less than 5 mm behind a seen
  surface is labelled Observed (#178, the hard rule). Bundled with σ capped by the same gate
  (#185) and `observed_fraction` taken before R-10's downgrade (#179).
- R-26: flat parts under about 10 mm are cut away as board layer, and the height override can't
  bypass the search (#180). Its rerun also records R-21's per-object board check.
- R-27: hole fills wound inward, extra components dropped, the size limit unenforced, Poisson on
  unoriented normals (#183, #184).
- R-28: the portrait VGGT intrinsics rescale and R-02's board metadata (#182, #188).
- R-29: contract-shaped validation errors, and a hard-rule test that covers Inferred (#187, the
  validation half of #186).
- C-19: the viewer is silent when a model has no provenance, and the mock has drifted from the
  service (#192, #193).
- C-20: heading wrap, roll and gate order (#189, #190, #191).
- F-08: downloader verification, uppercase photo ignores, image path filters (#196, #197, #198).
- I-12: synthetic-generator tests that pin noise, seed and the board frame (#199).
- P-28: checker exit codes, the decision-number snippet, a portable deck build (#194, #195,
  #201).

**Result:** nine stories Ready and C-19 Blocked on C-13; none claimed; 31 h of estimates. P-27
closed at 2.5 h actual. No code, no new decision. Waiting on a decision, with no story: #181
(D-039's formula), #200 (Python 3.12 vs the open3d pin, D-047) and #186's internal-failure error
code (D-031, via A-11's request).
**Next:** R-25 first. The review's other findings aren't filed yet: completion records,
documentation drift, `pytest` missing from `main`'s required checks, the PR template's
superseded test wording, and the midterm deck and report. The report findings predate the final
report (#202) and haven't been checked against it.

## 2026-10-26 — A-01 second-member evidence and review close-out prepared

**Who:** @mbj1994; second-member checkout/review by @TabeenRaoof on PR #207.
**Evidence:** the review records a fresh clone/new venv on macOS 26.6.2 arm64, Python
3.11.14, commit `65c81d5`: 593 tests passed, Ruff lint and format passed, consistent story
states, clean worktree. The owner's earlier Windows run separately checked 11 real
Gemini replies and the screen/different-part controls. Actual hours remain the owner's
confirmed 4 h (est 7), not a new inferred measurement.
**Review fixes:** both Lightning mutation calls now preserve useful redacted stdout and
put redacted provider stderr in failures. Regression tests cover both secrets in each
stream and initial/create/update/public-URL failures; all 29 deployment tests pass.
D-055 and the manual now limit the free tier to team-owned, non-confidential test parts;
real supplier photographs require the paid tier. No deployment or billing change was made.
**Close-out:** synced `main` at `14a06a7`, retained both progress-log additions and P-27/I-11
updates, set A-01 and its index row to Done, and filled the completion record with 4 h
actual. This update must receive final teammate approval after CI; the review on
`65c81d5` requested these fixes and is not approval of the close-out head.
**Validation:** after the sync and fixes, 597 Python tests passed on Python 3.11.17;
Ruff lint and format (190 files), whitespace checks and the story-state checker with
`--fix` passed. No additional dependency states needed updating.

## 2026-10-27 — I-11 OBJ loading, extending I-02's loader (PR #210)

**Who:** @dalwalyk. Claimed in #208 (merged separately per D-037).
**What changed:** `inspection.cad.load_mesh` gained an `.obj` branch alongside its `.stl`/`.glb`
ones: `v`/`f` lines only, `vn`/`vt`/`g`/`o`/`mtllib`/`usemtl` and comments parsed past, faces
fan-triangulated from their first vertex, millimetres by the same no-unit-metadata convention as
STL. `_SUPPORTED_MESSAGE` and I-02's wording test were updated in the same commit.
@TabeenRaoof's review caught a real bug: the tag/argument split used `line.partition(" ")`,
which only splits on a single space, so a tab after the tag silently dropped the line and shifted
every later vertex — a quiet wrong answer. Fixed by splitting on any whitespace instead.
**Result:** 5 new tests plus the tab-separated regression test (6 total), full suite 571 passed
(was 545). Both the fan-triangulation and vertex-token-split logic, and the tab-split fix, were
mutation-tested by hand; each failed exactly its own test. `ruff check`/`ruff format --check` and
`check_story_states.py` clean.
**Next:** nothing outstanding for I-11.

## 2026-10-29 — G-06 caliper truth for the golden-set parts and the printed board (PR #215)

**Who:** @TabeenRaoof (PR #215). Claimed in P-24's pull request.
**What changed:** `fixtures/caliper_g-06.json` holds the first caliper truth for the golden
set, ten placements per feature, on a caliper that displays 0.1 mm (stated accuracy ±0.02 mm):
- s-04's three footprint edges and its height;
- s-05's two widths and its height;
- the printed board's three squares, each read across and down, and the whole pattern's width
  and height.

`tests/test_caliper_files.py` checks every `fixtures/caliper_*.json` against the format in
`fixtures/README.md`. The method was committed before any reading, and G-06 records the
deviations from it.
**Result:**
- **The parts.** s-04 is 0.13–0.41 mm over its CAD (+1.4% on its short side), and s-05's widths
  are within 0.03 mm. R-22's 15–19% shortfall on s-05's reconstructed walls therefore comes from
  the reconstruction, not the parts.
- **The board.** The printed sheet is about 0.1% large across (160.16 mm over 8 squares) and
  0.45% large down (120.55 mm over 6). Reconstructions scaled to the nominal 20 mm read that much
  small, and a single similarity scale (R-23) can't represent both directions.
- **Hours.** G-06 closed at 3.5 h actual against 1.5 h estimated.

**Next:** G-04 uses these readings as truth and the measured pitches instead of 20 mm (its second
criterion). G-08 still waits on G-02, which waits on G-01.

## 2026-10-29 — C-13 review close-out: second-member clean-checkout run and updated hours (PR #146)

**Who:** @dalwalyk; @mbj1994 reviewed.
**What changed:** @mbj1994's second review of PR #146 left two Definition-of-Done items open:
the completion record's `<n> h actual` for @dalwalyk's share, and an unrecorded second-member
clean-checkout run. Both are closed now:
- A fresh clone at the PR's head (`595f540`) ran the full automated suite (562 Python, 203
  TypeScript, ruff/`tsc` clean, `check_story_states.py` consistent) plus the GPU path
  (`torch.mps.recommended_max_memory()` measured 13.3 GB on this run).
- Two real-phone sessions against the live two-terminal dev flow: one failed honestly
  (`metric_alignment_failed`, 0 usable board views — no printed reference board under the part),
  one succeeded after reshooting with the board present (`sess_a3aa04c05ffc`: 14 frames, metric
  reconstruction complete, charuco-calibrated, a genuine 638 KB GLB on disk).
- The completion record now reads 7 h actual (est 3): @dalwalyk's own measured figure is 4 h (up
  from the 3 h originally reported on their behalf), covering this close-out work; @TabeenRaoof's
  3 h is unchanged.
**Result:** branch synced with `main` (two real conflicts resolved — `recon/service.py`'s CORS
middleware alongside A-01's VLM-supervisor lifespan, and `docs/manual.md`'s C-13 footnote
alongside A-01's new section — both independent additions, not competing changes).
**Next:** awaiting @mbj1994's re-review and final approval on the synced head.


## 2026-10-26 — A-01 merged: sampled VLM supervision

**Who:** @mbj1994; approved by @TabeenRaoof. PR #207 merged to `main` at `2c8369a`.
**What changed:** asynchronous sampled Gemini observations, strict response validation,
atomic per-frame and aggregate evidence, explicit unchecked failure paths, service/agent
integration, deployment-key propagation/redaction and a reproducible real-API check.
Review fixes preserve redacted Lightning diagnostics and document the free tier's
restriction to team-owned, non-confidential test parts; supplier photographs need paid-tier
data handling. A-02's veto policy and A-11's phone hint delivery remain separate work.
**Final verification:** @TabeenRaoof approved `f29d3de` and reran a fresh-venv checkout on
macOS 26.6.2 arm64 / Python 3.11.14: 597 tests passed, Ruff lint/format clean, consistent
story states and a clean worktree. GitHub pytest, Ruff, TypeScript and container image
build/smoke checks all passed on that same head before merge. The owner-run Windows
real-API check separately recorded 11 valid Gemini replies, correct screen/different-part
controls and actual token usage; exact observations are in the story.
**Record:** A-01 and its index row landed Done together; completion records PR #207 and
the owner's measured 4 h actual against 7 h estimated.
**Next:** normal main-only production smoke testing when Lightning is available. No live
Lightning deployment or production verification is claimed by these results.

## 2026-10-30 — I-12 synthetic-generator tests that pin noise, seed and the board frame (PR #220)

**Who:** @dalwalyk. Claimed in #218 (merged separately per D-037).
**What changed:** closed #199 — P-27's review found I-01's generator tests still passed under
six real mutations. Six new tests in `tests/test_synthetic.py`, each mapped to one: noise
magnitude and direction (decomposed along-normal vs tangential, not just a zero/6σ bound);
seed and yaw, which needed two tests rather than one — the first drove `board_frame_transform`
directly and missed that `generate_synthetic_sample` itself could ignore its own `seed`
argument, caught only by deliberately applying that exact mutation during the mutation-testing
pass; output z bounds against a known fixture height; the sidecar's `sigma_mm` against an
explicit non-default value. Also adds `_validate_base_at_zero`, raising on a CAD whose minimum z
isn't 0, matching this module's existing strict-validation style (confirmed with the team over
the AC's other option, recording it instead).
**Result:** all seven checks (the six from #199 plus the new validation) mutation-tested by hand;
each mutation fails exactly its own test, nothing else. Full suite 639 passed (was 633), ruff and
`ruff format --check` clean, `check_story_states.py` consistent.
**Process note:** PR #220 merged with the story still `In review` and the completion record's PR
number still `#nn` — the Done-state commit should have landed inside the PR before the approval
it merged on (D-038) but wasn't pushed in time. Corrected after the fact in its own small PR
rather than silently.
**Next:** nothing outstanding for I-12.

## 2026-10-29 — R-25 provenance occlusion and final coverage (PR #213)

**Who:** @mbj1994; independent five-object validation by @TabeenRaoof.
**What changed:** provenance now requires signed camera-facing geometry as well as trusted depth
agreement; open meshes choose their global normal sign only from trusted, in-bounds,
depth-consistent visible pairs. Depth-gate rejections are recorded explicitly instead of silently
disappearing from sigma, and the service's `observed_fraction` now comes from final post-R-10
labels weighted by triangle area on the GLB it serves. Legacy pre-R-25 files report missing
depth-gate rejection evidence as `null`, not a false numeric zero.

**Golden measurement:** on the same R-23-aligned cleaned mesh before/after, R-09 Observed counts
fell on all five objects (s-01 1,521→1,443; s-02 2,960→2,744; s-03 8,059→7,488; s-04
5,566→5,159; s-05 3,141→3,007). Final area-weighted coverage remained close to main:
7.92%→7.83%, 11.95%→11.50%, 36.72%→35.64%, 24.92%→25.18%, and 17.73%→18.41%.
Sigma downgrades decreased on every object. The real-data open-mesh orientation fix therefore
held without collapsing coverage.

**Tolerance note:** the existing 5 mm depth gate remains an explicit unmeasured assumption. The
measurement showed that roughly 54–86% of camera-facing, trusted, in-bounds pairs fail that gate
across the five objects; R-25 exposes this instead of changing the tolerance. Calibration remains
future work.

**Validation/close-out:** owner reported 4.5 h actual against 5 h estimated. Tabeen's validation
used the synced R-25 head and the same-mesh before/after method; no teammate time is included
because no separate measured duration was reported. R-25 and its index row are marked Done on
this final close-out head before final approval, per D-038.

## 2026-11-03 — A-10 shape-completion spike: LaS-Comp chosen (PR #227, D-057)

**Who:** @TabeenRaoof. Claimed in #224. Approved by @dalwalyk. @mbj1994 reviewed and agreed with
both questions the PR put to the team. Merged to `main` at `a06dd4e`.
**What changed:** docs only (`stories/A/A-10.md`, D-057, A-04's notes). LaS-Comp (CVPR 2026,
zero-shot, on `TRELLIS-image-large`) completed golden part s-04 on a Colab T4, because Lightning
still has no credits. Measured over five seeds:
- about 5 min and 11.3 GB per sample, plus 48 s to load;
- 94.5–100% of observed points within 1 mm of the completion;
- seeds differ by a median of 1.19 mm in the surface the camera didn't see, against 0.36 mm where
  it did.

It can't run on the M2 Max (CUDA-only). Its repository has no LICENSE file, so D-057 installs it
at build time in its own Python 3.10 environment and never vendors it.
**Decided by the team in review:**
- One candidate run plus paper screening is accepted against the story's 2–3. Hunyuan3D-Omni was
  the only judgment call, and its territorial licence covers outputs.
- Completion runs once, after the session finishes, with K from a measured time budget. The
  proposal's in-loop K of 3–5 can't run on this hardware, and completion is still not cut
  (D-017).
**Record:** A-10 Done in the PR (4.5 h actual, est 4, 0.5 h over the timebox), and A-04 moved to
Ready. One input-preparation flaw is recorded as such: a 6 mm cut removed the part's base, so no
completion reaches below about 6 mm.
**Found along the way:** the served s-04 model still carries a thin board skin, 3–5 mm above the
board, across the whole board, and the fusion mesh has walls the size of the volume. Noted in
A-04 for the reconstruction lane.
**Next:** A-04 (8 h, Ready) builds the stage under D-057's conditions.

## 2026-11-03 — P-28 process tooling: checker exit codes, decision-number sort, portable deck build (PR #229)

**Who:** @dalwalyk. Claimed in #228 (merged separately per D-037).

**What changed:** `check_story_states.py --fix` no longer false-passes: it exits 1 when any
problem remains unfixed, and no longer claims an index edit it didn't make. `AGENTS.md`'s
decision-number snippet sorts `**D-NNN` headers numerically before taking the highest, instead
of trusting `docs/decisions.md`'s file order, which is genuinely out of order in at least one
place. `build_midterm_deck.js`'s theme pass no longer depends on a file under one developer's
home directory; it builds end-to-end for every team member. A new
`tests/test_generator_scripts.py` smoke-tests all three generator scripts, with real coverage in
`python-ci.yml` (Node 24 + `npm ci` added to the `pytest` job), not just a local-only skip.

**Review (@mbj1994, @TabeenRaoof):** two rounds surfaced three real bugs beyond the original
three issues, each reproduced before being fixed: the post-`--fix` exit code double-counted a
no-op fix (index row already at the fix's target value) as a second, separate failure; the
post-`--fix` recheck never re-ran the unparsed-index-row check, so such a row stayed invisible
right after a fix even though a plain run straight after still caught it; and the hardcoded
personal theme path made the build (and the new tests) behave differently depending on whose
machine ran it. All three fixed and mutation-tested — each fix's revert fails exactly the test(s)
written for it, nothing else. The theme path is now an opt-in `PPTX_APPLY_THEME` environment
variable instead of a path baked into the repository.

**Close-out:** owner reported 3 h actual against 3 h estimated, including both review-response
rounds. P-28 and its index row are marked Done on this final close-out head before final
approval, per D-038.

## 2026-11-04 — A-04 shape-completion stage, service side (PRs #235 and #237, D-058)

**Who:** @TabeenRaoof. Claimed in #232.
- The split, #235, was approved by @dalwalyk, with @mbj1994 agreeing in review, and merged at
  `b37bf26`.
- The code, #237, was approved by @dalwalyk and merged at `3dccd1d`. @mbj1994 reviewed with
  comments.

**Split first (D-058).** A-04's criteria predated D-057. LaS-Comp is CUDA-only and needs Python
3.10, while the service runs on the M2 Max (D-049) and the image's torch is 2.8. So:
- A-04 became the service side;
- the new **A-12** takes the real runner, its CUDA setup script, and the Colab run that sets K and
  the budget;
- the image is unchanged, and adding the environment to it is a later follow-up with no story yet.

The original criteria are kept in A-04's notes, marked as superseded.

**What changed (#237):**
- `recon/completion.py` runs after R-10 inside the pipeline and only writes in
  `artifacts/completion/`. It:
  - isolates the part from the board skin: a core above fusion's own cut, its largest cluster, and
    lower walls inside a 60° cone;
  - samples a partial cloud and picks and crops one photo;
  - talks to an out-of-process runner through a strict file contract, `recon/completion_contract.py`,
    which A-12's Python 3.10 runner can import.
- `recon/provenance.py` gains `LABEL_INFERRED` and `INFERRED_COLOR`, and nothing served carries
  them. `labels_to_colors` now raises on an unknown label; before, it returned uninitialised
  colours.
- With no runner configured (every Mac session), the stage records `unavailable` and warns
  nobody. A configured runner that fails adds one fixed warning. Runner output never reaches a
  warning or `session.json`, and secrets are stripped from its environment.

**Result:**
- **Tests.** 86 new tests against a stub runner run as a real subprocess. Six deliberate defects,
  introduced by hand, each failed a test, and @dalwalyk repeated the secret-stripping one.
- **Golden set.** All five objects reconstructed on the M2 Max with the stage inline, at about
  0.2 s each.
- **Against CAD.** Heights match CAD on s-04 and s-05, and so do footprints above about 11.5 mm.
  **The base of each partial carries a 2–6 mm skirt of board skin, recorded rather than tuned
  away.** Re-check it after R-26 and R-27.
- **Hours.** 4 h actual against 8 h estimated.

**Process note:** after #235 merged, GitHub marked #237 as conflicting and `gh pr update-branch`
refused. #237 still carried the split commit from before #235's own syncs, so the two had
criss-cross merge bases; both of git's strategies merged cleanly locally. A merge of `main` with
content identical to the approved head (`git diff` empty) cleared it, at the cost of one
dismissed approval. Lesson: when a PR is built on another PR's branch, merge that branch's later
syncs into it as well, or the two end up with criss-cross merge bases.

**Next:** A-12 (Ready; @dalwalyk flagged its 5 h as light, so re-estimate on claiming). Once A-12
produces real samples, A-05 can be written up and built.

## 2026-11-05 — R-29 contract-shaped createSession errors and an Inferred-aware hard rule (PR #242)

**Who:** @dalwalyk. Claimed in #238 (merged separately per D-037).

**What changed:** `recon/service.py`'s `RequestValidationError` handler only special-cased
`POST .../frames`; every other route, specifically `createSession`, fell through to FastAPI's
default `{"detail": [...]}` 422 instead of the contract's own `ErrorDetail` shape. Fixed by
reusing the existing `order_code_unknown` code, which the contract's own 400 description already
covers for a malformed body — a dedicated `malformed_request` code is #217/D-031's job, out of
scope here. `tests/test_contract.py`'s structural hard-rule test only checked
`provenance == "unobserved"`; broadened to `!= "observed"` now that A-04 (#237) produces
`inferred` regions too, with a planted-in-memory regression rather than a committed bad example.

**Review (@mbj1994):** two small fixes before approval — the path match uses
`endswith("/v1/sessions")`, not an exact match, so it still catches the route behind a
`root_path` prefix; `docs/manual.md`'s `order_code_unknown` row now says a malformed body is a
client bug, not something the supplier can fix by rechecking the order code.

**Close-out:** owner reported 2 h actual against 2 h estimated. R-29 and its index row are
marked Done on this final close-out head before final approval, per D-038.

## 2026-11-04 — I-03 global CAD registration candidates (PR #233)

**Who:** @mbj1994; repeated clean-checkout validation and review by @TabeenRaoof and
@dalwalyk.

**What changed:** added rigid CAD-to-model global registration with the fixed CAD/board frame
rotation, FPFH + RANSAC, board-compatible yaw/xy enumeration, distinct-candidate preservation and
multiple orientation basins for downstream I-05 refinement. Every returned pose remains scale 1.

**Scale diagnostic review fixes:** the first implementation's support/extreme-point estimator
depended on vertex ordering; similarity ICP removed that. Final review then found a second,
occlusion-specific bias: fitting whole CAD -> partial Observed model shrank the CAD into hidden
patches. The final diagnostic therefore uses fully Observed model samples as source and a dense
CAD surface as target, performs rigid ICP before the scaling pass, and reports
`1 / model_to_cad_scale - 1` so D-039's sign convention remains unchanged. Missing provenance,
too few correspondences, or planar-only Observed evidence returns `None`. Regressions cover
multiple noisy s-04 seeds at true size and +3%, an Unobserved board-contact face, vertex-order
invariance, hidden-geometry perturbation and planar-only evidence.

**Close-out:** owner reported 3 h actual against 5 h estimated. I-03 and its index row are Done
and I-04 is Ready on the final review head.

## 2026-11-04 — R-27 mesh cleanup and Poisson fallback fixes (PR #250; review history #236/#248)

**Who:** @mbj1994; independent golden-object rerun and review by @TabeenRaoof in #236, carried forward to replacement PR #250 after the post-#233 branch sync.

**What changed:** fixed inward hole-fill winding, retained legitimate secondary components through
a declared relative-size threshold, enforced the GLB byte limit with re-decimation/failure, and
made provenance normal signing operate per winding group so bowtie-connected pieces and nested
cavity surfaces cannot silently acquire the wrong trusted normal. The Poisson fallback now
orients normals coherently, handles exact planar clouds without Open3D's coplanar Qhull path, and
pins a decisive global normal field toward board-frame up (-z) so real objects cannot randomly
come out inside-out.

**Golden rerun:** @TabeenRaoof reran Poisson on all five R-23-aligned golden objects. Relative to
main, median distance to the same run's marching-cubes mesh improved s-01 5.8->1.9 mm,
s-03 2.3->1.8 mm and s-04 3.4->2.4 mm; s-02 remained 5.1 mm but improved visually. s-01,
s-03 and s-04 became recognisable shapes. s-05 produced no mesh in 0/6 oriented-normal attempts
because Open3D can terminate with exit code 0 after `Failed to close loop`; that pre-existing
silent-failure path is #246. Cleaned Poisson meshes also remain non-manifold enough for provenance
to reject them; that pre-existing end-to-end limitation is #247.

**Close-out:** owner reported 2 h actual against 5 h estimated. R-27 and its index row are marked
Done on the final review head, with the rerun evidence and remaining limitations recorded rather
than silently passed.

## 2026-11-05 — I-04 robust point-to-plane refinement with a Tukey loss (PR #251)

**Who:** @TabeenRaoof.

**What changed:** added `inspection.registration.refine(candidate, model, cad)`. It tightens one
I-03 candidate with Open3D point-to-plane ICP under a Tukey loss (D-008), from fully Observed model
geometry to the sampled CAD surface and its own triangle normals, and recomputes the free-scale
residual from the refined pose with I-03's two-stage similarity ICP. Without provenance, without
a fully Observed face, or without correspondences it raises rather than refine on guessed
geometry or report Open3D's "perfect" `inlier_rmse = 0`.

**Measured on I-01 output (σ 0.3 mm, 20% Unobserved patch):** refinement took I-03's best pose
from 0.57–2.13 mm to 0.04–0.09 mm surface error on s-04/s-05. A 4 mm Observed bump or dent over
10% of the surface left Tukey at 0.03–0.08 mm while the same code with least squares was dragged
to 1.1–1.6 mm. On a test-built plate whose hole sits 3 mm from the CAD's, Tukey stayed at
0.02–0.07 mm against least squares' 0.21–0.74 mm. Moving the Unobserved patch 8 mm left the pose
unchanged, and the refined free-scale residual read about 0 / +0.03 / +0.05 at true
size / +3% / +5%. All synthetic; no real-capture registration has been run yet.

**Close-out:** owner reported 2 h actual against 4 h estimated. I-04 and its index row are Done,
and I-05 is Ready, on the close-out head before approval, per D-038.

## 2026-11-06 — R-26 closed small; the real fix filed as R-30 (D-060, PR #241)

**Who:** @dalwalyk. Claimed in #240.

**What happened:** five rounds. Round 1 restricted the board-layer-top search to a margin band
near the footprint's edge; review found a part could still reach into the margin, and the
smaller sample broke R-17's own raised-layer detection on real data. Round 2 replaced it with a
per-cell median across the whole footprint; review found the kept-share floor it needed
hard-failed s-01/s-02 at a correct cut, and the median itself couldn't tell a part from a raised
layer covering up to about half the board's cells. Round 3 added side-wall connectivity; its own
added test (meant to demonstrate a residual wall-less-part risk) had a sign bug, and once fixed,
reviewer-run golden data showed round 3 itself cut worse than `main` -- s-01 failed outright,
s-02 through s-05 all cut lower, admitting board as "part".

**The actual cause (D-060):** @TabeenRaoof traced the 3-6 mm "raised layer" R-17 found to
per-frame VGGT pose misalignment, not a second physical layer -- confirmed three ways (board
pixel colour, checker-square parity, and directly re-fitting a plane per frame, which showed
individual frames 2.3-4.7 mm off on every golden object). On the merged point cloud this
artifact and a genuine flat part's own top are the same shape, which is why three independent
segmentation-only designs each traded one failure for another. @mbj1994 independently reviewed
and agreed.

**Decision:** stop iterating segmentation heuristics in R-26. `measure_board_surface` reverts to
`main`'s original plain, whole-footprint search (confirmed byte-identical to `main` on all five
golden objects by @TabeenRaoof's rerun); the explicit `height_threshold_mm` override and a
simple kept-points floor are kept, both proven across every round. D-059 is marked superseded by
D-060, not deleted. **R-30** (per-frame board re-anchoring before fusion) is filed as the actual
fix, out of this story's scope -- D-060's own prototype found it removes the ghost layer and
sharpens the part geometry too.

**Close-out:** owner reported 7 h actual against 3 h estimated. R-26 and its index row are
marked Done on this final head, which is also the head the golden rerun confirmed.

## 2026-11-06 — I-05 orientation ambiguity: refine every candidate, flag a near-tie runner-up (D-061, PR #257)

**Who:** @TabeenRaoof.

**What changed:** added `inspection.registration.check_ambiguity(candidates, model, cad)`. It
refines every I-03 candidate with I-04's `refine` on the same samples, merges only poses whose
transforms agree (symmetric alternatives stay separate), ranks them fitness first then RMSE, and
marks the session ambiguous when the runner-up's inlier RMSE is within 20% of the best's. It
returns the best pose, the runner-up, their ratio, every refined pose, any candidate that couldn't
be refined with its reason, and the contract's `registration_orientation_ambiguous` reason code.

**Decision proposed:** D-061 raises D-008's threshold from 10% to 20%. On I-01 output with its 20%
hidden patch, a plate whose one symmetry-breaking hole is missing (D-008's own case) was flagged
9/12 at 10% and 12/12 at 20%, while the disambiguated cases (hole in place, hole shifted 3 mm, and
s-04) were flagged 0/12 at either. s-05 was flagged 12/12. The margins are narrow (1.15 against
1.22), which D-061 records. It needs both other members' agreement in the PR.

**Also closed, from #233's review:** a ±25% sanity bound on the free-scale residual (with the
bottom and half of s-04 hidden, 5 of 24 seeds had read +0.29 to +6.36), the s-05 basin test now
measuring yaw relative to the truth, `ransac:0` failures recorded rather than fatal, and two
mutations that I-03's scale tests missed. Refining every candidate also fixes a wrong I-03 pick:
on #251's shifted-hole seed, the best pose went from 11 mm off to 0.05 mm.

**Close-out:** 2.5 h actual against 3 h estimated, the owner's measured figure (D-033), updated
from the 1 h recorded before review. I-05 and its index row are Done on the close-out head before
approval, per D-038. All synthetic; no real-capture registration has been run yet.

## 2026-11-07 — A-12 LaS-Comp runner, CUDA setup and the T4 measurement (PR #259)

**Who:** @TabeenRaoof.

**What changed:**
- `scripts/lascomp_runner.py` is the real model behind A-04's completion contract. It runs in
  LaS-Comp's own Python 3.10 environment, checks the pins before importing torch, loads the
  pipeline once and samples under the contract's budget rule.
- `scripts/setup_completion_env.sh` builds that environment on a CUDA host at D-057's pins.
- A-04's `budget_s` and `overrun_allowance_s` are now measured values, and nothing is listed as
  provisional any more.

**The measurement** (Colab T4, one session; the method was fixed in the story before any run):
- s-04 took 312.0–316.4 s a sample and s-02 322.1–328.0 s. About 95% of that is the
  sparse-structure stage. Loading took 63.3–70.0 s from process start.
- Every observed point lay within 1 mm of its completion in 99.5–100% of cases.
- Seed-to-seed spread on the unseen surface was 0.77–2.48 mm. Running the same seed twice gave a
  noise floor of 0.18 mm.
- `budget_s` is now 2850 and `overrun_allowance_s` 90, against the provisional 2460 and 360. K
  stays 8.
- Blocking launches off gave no speed-up (314.2 s), so it isn't adopted.
- 50 sparse-structure steps halved the time but collapsed the unseen-surface spread from a median
  of 1.58 mm to 0.40 mm, so it isn't adopted either. Fewer steps don't keep the spread that A-05
  needs.

**Found on the way:**
- Two setup bugs, both fixed before anything was measured: an opencv pin that can't coexist with
  numpy 1.26.4, and LaS-Comp's committed bytecode caches. A first Colab attempt lost all four runs
  to the second bug, 0.2 s after each launch.
- DINOv2's hub code was unpinned during the run. It is now pinned at the commit the run used
  (`7764ea0f`, main since 2026-06-03), and every run checks it.
- D-058's ~49 min wait and the image environment wait for the first story that configures a
  runner for suppliers. The index records them as waiting on a decision.

**Close-out:** owner reported 5.5 h actual against 5 h estimated. A-12 and its index row are Done on
the final review head. The raw results hold golden photos, so they stay outside the repository.

## 2026-11-07 — s-04 from 30 vs 15 photos, a macOS reconstruction hang (#261, R-31), open issues checked

**Who:** @TabeenRaoof. A follow-up to A-12, recorded as P-29 (4 h actual, the owner's figure).

**Measurement: does the photo count change accuracy?** Golden s-04 was reconstructed on the M2 Max
three ways: from all 30 photos, and from two 15-photo subsets (every other photo, starting from the
first and from the second). Each was compared with the s-04 CAD using `recon/cad_size_check.py`, as
a ratio to CAD:

| Photos | Board scale | Height | 60 / 65 / 26 mm edges | Fit residual | Observed |
|---|---|---|---|---|---|
| 30 | 0.999 | 0.990 | 0.989 / 0.886 / 1.047 | 1.52 mm | 0.169 |
| 15 (first set) | 0.999 | 1.001 | 0.926 / 0.942 / 1.023 | 1.50 mm | 0.124 |
| 15 (second set) | 0.999 | 0.997 | 0.978 / 0.963 / 1.003 | 0.68 mm | 0.082 |

- Scale and height are right whatever the count.
- The edge errors change more with *which* 15 photos are used than between 15 and 30.
- More photos buy coverage, roughly twice the observed surface. They don't buy shape accuracy.
- The narrow walls and uneven edges are R-22's second finding (per-pixel depth). They're now
  written up as the R-32 spike.
- **Shape, not just size.** Drawn to scale against s-04's observed shell and measured, A-12's
  completions show three kinds of shape error:
  - **Invented by the model.** A raised patch, 86–180 mm² and 1.6–3.2 mm above the top face,
    appears in 5 of 6 samples. The same seed gives the same patch (172 vs 166 mm²), so it comes
    from the seed, not the photos. The padlock's shackle is the same kind of guess. Both are
    Inferred surface, which never passes or fails a part, and flagging them is A-05's job.
  - **Copied from bad input.** Every sample has a base flange 8–9 mm outside the walls
    (397–870 mm²), because the observed shell itself flares at the base. That goes to R-30
    and #231.
  - **In the observed surface itself.** The long 60 mm wall leans about 3 mm over its height,
    and its lower half is about 5 mm thick. The short wall stands straight. This surface can
    pass or fail a part, so R-32 now measures lean and thickness too.
- Caveats: one part, one capture, nominal CAD rather than calipers. This is a quick test, not an
  accuracy result.

**Found on the way: #261.** Every reconstruction on the Mac hangs forever. Open3D and torch each
ship their own `libomp`, and `recon/provenance.py` has imported Open3D at module level since
`4237642`, R-27's PR #250. `OMP_NUM_THREADS=1` is the verified workaround, and all three runs above
used it. Filed as #261 and written up as R-31 (Ready, 2 h).

**Open issues checked against the stories:**
- P-27's ten follow-up stories cover all 24 of its issues, and 18 of those are closed.
- #183 and #184 were fixed by R-27 and #108 by C-09, but none had been closed. All three are now
  closed, each with a comment linking the code that fixed it.
- #189–#191 stay with C-20 (@mbj1994). #181 and #200 still wait on a team decision.
- #231 is still present: on today's s-04 run, 70% of the served model's faces are walls and 56% of
  its Observed faces are board skin. R-30 covers the skin. The walls have no story, so the
  question went to @dalwalyk on #258.

## 2026-11-08 — C-20 phone-orientation fixes and real-device check (PR #264)

**Who:** @mbj1994.

**What changed:**
- Duplicate-frame heading differences now wrap correctly across 0/360 degrees.
- Orbit heading/elevation use the full device rotation, including roll, and the Python server replay
  uses the same maths as the browser.
- Exposure is checked before blur so black/white frames report the lighting problem first.
- The capture manual now allows portrait, roll and upright landscape guidance.

**Real-device check:** iPhone 13, iOS 26.5.2, Safari 26.5.
Using the local HTTPS capture server and contract stub, accepted frames advanced orbit coverage,
guidance remained stable with roll, upright landscape stayed level rather than falsely marking the
straight-down slot, and the arrow changed sensibly while moving around the object until it reported
**On target**. Normal gate rejections also appeared between accepted frames.

**Close-out:** owner reported 4 h actual against 3 h estimated. C-20 and its index row are Done on
this final review head.

## 2026-11-09 — R-30 per-frame board re-anchoring closed (D-060's fix, PR #270)

**Who:** @dalwalyk. Claimed in #258.

**What changed:** `fit_board_plane_robust` was pulled out of `measure_board_surface` (R-21) so
the identical robust fit runs per frame, not a second, possibly-drifted copy of it.
`reanchor_frames_to_board` (`recon/tsdf_fusion.py`) fits each frame's own board plane from its
own candidate points, rotates its normal onto the global plane's normal, then shifts purely in z
at that frame's own candidate centroid -- the full rotation-plus-translation correction, applied
consistently to both `board_frame_points` and `board_extrinsic`.

**Golden rerun (@TabeenRaoof):** every frame lands within 0.23 mm of the shared plane (was up to
4.4 mm), board sigma tightens 2-4x on all five objects, every object's height cut drops to the
2.0 mm floor as D-060's prototype predicted, and the first-density-gap rule agrees with the
threshold cut once the ghost layer is gone (criterion 4 holds).

**Two real issues review found, both fixed before merge, neither guessed at:**
- `provenance_run` independently rebuilt every frame's pose from `poses.npz` and the one global
  alignment, blind to this story's per-frame correction -- the corrected mesh was being checked
  against the drifted cameras it was corrected away from. Fixed: `fuse_run` now persists its
  corrected extrinsic to `corrected_extrinsic.npz`; `provenance_run`/`service.py`/the CLI prefer
  it when given.
- Re-anchoring left 6 edges shared by 3 faces on s-03 (0 on `main`), tripping the same
  non-manifold refusal #247 already describes for the Poisson path. @TabeenRaoof measured it on
  the real mesh first (17 of 43,043 faces, one part/board seam) rather than leaving the scoping
  call blind, and ruled out Open3D's `remove_non_manifold_edges()` (it deleted 14,751 faces on
  the same mesh). `mesh_cleanup.drop_non_manifold_faces` drops just those 17 faces before the
  component filter; `fill_small_holes` closes the gap normally. s-03 completes again.

**Also addresses #231's board-skin half** (a frame straddling the segmentation cut surviving
into fusion as skin on the part) -- the walls half stays with R-33.

**Close-out:** owner reported 6 h actual against 5 h estimated. `offset_shift_mm`'s diagnostic
still conflates the real per-frame offset with a rotate-about-origin artifact (confirmed not a
correctness issue); left for a later story. s-02's board-band coverage rose rather than fell
because its cut moved to the fixed 2.0 mm floor while its own post-correction sigma (0.58 mm) is
still the highest of the five -- a sigma-relative cut is a candidate for R-33 or later, not this
story.

## 2026-11-09 — G-05 defect ladder designed, checked by registration and fusion before printing (PR #276)

**Who:** @TabeenRaoof. Claimed in #273.

**What changed:**
- `scripts/make_g05_defect_ladder.py` writes ten ASCII STL parts into `fixtures/reference_cad/`.
  - The control is a 50 × 32 × 20 mm L-plate with a 12 mm square through-hole.
  - The nine variants each add one 2 / 4 / 8 mm defect: the hole moved along +x, a 10 × 10 mm
    pocket in the top, or a bump on the same spot.
- `tests/test_make_g05_defect_ladder.py` checks that the committed files:
  - are exactly the generator's output;
  - are closed, outward-wound solids of the designed volume;
  - differ from the plate only by their own defect;
  - register to the control.

**Measured before printing (synthetic, with the board-contact face hidden):**
- None of the ten parts is flagged orientation-ambiguous over seeds 0–7, and the best pose is
  always the true one.
- The narrowest margin is the 8 mm shift's 1.22, against D-061's 1.20.
- Without its corner notch, the same plate with its hole missing is flagged on every seed. That is
  what the notch is for.
- Ideal-depth fusion through R-07's `fuse_tsdf` keeps the 12 mm hole open. On the 4 mm part it
  moves the hole's centre by exactly 4.0 mm.

**Not done here:** printing (from G-01's first lab visit, 2026-11-10), calipering, and the
readings file's new `kind`s. Those land in the printing PR, which also closes the story (D-038).

## 2026-11-09 — P-30 capture-app stories written up (C-14..C-18, C-21, R-34)

**Who:** @TabeenRaoof (PR #283). The claim was #282.

**What changed:** the capture app's five remaining titles, plus two stories nobody had, in a new
"Capture app" section of `stories/README.md`. The two new ones are hosting, which D-048 deferred to
its own story, and the order store the buyer page needs.
- C-14: heatmap rendering in the viewer, built against a canned sample in the mock.
- C-15: the report page, built against the contract's verdict examples, printing to PDF.
- R-34: the order store and the order-code check, a D-031 contract change.
- C-16: the buyer page: CAD, the editable tolerance table, the placement note and the capture link.
- C-17: the board PDF with the order code, a QR code and an orientation arrow, with the board
  unchanged.
- C-18: device testing on one iPhone and one Android phone, keyboard access and error messages.
- C-21: CI builds the app, GitHub Pages deploys it from `main`, and O-005 is answered first.

D-062 records how I-06's deviation reaches the viewer: as numbers in the served GLB, beside the
provenance colours. The manual's §0, §3.4, §4, §8.2 and §8.3 now name the story that builds each
part.

**Result:** C-14, C-18 and C-21 Ready; C-15, R-34, C-16 and C-17 Blocked; none claimed. The checker
is consistent and `--fix` changes nothing. P-30 closed at 1 h actual, the owner's figure. No code.

**Next:** the Nov 13 boundary call carries or cuts each story. That is 26 h of capture stories
against S6's 11 capture hours, plus R-34's 6 h. R-34 is a D-031 request, realistically for the Dec 2
boundary, which puts C-16 and C-17 just before M7's code freeze.

## 2026-11-10 — R-33 criterion 2 recorded: golden-set measurement (PR #285)

**Who:** @dalwalyk (author); reviewed and approved by @mbj1994.

**What changed:** recorded @TabeenRaoof's criterion-2 measurement from #231's comment thread into
`R-33.md`: `scripts/measure_frame_vote_consensus.py` run on all five golden objects. R-33's own
"Why this exists" hypothesis — a single noisy frame voting a near-zero crossing — turns out only
half right. At 90–98% of sampled wall points, no frame contributes any vote at all, while real part
surface gets broad multi-frame agreement (median 11.5–17.5 contributing frames). Also recorded the
likely mechanism, shown synthetically by @TabeenRaoof: `fuse_tsdf` initialises every voxel's TSDF to
`0.0`, exactly `extract_mesh_marching_cubes`'s own `level=0.0`; scikit-image 0.24 doesn't guarantee
its `mask=weight>0` keeps a mask boundary from fabricating a surface, and a synthetic grid with no
real surface still built 541 faces along an observed/unobserved boundary. Two further notes for
whoever designs criterion 3: a naive `+truncation_mm` initialisation only partly fixes it, and a
no-crossing volume would newly crash `extract_mesh_marching_cubes` with an uncaught `ValueError`.
Docs only, no code.

**Result:** merged to `main` at `cbac8a8`. R-33 stays `Claimed` — no fix is claimed here.
`check_story_states.py` clean; ruff, typescript and pytest all green on the merged head.

**Concluded:** criterion 2's real driver is zero-vote wall points at the mask boundary, not an
occasional false near-surface vote from a single frame.

**Next:** PR #287, "stop marching cubes fabricating walls at the mask boundary," is already open
against this finding as the criterion-3 fix.

## 2026-11-11 — R-33 Done: fourth and fifth criteria, real golden rerun (PR #290)

**Who:** @dalwalyk (PR #290); reviewed by @mbj1994 and @TabeenRaoof.

**What changed:** closed R-33's remaining two acceptance criteria with an independent rerun, not
a transcription of prior review figures: fresh `gdown` of all five golden captures, VGGT on `mps`,
R-02 through R-10 run end to end with #287's merged exact-filter fix. Wall share (face count) came
back 0.2–2.6% on all five, down from criterion 1's own 34–79% "after R-30" baseline, with every
wall-classified face Observed-0% except s-02. Reran criterion 2's own frame-vote-consensus tool
against the fixed mesh to explain that exception: s-02's residual wall sample gets a median of 28
contributing frames (broader agreement than its own part sample's 17), so it is real, well-agreed
geometry a simple height/footprint classifier mislabels, not a recurrence of the fusion bug.
Confirmed A-04 isolation and C-08 next-view scoring complete on all five fixed meshes with no code
changes, and the I-03/I-04/I-05 inspection registration lane completes on the two objects with a
reference CAD (s-04, s-05). `docs/manual.md` §8.1 updated — it still quoted the pre-fix 10–40%
observed-fraction range.

**Review found two real gaps**, both fixed before merge: the record mixed area-share and
face-share figures across two different measurements, and conflated R-33's four-bullet-looking
list with its actual five acceptance criteria (this PR covers criteria 4 and 5, not just one).
`@TabeenRaoof` also caught that `Fixes #231` would have been premature — #231 has two halves, and
only the wall half is actually resolved; s-02 still serves 54.4% of its faces as board skin, a
problem R-30 already flagged and punted. Filed as #292; #231 got a plain comment and PR #290 was
intended not to close it.

**It closed anyway.** GitHub's closing-keyword parser doesn't parse negation — one of #290's own
commit messages explained a design choice as "Stop short of `Fixes #231`", and the parser matched
the literal substring regardless of the surrounding sentence, auto-closing #231 the moment that
commit reached `main` in #290's merge. Caught by `@mbj1994` reviewing this very log entry (PR
#294), since the log's own "#231 stays open" no longer matched GitHub's actual state. Reopened
with an explanatory comment rather than rewriting the record to match the accident. **Lesson:**
a commit message discussing why an issue isn't being closed still can't contain that issue's
closing-keyword phrase verbatim, even negated — GitHub's parser only pattern-matches text, once
that commit reaches the default branch.

**Result:** merged to `main` at `2ef99e1`. R-33 `State: Done`, `8 h actual` (est 5, a real measured
figure, not the estimate copied over). `check_story_states.py` clean; ruff, typescript and pytest
all green on the merged head.

**Concluded:** all five of R-33's acceptance criteria are done across #278, #285, #287 and #290.
The wall-fabrication bug #231 named is fixed and independently confirmed twice (TabeenRaoof's
stored runs, this PR's fresh ones). #231 is reopened and stays open for its other half, tracked
by #292.

**Next:** #292 (s-02's board-skin regression under R-30's fixed 2.0 mm cut) is unclaimed. R-30's
own notes suggest a sigma-relative cut as the starting point.

## 2026-11-11 — R-35 Done: sigma-relative board-clearance floor (PR #299)

**Who:** @dalwalyk (PR #299, claimed via #297); reviewed by @mbj1994 and @TabeenRaoof.

**What changed:** `measure_board_surface`'s measured-path height threshold is now
`max(min_clearance_mm, clearance_sigma_k * residual_sigma_mm, board_layer_top_mm)` rather than
`max(min_clearance_mm, board_layer_top_mm)` -- `residual_sigma_mm` was already computed in the
same function and already a `BoardSurface` field, so no new plumbing was needed. The explicit
`height_threshold_mm` override path is untouched by design (R-26/D-060). `k` is a measured value
(D-003): swept 4.0 and 4.5 against all five golden objects' real fused data. 4.5 helped s-02/s-03
more but left s-01 only 0.03 mm of headroom before its own sigma floor would start moving it too;
**k=4.0** keeps s-01 at about 12% real headroom while still dropping s-02's board-skin face share
8.4 points (54.4% -> 46.0%) and s-03's 2.0 points (5.3% -> 3.3%), with s-01/s-04/s-05 byte-identical
at either value. Recorded as D-063.

**Review found two real gaps**, both fixed before merge: the override path could silently leak the
sigma floor (a mutated version returning `max(float(height_threshold_mm), clearance_sigma_k *
residual_sigma_mm)` still passed all 92 existing tests, since the old override test's board was too
quiet for the leak to show) -- closed with a new test on a noisy board with a low explicit
override, verified to fail under that exact mutation. And the raised cut has a real cost, not just
a benefit: `@TabeenRaoof`'s independent rerun on her own stored golden data found it also trims some
real part base (1.8 cm² on s-03, 0.7 cm² on s-02), which the record now states plainly alongside the
improvement. She also caught that `Fixes #292` would have auto-closed an issue this PR doesn't
fully resolve -- switched to "Part of #292", same pattern as #231.

**Result:** merged to `main` at `1d27c57`. R-35 `State: Done`, `3 h actual` (est 3). Two independent
golden reruns agree to within 0.004 mm (2.299/2.262 here, 2.303/2.264 on TabeenRaoof's stored
runs). `check_story_states.py` clean; ruff, typescript and pytest all green on the merged head.
#292 stays open -- the fix helps but doesn't fully close s-02's board-skin problem.

**Concluded:** a single fixed clearance floor can't account for every golden object's own board
noise; making it sigma-relative measurably helps the two noisiest objects without touching the
other three, but s-02's remaining board-skin share (46.0%, against 0.6-4.9% on the other four)
looks like a separate reflectivity/lighting problem, not a sigma-floor one.

**Next:** s-02's residual board-skin share is unclaimed, tracked by #292. R-30's note that it's the
reflective padlock under a different lighting condition from its twin s-01 is the lead to follow.

## 2026-11-11 — A-07 claimed: agent loop (core + fallback) (PR #316)

**Who:** @dalwalyk (PR #316); reviewed and approved by @TabeenRaoof.
**What changed:** claim-only (D-037) — `State: Claimed`, `Owner: @dalwalyk` set on
`stories/A/A-07.md` and its `stories/README.md` row, in one commit. No implementation in this
PR. A-06 and A-08 are both Done, so A-07's structural blockers are clear; it was Ready and
unclaimed with no other open PR claiming it. `check_story_states.py` consistent on the head
merged.
**Review notes for the implementation (not blocking this PR):** A-07 is 16h claimed the day
before M5 — fine to start, but needs an explicit carry at the Nov 13 call (working agreement 4).
Its criteria also name a D-031 request for getting agent messages to the phone; the mock-model
core loop doesn't need it, but if that request should ride a contract round, raise it before the
Dec 2 boundary (R-34's or A-03's round). Under D-064, @dalwalyk's other claims (G-02, I-06) are
waiting rather than active, so this claim is within the cap.
**Result:** merged to `main`. CI (pytest, ruff, typescript) green on the merged head.
**Next:** implement A-07's core tool-calling loop against a mock model, then its fallback to
A-08's deterministic policy.

## 2026-11-11 — G-01 cube readings and slicer settings recorded; story closed (PR #303)

**Who:** @TabeenRaoof (PR #303). The lab facts and protocol came earlier, in #260.

**What changed:**
- `fixtures/caliper_g-01.json` holds 90 caliper readings: 3 cubes × 3 axes × 10, measured 2026-11-11
  with the G-06 caliper.
  - They were copied by script from the lab-day checklist, not retyped.
  - One typing slip was fixed before commit. Cube 1's tenth X reading had gone in as 30.3; the
    owner checked it, and it is 30.0.
- `stories/G/G-01.md` gets the 2026-11-10 visit (the lab's only A1 mini, grey Bambu PLA Basic, one
  spool, about 9:20 am to 12:45 pm), the slicer settings, the per-axis deviation table and the
  completion record.

**Measured, with no tolerance (G-04 judges):**
- The mean − 30 mm over the three cubes: X −0.027, Y −0.073, Z +0.010.
- The range of the three cube means: X 0.11, Y 0.01, Z 0.05.
- Y read short on all three prints, by close to the same amount. Every deviation is under one
  0.1 mm caliper step.

**Slicer settings,** read from the sliced cube file the printer ran
(`g01_calibration_cube_30mm.gcode.3mf`, exported 2026-11-10):
- A1 mini 0.4 nozzle, 0.20mm Standard @BBL A1M, Bambu PLA Basic @BBL A1M, Textured PEI Plate.
- 0.2 mm layers, 2 walls, 5 top and 3 bottom shell layers, 15% grid infill.
- Bambu Studio 02.09.01.70, with an estimate of 27 min 33 s and 10.00 g per cube.
- G-02 and G-05 print on exactly these.

**Result:** this PR sets G-01 to `State: Done`, 7 h actual (est 3). `check_story_states.py` is
clean.

**Next:** G-05's control part, `g05_00`, also printed on the 2026-11-10 visit. Its record goes in
G-05.

## 2026-11-11 — P-33 Android device testing parked until the expo (D-065, O-006)

**Who:** @TabeenRaoof (PR #324). The claim was #310.

**What changed:**
- **D-065 parks the Android check (C-23)** rather than cutting it. It stays written, `Ready` and
  unclaimed, and is revisited before the expo if time allows: decided at the Dec 2 boundary at
  the latest, with any fix landing before M7's code freeze on Dec 4.
- **O-006 records the expo date** as the team's unconfirmed working assumption, most likely Fri
  2026-12-05, the day after the freeze.
- **X-04 (I4) no longer depends on C-23.** It runs on the iPhone, adding Android only if C-23 has
  run. As written, it could never have started, and the backup demo (X-05) waits on it.
- **The manual's §2** now says Android is untested and parked, so suppliers use an iPhone in
  Safari. The sprint plan's S6 line and the capture section point at D-065.

**Result:** the proposal's §12 rule ("Tier 1 must pass on both") is unmet while D-065 stands,
stated as its cost. `check_story_states.py` is consistent. P-33 closed at 0.5 h actual, the
owner's figure. No code.

**Next:** the Nov 13 boundary call confirms the carry. Confirm the expo date and update O-006.
Revisit C-23 at the Dec 2 boundary if someone has an Android phone.

## 2026-11-11 — P-32 Done: the WIP cap counts active stories only (D-064, PR #307); A-05 claimed (#308)

**Who:** @TabeenRaoof. #307 approved by @mbj1994 and @dalwalyk, #308 by @dalwalyk.

**What changed:** working agreement 5 now caps *active* stories at two per person (D-064), in both
`docs/sprint-plan.md` and `docs/sprint-plan.html`, with the old wording kept and marked
superseded.
- A claimed story waiting only on something outside its owner's hands (a review, a boundary merge,
  lab or GPU access, a teammate's input) doesn't count, provided its notes say what it waits on
  and since when.
- When the wait ends it counts again, and an owner then at three takes no new claim until one is
  Done or released.
- Why: the old cap was waived by named exception four times in five days (G-01, G-05, P-30,
  R-32), each time because the other claims were waiting, not being worked.

A-05 (disagreement map) was claimed the same evening as @TabeenRaoof's fifth open claim, said
openly in #308. The other four were each waiting: G-01 on the slicer values (#303), G-05 on lab
printing, A-11 on the Nov 13 boundary (#217), R-32 on @mbj1994's hours (#280). @dalwalyk checked
each. Under D-064 A-05 is the only active one.

**Result:** #307 merged at `b8bac97`, with both approvals on its final head as D-064 requires.
#308 merged at `6bfeb54`. P-32 `State: Done`, 0.1 h actual (est `—`), measured from the session's
timestamps. `check_story_states.py` is consistent and `--fix` changes nothing. No code.

**Next:** plan A-05 before any code. That means its first pass on A-12-style prepared fixtures, the
hand-off to C-08's next-view scorer, and a recorded decision on what spread counts as "high",
which the story says nobody has made yet. Feature freeze (M5) is Fri Nov 13.

## 2026-11-11 — A-05 Done: the disagreement map, and next-view ranking by it (D-066, PR #314)

**Who:** @TabeenRaoof (PR #314, claim #308), approved by @dalwalyk, who also ran the full suite on
their machine (1138 passed).

**What changed:** `recon/disagreement.py` builds the map inline, straight after the completion
stage, and writes `completion/disagreement/`. D-066 has the rule. In short:
- **Spread.** Per sample point, the median over the other samples of the point-to-triangle
  distance to their meshes. That is A-12's measure, per point.
- **Weight.** Points within 2 mm of the partial are seen. An unseen point weighs its spread above
  the session's own seen-surface median, times its area; the board band never counts. That was the
  owner's choice: no fixed threshold.
- **The scorer.** `recon.next_view` takes the map as an optional input, and each candidate gains
  `disagreement_visible_weight` and `disagreement_rank`.
  - Only the served mesh blocks a ray, as C-08's rule requires.
  - `ranked` and `best` keep C-08's meaning; `agent_tools.score_next_view` adds
    `best_by_disagreement`.
- **Guidance only** (D-005, D-006). A test keeps `inspect/` from importing the map. The served GLB
  and every upstream file are byte-identical with it on or off, and there is no contract change.

**Result:** checked on A-12's prepared folders (K = 3, M2 Max, CPU):
- **s-04:** the per-pair U came out at 0.78 / 1.67 / 2.15 mm against A-12's 0.77 / 1.58 / 2.08,
  and O at 0.24–0.25 mm, identical.
- **s-02:** U 0.88 / 1.07 / 2.56 against 0.87 / 1.08 / 2.48, and O identical.
- **Speed:** each map takes about a second.
- **Next views on s-04:** C-08's best is straight down from 400 mm, and the map's is straight down
  from 250 mm, seeing 118 of 316 total weight.
  - 58% of the weight is 3–10 mm above the board, the completed base flare P-29 described.
  - 17% is the raised patch above the observed top.

A-05 closed at 1.5 h actual (est 8), the owner's figure; the session's timestamps alone give 1.2 h.
`check_story_states.py` is consistent and `--fix` changes nothing.

**Record correction, same PR as this entry:** A-03's index row went back to `Ready` /
`_unclaimed_` on `main` with #314. #314's last merge of `main` (`794171b`) resolved a conflict
over that row and the one below it with the branch's older line, after @dalwalyk's claim
(`84dd8a5`) had landed. A-03's row is restored to `Claimed` / `@dalwalyk`. Nothing else in that
merge differed from #314's own changes.

**Concluded:** the per-point spread reproduces A-12's per-pair figures, so the map measures what
A-12 validated. It does not yet tell a guess over seen surface from unseen surface: s-04's top
patch is one.

**Next:**
- **The phone's arrow.** It still follows C-07's fixed orbit, and getting any next-view ranking to
  the phone needs a contract field (D-031). No story owns it.
- **Telling the two cases apart,** and deciding what weight makes a view worth a photo. Both are
  open.
- **Real per-session maps** come with the completion-on-a-supplier-host story.

## 2026-11-12 — A-13 Gemini model pin and live agent check

**Who:** @dalwalyk
**What changed:** added A-13's Gemini adapter, structured action mapping, lazy A-07 read-tool
execution, offline tests and a synthetic-only live-check script. D-068 records the independent
model pin and on-demand tool choice.
**Result:** initial full suite passed 1,205 tests with 4 deprecation warnings. After review, the
per-turn action enum was tightened and `check_agent_model.py` passed twice without fallback, with
different model-authored supplier messages; all responses used the pinned model. The revised full
suite passed 1,206 tests with 4 deprecation warnings; Ruff, formatting and story-state checks pass.
The second-member run on `56fe551` passed 1,201 tests, skipped 5 optional tests, and had no
failures; the skips include four generator-script tests without `scripts/node_modules` and the
macOS OpenMP integration test without optional `torch`.
**Concluded:** only unresolved tools are offered on each step, and A-07 now demonstrates different
supplier-facing answers on identical synthetic state.
**Close-out:** owner-confirmed 5 h actual against 4 h estimated; this matches A-13's completion
record and supersedes the earlier interim 8 h note.
**Next:** final D-038 review and approval on this close-out head; no commits should follow approval.

## 2026-11-12 — A-13 merged (PR #326)

**Who:** @dalwalyk; reviewed and approved by @mbj1994.
**What changed:** PR #326 merged at `eb1582a`, including A-13's Gemini pin, live-check evidence,
the 5 h actual completion record, and the manual clarification that coverage controls
continue-or-finish while the model may consult VLM and phrase guidance.
**Result:** merge requirements were met: final head approved, CI green, and A-13 plus its index row
are Done.
**Concluded:** A-13's live synthetic runs produced different model-authored supplier messages; the
agent loop is not yet wired into supplier sessions pending the D-031 route.
**Next:** the D-031 agent-message route is part of A-07's noted follow-up; no A-13 work remains.

## 2026-11-12 — A-11 close-out: VLM hint checked on an iPhone, synced for the Nov 13 boundary (PR #217)

**Who:** @TabeenRaoof
**What changed:** synced #217 with `main` twice on 2026-11-12. The first sync resolved six
conflicts, adopted #242's helper and gave createSession's malformed body `malformed_request`. The
second resolved one conflict in `capture/src/shell.ts`: after an accepted upload, A-11's VLM tip
and C-22's agent-conversation refresh both run. The contract is unchanged at 1.1.0 by `main`.
**Result:** on the synced head, 1,210 Python tests and 268 vitest tests passed; `tsc`, ruff and
`check_story_states.py` are clean. Manual stub check on an iPhone (Safari, `npm run dev:device`
with `PROOFSHAPE_STUB_VLM_FEEDBACK=1`): no tip on frame 0, then "Tip (from frame 0): Good start:
the part and the reference sheet are both in view." from frame 1, kept through frame 5.
**Concluded:** the hint reaches the supplier as text and doesn't block capture, alongside C-22's
assistant panel.
**Close-out:** 7 h actual against 4 h estimated, the owner's figure (5.5 h measured to
2026-11-04, then the 2026-11-12 close-out).
**Review (2026-11-14):** @dalwalyk's `2ae0319` holds `VlmFeedback.hint` to the contract's one-line
1–240 limit and caches the newest check in `VlmSupervisor`, so an upload no longer rescans `vlm/`.
Tests for both followed (eight cases, each shown to fail with its change removed); 1,218 Python
tests pass.
**Next:** @dalwalyk reruns the clean checkout on the final SHA; both other members approve that
exact commit (D-031), then it merges.

## 2026-11-14 — G-03 specimen calipering: 26 features, 260 readings (PR #333)

**Who:** @TabeenRaoof took the readings. G-03 is claimed for @dalwalyk, who closes it.

**What changed:** `fixtures/caliper_g-03.json` holds every footprint side and the height of the six
G-02 specimens: 26 features, 10 readings each, with the G-06 caliper. `tests/test_caliper_files.py`
checks it. `stories/G/G-03.md` records each feature's measured minus CAD.

**Measured, not judged:**
- Every specimen except the triangle is within ±0.2 mm of CAD on every feature.
- The triangle, `g02_03`, reads 0.54 to 1.01 mm short on its three sides, unlike G-06's s-04,
  which read 0.13 to 0.41 mm long the same way. The measurer stands by the readings, so they're
  kept as measured.

**Time:** 6 h of @TabeenRaoof's time for the readings.

**Next:** @dalwalyk closes G-03 (D-038) with `State: Done` and the completion record. Two of the
measurer's notes name a damaged corner that can't now be located: `g02_05`'s and `g02_06`'s. They
stay as written.


## 2026-11-16 — C-16 review corrections and D-031 timing record (PR #346)

**Who:** @mbj1994; review by @TabeenRaoof.
**What changed:** C-16's buyer page and server-side A-03 parser route were reviewed before closeout.
The review caught a frozen-contract response bug: FastAPI was serializing top-level `spec: null`
or `reason: null` even though the new v1.3 schema omits the inapplicable field. The route now
removes only top-level null fields while preserving the meaningful nested
`features[].tolerance_mm: null`. Contract-validation tests cover parsed, model-error and
missing-key replies.
**Buyer UX:** parser codes and browser network exceptions are translated into actionable text;
parsed features no longer erase rows the buyer already typed; blank parser tolerances are tested
to block order creation; the assumptions reminder tells the buyer to remove stale assumptions;
and capture links work from both `buyer.html` and `/buyer`.
**Manual:** §4 now documents the buyer page, runtime per-tab buyer key, parse → review → fill blanks
→ create flow, and the returned order code/CAD size/capture link.
**D-031:** #335's early-boundary R-34 merge is now explicitly recorded. #346 requests the same
timing exception but still requires both other members to approve its final head before merge.
**Close-out:** owner-confirmed actual time is **2 h** against the 5 h estimate. C-16 and its index
row are Done on the final close-out branch; both other members still approve that exact final head
under D-031 before merge.

## 2026-11-16 — R-36 home pre-check: the demo path runs on the M2 Max (PR #340)

**Who:** @TabeenRaoof
**What changed:** no code. R-36's story records the measurement runs, and its runbook criterion
gains the order step that R-34 and C-16 made necessary.
**Result:** on `main` at `5407b7d`, with the service on the M2 Max and an iPhone in Safari through
`npm run dev:device` on home Wi-Fi:
- golden s-04 through the HTTP smoke flow: 30 frames reconstructed in 47–50 s;
- three real iPhone sessions of s-04: 31–51 s from Finish to model, metric on the board;
- the clean 23-frame run against nominal CAD: height 0.947, edges 0.95–1.04, fit residual 2.32 mm,
  comparable to golden;
- the same main wide lens in every frame;
- the live Gemini check: it flagged a screen photo at frame 5, and the tip reached the phone;
- stopping the service mid-session twice (91 s, 138 s): the session continued and finished both
  times.

Seven gaps are listed in R-36's notes for their own issues, among them the raw outage message,
Safari backgrounding losing the session, a screen frame getting into the model, and
`cad_size_check`'s blob selection.
**Next:** the rehearsal in the defense room, and the runbook in `recon/README.md`.

## 2026-11-15 — G-05 Done: the control and the 4 mm shift printed and calipered; printed shift 4.00 mm (PR #347)

**Who:** @TabeenRaoof. Claimed in #273; cut to two parts by D-069 (#331); readings in #332.

**What changed:** `stories/G/G-05.md` records the print and the result.
- The print record was read from the sliced files: the lab's only A1 mini, grey, one spool, G-01's
  settings, Bambu Studio 02.09.01.70, and each file's SHA-256.
- Both parts printed unrotated: `g05_00`'s placement comes from its project, `g05_02`'s from its
  G-code.

**Measured, not judged** (#332's readings, 2026-11-13):
- The hole centres are 11.91 mm (control, CAD 12) and 15.91 mm (shift, CAD 16).
- That puts **the printed shift at 4.00 mm** against 4.00 in CAD.
- An independent repeat on 2026-11-15 gave 4.005 mm, with each centre within 0.025 mm.

**Result:** G-05 is Done at 6 h actual (est 4). `check_story_states.py --fix` makes G-09 Ready.

**Next:** G-09 photographs the two parts under G-08's conditions, and X-03 uses `g05-02` once I-07
exists.

## 2026-11-16 — P-34: the 16 open issues reconciled with stories (PR #369)

**Who:** @TabeenRaoof. Claimed in #368.
**What changed:** no code. Of the 16 open issues, only #157 (I-07) had an open story. Each one now
has a story, a home in an existing story, or a recorded reason to wait (`stories/P/P-34.md`).
- **New stories:**
  - C-24, the outage message and a session that survives a reload (#351, #352);
  - C-25, the blur gate checked against a real blurred frame (#355);
  - A-14, the VLM hints for frame 0 and orbit motion, plus the sampling fork (#353 and #354's
    sampling half);
  - R-39, `cad_size_check`'s blob selection (#356), Blocked on R-37;
  - R-40, mesh cleanup that terminates and stays manifold (#263, #300), which also re-checks #247.
- **A-02** gains #354's veto and frame-exclusion criterion: 3 h becomes 4 h, and it now depends on
  A-14.
- **No story:**
  - #181 and #200 still wait on team decisions;
  - #107 waits on D-072's public path;
  - #246 and #292 are known limitations;
  - #231 is fully owned and closes by hand, pointing to #292.

**Capacity:** +18 h, so 65.5 h of open estimates become 83.5 h. S6 (the last sprint for code)
has 52 h in the sprint table, or 46 h in its own heading. The suggested order for the Dec 2 call
is R-40, C-24, A-14, then C-25.
**Next:** after merge, comment on each mapped issue and close #231 by hand.

## 2026-11-15 — G-08 Done: the six specimens photographed and hash-locked (PR #339)

**Who:** @TabeenRaoof (claim #336, work #339), approved by @dalwalyk, who also ran the
second-member checks (1222 passed).

**What changed:**
- **The photos.** 25–30 landscape stills of each G-02 specimen, on the same G-06-calipered board
  sheet and table as the golden set, under lighting condition A. iPhone 16 main camera,
  5712 × 4284. They're on the golden set's Drive and never committed.
- **`fixtures/specimen_capture_manifest.json`** holds frames (29, 30, 25, 27, 29, 29), aggregate
  bytes and a `content_sha256` per sample, plus each sample's G-02 STL.
- **The lock.** `specimen_capture_manifest.sha256` locks the manifest, and `.gitignore` now tracks
  top-level `fixtures/*.sha256` files.
- **Tests:** both manifests' locks, the specimen manifest's contents, and the ignore rule.

**Result:**
- **Board pose:** R-02 posed the board in every frame, at 2.0–2.4 px median RMS against golden
  s-04's 2.48 px.
- **One frame dropped:** an ultra-wide-lens frame in `g02_03` was deleted before hashing.
- **Byte-for-byte agreement:** the owner's original photos hash to all six manifest values.
- **The downloader end to end:**
  - `g02_01` to `g02_03` verified on the owner's Mac, and `g02_01` again on @dalwalyk's.
  - Both runs then hit gdown being refused by Drive partway through. The script correctly never
    swapped in a partial sample.
- **Hours:** 4 h actual (est 4), the owner's figure.

**Concluded:** G-08 gave G-04 its last input: G-03's calipers, G-06's board, G-08's photos and
R-23's scale. This entry was first written with a `check_story_states.py --fix` flip of G-04 to
Ready. `main` reached that state without this PR. G-04 was then claimed and closed (@dalwalyk,
#348, D-073) before this PR merged, so the entry is now the record only. It was recorded late, on 2026-11-17, in #342.

**Next:** a small downloader-resilience follow-up would fix gdown being refused partway for both
sets: retry and back off, or use Drive's plain download URL. Until then, fetch the specimen folders
as browser zips and unzip them into `fixtures/data/specimen_capture/`. The manifest hashes still
verify them.

## 2026-11-17 — C-24 claimed; WIP accounting reviewed (PR #373)

**Who:** @dalwalyk; PR #373 by @TabeenRaoof.
**What changed:** approved the claim-only update for C-24 and the dated D-064 waiting notes for
R-36 (defense-room access) and G-11 (lab slot/materials). C-24's dependencies, C-13 and C-18, are
Done; the story and backlog claim match.
**Result:** CI passed (ruff, TypeScript, pytest). No implementation code is included.
**Concluded:** the active claims are G-09 and C-24; R-36 and G-11 are explicitly waiting on
external access/resources under D-064.
**Next:** begin C-24 implementation; the claim is merged separately from its code PR.

## 2026-11-17 — I-09 follows merged D-078 and refuses malformed tolerances (PR #372)

**Who:** @dalwalyk; reviewed by @mbj1994.
**What changed:** synced R-37/D-078 from `main`; `hole`/`edge` now use the measured 5.278 mm
in-plane floor, while `face`/`overall` retain D-073's measured height floor. Invalid tolerances are
refused, with pure and endpoint regression tests.
**Result:** 1,337 tests passed, 4 skipped, 6 warnings; Ruff, format, and story-state checks passed.
I-09 remains Done with 5 h actual and now depends on R-37.
**Concluded:** both measured board floors are used only for their corresponding feature kinds;
malformed opaque order specs are refused safely.
**Next:** @mbj1994 to re-review PR #372's current head.

## 2026-11-17 — R-39 claimed; WIP accounting reviewed (PR #376)

**Who:** @dalwalyk; PR #376 by @mbj1994.
**What changed:** approved the claim-only update for R-39. R-37 is Done, satisfying the
dependency. C-24, C-13 and C-18 states are consistent. The WIP notes show C-21/R-39 active and
C-17 waiting on its physical print/caliper check.
**Result:** CI passed (ruff, TypeScript, pytest). No implementation code is included.
**Concluded:** the claim and D-064 WIP accounting are consistent on the reviewed head.
**Next:** begin R-39 implementation after the claim merges.

## 2026-11-18 — G-11 parts photographed and calipered; the thin wall prints at 1.10 mm (PR #388)

**Who:** @TabeenRaoof.

**What changed:**
- `fixtures/robustness_capture_manifest.json` and its `.sha256` lock: the glossy, dark and
  thin-walled pentagons, 30, 30 and 29 frames, on their own Drive folder.
- `fixtures/caliper_g-11.json`: 70 readings, the height and one edge of each part and the tray's
  wall.
- `stories/G/G-11.md` records the print, the photos and the measurements. The story stays
  Claimed.

**Measurement runs:**
- **Photos:** R-02 posed the board in every frame (median reprojection RMS 2.00–2.22 px), and
  no frame was softer than the golden set's softest. Every Drive file matched its local original
  by name and size.
- **Reshoot:** the glossy part and the tray were reshot after a pen label turned up on a side
  face the camera saw.
- **Calipers:** the glossy and dark parts' heights are within 0.03 mm of the grey `g02_04`
  control's. (Corrected on #392: this first said "within 0.07 mm". The glossy part's edge,
  25.87 mm, is 0.01 mm below the control's 25.88–26.02 range.) The tray's 1.2 mm wall reads
  1.10 mm in all ten placements.

**Next:** the `.3mf` files, the screen-photo and wrong-part stills, and each part through
reconstruction.

## 2026-11-18 — C-24 Done: a plain outage message, and a capture session that survives a reload (PR #375)

**Who:** @TabeenRaoof.
**What changed:** two capture-side fixes from R-36's home pre-check, with no contract change.
- **#351:** a 5xx with a non-JSON body (Vite's empty 500 for a stopped service, or a proxy's HTML
  502) now reads "The service isn't reachable right now — wait a moment and try again." A failed
  upload adds "Frames already accepted are kept."
- **#352:** the session id, the accepted count and the gyro readings are kept in `sessionStorage`.
  After a reload, the page offers Continue session, or Show result once Finish has succeeded.

`docs/manual.md` §9 covers both.
**Command / how to reproduce:** `cd capture && npm test`. For the device check, R-36's runbook,
then switch apps mid-session and stop uvicorn mid-session.
**Result:**
- 324 capture tests pass, 41 of them new or changed. `tsc`, ESLint, Prettier and the build are
  clean.
- Three mutation checks each failed the new tests.
- On the iPhone (`sess_71afa24c2640`, 18 frames), the session continued across an app switch
  (frame 7 to 8) and a service restart (frame 9 to 10) with no gap in frame numbers. It finished
  complete, metric, with observed fraction 0.910.
- 6 h actual against 5.
**Concluded:** neither interruption ends a live demo any more. The rule is to stay in one Safari
tab.
**Next:** R-36's runbook (#371) drops its "don't switch apps" warning and the old 500 text once
this merges. An abandoned `capturing` session still never expires on the server (#352's second
point), with no story.

## 2026-11-18 — Sheet and card reference tiers cut; the board is the only reference (D-083)

**Who:** @dalwalyk, prompted by a question about which Ready story has no physical requirement.
Reviewed by @mbj1994 and @TabeenRaoof (PR #394), who both requested changes on the first pass.

**What changed:** `stories/G/G-10.md` and its index row set to a new state, `Cut` (added to
`stories/README.md`'s state table, with a note on what a dependent of a Cut story should do).
`docs/decisions.md` gets D-083. `scripts/check_story_states.py` gained the `KNOWN_STATES` check
the review found was missing (see below) plus `Cut` in `UNOWNED_STATES`, with new tests. Stale
forward pointers to "pending G-10" fixed in `docs/glossary.md`, `docs/sprint-plan.md`,
`stories/I/I-09.md` and `stories/R/R-39.md`.

**Why this came up:** G-10 looked like a normal Ready story (just "take real photos of a sheet
and a card"), but checking what it actually needs surfaced a gap nobody had named: detecting a
plain sheet's or a credit card's pose and scale isn't built anywhere. Both are markerless by
design (unlike the board's printed ChArUco pattern), so R-02/R-04's scale-fixing path can't see
either one, and the live service hardcodes `reference_tier_used: "charuco_board"`
(`recon/service.py:603`) — no buyer-facing path can reach a sheet or card tier today, regardless
of G-10's own measurement work.

**This is bigger than one story, per @TabeenRaoof's review.** Proposal §6.1 commits to all
three reference tiers under "Core pipeline (Tier 1)," not just G-10's measurement of them; the
risk table's own mitigation for "board detection flaky in the field" is "sheet and card
fallbacks." None of that exists. **The board is now the only reference tier this project
ships with** — a session with an undetectable board simply has no dimensional claims, not a
fallback onto a sheet or card with wider error bars. That is a real capability gap against the
proposal, and it sits outside the sprint plan's own §10 cut order, so it needs to be declared at
the defense, not discovered there. D-083 states this plainly.

**What was checked before cutting it:**
- No detection code for a generic known-rectangle reference exists anywhere in `recon/`.
- The sprint plan scheduled that detection capability as its own S5 block (12 days, ending
  2026-11-14), separate from G-10's measurement step. It was never built, and no story was ever
  written for it.
- The proposal's own M5 milestone (Fri Nov 13, already past) names "sheet and card tiers" under
  its stated rule: "anything not working is cut, not deferred." `stories/README.md`'s working
  agreement 4 says the same for anything still open past that boundary.
- No `Blocked` story names G-10 as a dependency — cutting it opens nothing and blocks nothing.

**A real gap in the checker, found independently by both reviewers:** `check_story_states.py`
had no actual check for whether a state name was valid at all — a comment claimed one existed
("an unknown state is reported by the state checks, not here") but it didn't. @TabeenRaoof
proved it by setting both the file and index to `**State:** Cutt` with `**Owner:** @nobody`;
the script printed "All story states consistent" and exited 0. Fixed with a `KNOWN_STATES` set
and a real check in `collect_problems`, plus regression tests for Cut + `_unclaimed_` passing,
Cut + an owner failing, and an unrecognised state failing even when file and index agree (so
the existing mismatch check never catches it).

**Concluded:** cut, not carried, per D-083. Full rationale and the conditions for revisiting it
in `docs/decisions.md`.

**Next:** none expected. If multi-tier reference support is ever wanted again, it needs a new
detection story first, scoped separately from G-10's measurement work.

## 2026-11-18/19 — A-09 Done: report narrative, served as a deterministic template, not an LLM (PR #387, PR #391)

**Who:** @dalwalyk.
**What changed:** two pull requests, six review rounds across both.
- **PR #387** built `recon/report_narrative.py`: a narrative generator over `VerdictResult`'s
  own fields only. Four review rounds (@TabeenRaoof, @mbj1994) each found a real way a model's
  free-text explanation could still approve/condemn a part contrary to the deterministic
  verdict — a per-verdict word ban, then a direction-phrase gap, then plain outcome words
  ("looks perfect", "is unacceptable") that no vocabulary list converges against. **D-082**:
  `generate_narrative`, the actual v1 entry point, serves the deterministic `template_narrative`
  only — no model call, no key, no network request, by construction. The LLM path
  (`generate_llm_narrative`) stays in the module as tested groundwork for a follow-up story that
  would constrain the model to *selecting* evidence rather than writing prose.
- **PR #391** wired that template narrative into the contract (`VerdictResult.narrative`,
  v1.8.0, D-031 — both other members' approval), `recon/service.py` (all three
  `VerdictResult`-serving sites, including the order-level verdict), and `capture/src/report.ts`'s
  reserved slot. A sixth review round found the sanitizer that protects buyer-controlled region
  names/reason codes didn't fire inside snake_case (`part_passed_inspection`), since `_` is a
  word character — fixed by normalizing a region name's underscores before the check, and, for
  a reason code, isolating the buyer-controlled portion from I-07/I-09/I-10's own fixed
  prefixes/suffixes first, so a legitimate code like `observed_deviation_out_of_spec` is never
  wrongly swallowed.
**Command / how to reproduce:** `PYTHONPATH=inspect .venv/bin/python -m pytest tests/test_report_narrative.py tests/test_verdict_endpoint.py tests/test_order_store.py -q`; `cd capture && npm test && npm run typecheck`.
**Result:**
- 99 tests in `tests/test_report_narrative.py` alone; full suite 1529 Python / 324 TypeScript,
  all green. `ruff`, `ruff format`, `tsc --noEmit` and `check_story_states.py` clean on both PRs.
- 3.0 h actual against a 5 h estimate (reconstructed from commit/review timestamps, not measured
  directly — see the story file's completion record for the breakdown).
**Concluded:** the report's narrative section is real and shipping, but it is templated text,
not generative AI, in v1 — five rounds of trying to make free LLM prose safe against AGENTS.md's
hard rule concluded it can't be, not with a lexical filter. Proposal §7.5 already named the
templated half as the floor ("an LLM narrative is a Tier 3 add-on"), so this isn't a retreat from
what was promised.
**Next:** two questions raised in the story file, not resolved by either PR, for the team at the
next sync: whether A-09's hours still count toward the generative-AI share given v1 runs no
model in the served path (alongside O-001's similar open question about the reconstruction
backbone), and the Tier-1-vs-Tier-3/cut-list contradiction the story has flagged since it was
claimed. A follow-up story for the constrained/structured-output LLM path (D-082's option B) has
no story yet.

## 2026-11-18 — G-09 the G-05 control and 4 mm hole shift photographed (built, PR #397)

**Who:** @TabeenRaoof
**What changed:** `g05_00` and `g05_02` joined `fixtures/specimen_capture_manifest.json`, at
28 stills each under G-08's setup and on Drive under `g-08`. The manifest's `.sha256` lock was
regenerated.
**Command / how to reproduce:** `GOLDEN_CAPTURE_MANIFEST=fixtures/specimen_capture_manifest.json
bash fixtures/download_golden_capture.sh fixtures/data/specimen_capture`
**Result:**
- Every frame is from the main camera, and R-02 posed all 56 (median RMS 2.66 and 2.84 px).
- The softest frame scored 210, against the golden set's 40.
- The real downloader fetched both parts and verified both hashes.
- 2 h actual against 1.5.
**Concluded:** M4's planted-defect pair is ready for reconstruction.
**Next:** X-03 (I3) stays Blocked. At @dalwalyk's review, its two unstoried prerequisites became
stories and dependencies: R-41 (#181's reversed scale ratio, which still needs the team's D-039
decision) and R-42 (the service calling `check_scale_agreement`).

## 2026-11-19 — R-41 the CAD scale ratio is 1/(1+r), not 1+r (built, PR #401)

**Who:** @TabeenRaoof
**What changed:** `check_scale_agreement` converts the CAD registration residual r to
`1 / (1 + r)`, so all three scale sources estimate true printed pitch ÷ nominal (#181). D-039 is
amended under its original text.
**Command / how to reproduce:** `PYTHONPATH=inspect python -m pytest tests/test_scale_agreement.py`
**Result:**
- #181's false flag (98.8% print) went from 2.43% apart, flagged, to 0.01%.
- Its missed contradiction (caliper 20.3, r = +0.015) went from 0.0% to 3.02%, flagged.
- 5 new or rewritten tests fail under the old formula.
- The full suite passed: 1,533.
- 1 h actual against 2.
**Concluded:** the scale check can now be trusted with a CAD residual. Nothing calls it yet.
**Next:** R-42 (Ready) wires it into the service after registration. X-03 still waits on R-42.

## 2026-11-18 — Print files on Drive: G-01 and G-05 kept; G-02's and G-11's sliced files are gone (G-11)

**Who:** @TabeenRaoof.
**What changed:**
- A `print-files/` folder on the golden set's Drive, with one subfolder per story, kept apart
  from the photo folders. The photo downloader fetches whole folders, so a `.3mf` beside the
  photos would land in every download.
- G-01's two cube files and G-05's two sliced files are in it.
- G-01's story now records its two SHA-256 values, which it never had.
- G-11 records that its three jobs' sliced files weren't kept, so its printer, process and
  filament presets can't be read from a file. G-02 records the same for its six specimens.
**Command / how to reproduce:** each Drive file was downloaded and checked with
`shasum -a 256` against the owner's local copy.
**Result:**
- All four G-01 and G-05 files match their local copies byte for byte.
- G-05's two match the hashes it recorded on 2026-11-13.
- The two files in `print-files/g-11` are model-only `.3mf` files with exactly the committed STLs'
  vertices, so they're copies of the CAD, not a print record.
**Concluded:** only G-01 and G-05 can show their slicer settings from a file. For G-11's finish
parts, the evidence is the caliper comparison with the grey control: heights within 0.03 mm,
from one print per finish. Nothing shows which preset the silk part used.
**Next:** G-11 still needs the screen-photo and wrong-part stills, the VLM's reading of the
parts, and the A-01/A-02 cross-references.

## 2026-11-18 — G-11's parts through reconstruction: glossy fine, dark noisier, thin walls lost

**Who:** @TabeenRaoof.
**What changed:** nothing in code. G-11 records criterion 3's runs: the glossy, dark and
thin-walled parts and the grey `g02_04` control, each through the service in-process on `main`
(`d205149`), on the M2 Max.
**Command / how to reproduce:** a throwaway driver created an order with the CAD, uploaded each
Drive photo set, finished and polled; then `python -m recon.cad_size_check <artifacts>/reconstruction
<artifacts>/board_pose --cad fixtures/reference_cad/g02_04_pentagon_r22x25mm.stl`. Outputs are in
`proofshape-data/g11-runs/` (outside git).
**Result:**
- All four completed, metric on the board, with no warnings, in 37–49 s of reconstruction.
- The control reproduces G-04's numbers (board scale 0.9976, height +0.85 mm against +0.86).
- Height against calipers: glossy −0.54 mm, dark −1.65 mm.
- The thin tray's 1.1 mm walls come back as single slabs. The served model loses about 5 mm of
  their top, since fusion's voxel is 2.0 mm. Its registration fails ("No candidate could be
  refined").
- Every solid pentagon is flagged orientation-ambiguous, as a regular pentagon should be.
**Concluded:** gloss didn't hurt. The dark finish makes the walls noisier and reads the height
short. Walls thinner than a voxel are outside what the pipeline can measure, and this one also
breaks registration. The pentagon's symmetry means none of these parts can Pass through I-07.
**Next:** the VLM run (needs a Gemini key), the stills, the A-01/A-02 cross-references.

## 2026-11-18 — G-11's stills hash-locked; the VLM catches both controls, not the thin tray

**Who:** @TabeenRaoof.
**What changed:** `fixtures/robustness_capture_manifest.json` gains a `stills` list, made of the
screen photo (Drive `vlm_checks/`) and the wrong part (golden s-05 `IMG_4161.jpeg`, the same bytes
A-01 used). Each is locked by sha256, and the manifest's `.sha256` is refreshed. A test in
`tests/test_download_golden_capture.py` checks the entries. `fixtures/README.md` describes them.
**Command / how to reproduce:** `scripts/check_vlm.py <capture> --screen-photo screen_photo.jpeg
--wrong-part IMG_4161.jpeg --api-tier free --billing-account "ProofShape (free tier)"`, on
`main` `788c256`. It ran once each for s-04 and the three G-11 captures, 44 requests in all.
The evidence files are in `proofshape-data/g11-runs/vlm/` (outside git).
**Result:**
- All 44 requests came back `checked`.
- s-04 gives the same booleans A-01 recorded, on all 11 results.
- On every G-11 part, the screen photo is flagged and the wrong part reads `same_part` false.
- No glossy, dark or thin frame is flagged.
**Concluded:** both controls work against every finish, and the glossy and dark parts aren't
falsely flagged. The VLM has no field that could catch the thin tray, whose failure shows up only
at registration. G-11's four criteria now have written results.
**Next:** reviews on #392.

## 2026-11-19 — G-11 Done: the lost slicer files accepted as a gap (D-085) (PR #392)

**Who:** @TabeenRaoof.
**What changed:** D-085 records G-11's lost sliced `.3mf` files as an accepted, permanent gap in
criterion 1's print record. That answers @mbj1994's review on #392. G-11 is set to Done in the
story and the index, with its completion record: 7.5 h actual against an estimate of 4.
**Command / how to reproduce:** `python scripts/check_story_states.py --fix` is clean, so
there's no cascade, because nothing depends on G-11.
**Result:** all four criteria have written results. A reprint was not chosen, because its
record would describe a new part, not the one photographed and run. The calipers put the
glossy and dark parts within 0.03 mm of the grey control's height.
**Concluded:** G-11 closes on this PR. This frees one of @TabeenRaoof's two WIP slots (D-064).
**Next:** @mbj1994's re-review of #392's final commit, then the author merges.

## 2026-11-19 — I-13 real-capture ambiguity measurements (PR #414)

**Who:** @dalwalyk
**Setup:** Reconstructed the hash-verified G-05 frames used in #407 and golden s-04 and s-05
through the local service on Apple Silicon with MPS and Gemini disabled. Both G-05 parts were
registered against the control CAD.
**Result:** Coverage ratios of 1.217135, 1.046073, 1.049089 and 0.997502 respectively. At the
proposed cutoff of 1.0225, only s-05 flagged. All 151 registration tests passed with the restored
RMSE diagnostic assertions.

## 2026-11-19 — I-13 shifted-hole capture correction (PR #414)

**Result:** @TabeenRaoof found that the g05_02 photos show the part upside down. Both replays
clear ambiguity around a wrong pose, so that capture cannot validate criterion 3.
The valid control and golden results still match the expected outcomes. The shifted-hole
check needs a right-side-up recapture.

## 2026-11-20 — G-09's `g05_02` re-photographed right side up; it registers correctly but reads like the control

**Who:** @TabeenRaoof.
**What changed:** the 2026-11-18 `g05_02` set had the plate top face down: a mirror image of the
CAD, which no upright registration pose can match (#407). It was re-shot under G-09's setup,
and `fixtures/specimen_capture_manifest.json`'s `g05_02` entry now points at the new Drive folder
and hash. Its `.sha256` is regenerated. G-09 records the correction, and its hours go from 2 h to
2.5 h.
**Command / how to reproduce:**
- `python -m recon.board_pose <folder>` for the frame checks;
- the downloader on a one-entry manifest;
- the in-process service on `main` `06fcfd2`, then `global_register` + `check_ambiguity`, and
  I-14's `compute_deviation` + `compute_verdict` at #416's `a820cdb`, with #407's specs.
  Outputs are in `proofshape-data/g05_02-recapture/` (outside git).
**Result:**
- **Frames:** 28/28 posed, RMS 1.95 / 2.62 px, softest 303, main camera only. The downloader
  verified the hash.
- **Registration:** the best pose is upright at yaw −0.3° (the control's is −0.9°). I-13's coverage
  ratio is 1.2734, so it isn't ambiguous.
- **Top face:** I-14 leaves it unchanged (p95 1.17 mm under `main` and #416).
- **Verdicts (I-14, ambiguity set aside):** Rescan at critical 3.7 (1.92 mm) and Fail at
  non-critical 0.5 (5.01 mm). These are the same as the control's: Rescan 2.48 mm and Fail 5.58 mm.
- **Where the shift should show:** the strip where the part has material and the CAD a hole
  reads +1.93 mm, against the control's +1.10. The strip where the part has a hole reads −0.66,
  against −0.50. That's 12–21 vertices each.
**Concluded:** the capture is fixed, and I-13 and I-14 now check cleanly on it. On this pair of
captures, with #407's two specs (a 3.7 mm critical and a 0.5 mm non-critical hole), the 4 mm hole
shift got the same verdicts as its control. That fits #407's cause-1 arithmetic: the shift moves
a wall by at most 4 mm, and the verdict compares in-plane deviations against D-078's 5.278 mm
floor. It's one measured pair at two specs, not a resolution limit for every 4 mm in-plane
defect. On this evidence, X-03's first criterion ("the planted 4 mm hole shift produces Fail")
isn't met with this part at these specs.
**Next:** raise X-03's planted-defect choice with the team on #407. Post the `g05_02` rerun on
#414 and #416.

## 2026-11-19 — P-35 Done: X-03's prerequisites from the dry run, and the Nov 27 review (PR #408, PR #409, PR #410)

**Who:** @TabeenRaoof.
**What changed:**
- **The dry run:** X-03's planted-shift scenario ran on `main` (`aeadbc4`), using G-09's photographs and the control's CAD as the order (#407). The G-05 control and the 4 mm hole shift both came back Rescan, on orientation ambiguity alone. With ambiguity set aside, both Fail, the control at 12.85 mm, from the base flare outside the CAD's outline.
  The shift's photographs were later found to be upside down (#407), so its numbers here are a wrong pose. The re-shot `g05_02` reads like its control: see the 2026-11-20 G-09 entry above.
- **New stories, all Ready:**
  - **I-13 (3 h):** I-05 ranks poses by fitness but decides ambiguity on inlier RMSE alone (D-061).
  - **I-14 (4 h):** I-06's declared 10 mm footprint margin lets the base flare be measured as part.
  - **P-36 (2.5 h):** the Nov 27 progress review, R6.
- **X-03** now depends on I-13 and I-14, and its notes record #407's result.
- **How it merged:** the claim is #408. #409 merged into the claim branch by mistake, seconds after #408 and before GitHub retargeted it, so #410 re-landed the same reviewed head (`e4b060b`) on `main`.

**Command / how to reproduce:** `python3 scripts/check_story_states.py` is clean on `main` (`25ceb54`). The dry run's commands and numbers are in #407.
**Result:** open estimates go from 30 h to 39.5 h, with 13 days to the Dec 2 boundary. No code changed and no decision was recorded. I-13 and I-14 each take a D-number when they're built.
**Concluded:** the next step on X-03's first criterion is a decision in I-13 and I-14, not running X-03 again. The base flare is a separate effect from #292 (`s-02`'s board skin), so #292 stays open.
**Next:** the Dec 2 boundary call takes the suggested order: I-13, I-14, then X-03 once R-42 (#404) merges. P-36's date (Nov 27 is the day after Thanksgiving) is confirmed by Nov 25.

## 2026-11-19 — P-36 closed small: R6 (Nov 27) is not held; the final presentation is most likely Dec 11 (PR #415, PR #417)

**Who:** @TabeenRaoof.
**What changed:**
- **The date check:** this was P-36's first criterion. @TabeenRaoof reported on 2026-11-20 that the course has no presentation on Fri Nov 27. The only presentation left is the final presentation, most likely on Fri Dec 11, which is still unconfirmed. Nothing in the repository names either date, so the source is recorded as that report, as O-006 was.
- **P-36 Done:** it closes on criterion 1. The deck criteria are not applicable, so no deck was built. What the deck was to show is listed in P-36's notes for the final-presentation story, which isn't written yet:
  - the pre-check (I-09) and Unverifiable (I-10) walkthrough on the real service;
  - what still doesn't work: #407 / I-13 / I-14, #406, #405.
- **Other records:**
  - `docs/sprint-plan.md` and its HTML mirror mark R6 as not held, and R7 / Dec 11 as the likely final presentation.
  - O-002 gets a dated update and stays open; O-003 gets a one-line note.
- **How it merged:** the claim is #415, and the close-out #417 (`122fead`).

**Command / how to reproduce:** `python3 scripts/check_story_states.py` is clean on #417's head.
**Result:** 0.2 h actual against an estimate of 2.5 h, measured from timestamps; the wait for the claim to merge isn't counted. No decision was recorded, so no D-number was taken.
**Concluded:** this answers P-35's "P-36's date … is confirmed by Nov 25". S6's last week has no review to prepare.
**Next:** a final-presentation story (S7/S8), carrying P-36's notes (since written as P-39, PR #423), and confirm the Dec 11 date in O-002 when a written source exists.

## 2026-11-20 — P-37 Done: P-38, P-39 and A-15 written; the printed defect stays an option on #407 (PR #422, PR #423)

**Who:** @TabeenRaoof.
**What changed:**
- **The backlog check:** each S6–S8 bullet in `docs/sprint-plan.md` §6, and each open issue, was checked against the stories on `main` at `5a86da4`. Four pieces of work had no story: the final report, the final presentation, a printed top-face defect for X-03, and serving the capture agent (#406).
- **New stories, all Ready:**
  - **P-38 (10 h):** the final report, S7's gate M7 (Dec 4).
  - **P-39 (5 h):** the final presentation and demo script, carrying P-36's content.
  - **A-15 (6 h):** serve the capture agent: the `agent-message` route and C-22's panel. It's required scope, because generative-AI components are never cut (`AGENTS.md`, D-017).
- **The printed defect** isn't a story. G-12 is posted on #407 as a draft, to file only if the team takes option 1. X-03 gets a dated note pointing to #407.
- **Corrections at @dalwalyk's review:** the first version wrote A-15 as an option the team could cut, and filed G-12 as `Ready`. Both were fixed before merge, and #406's "record it as cut" option was withdrawn on the issue.
- **How it merged:** the claim is #422, and the write-up #423 (`607450a`).

**Command / how to reproduce:** `python3 scripts/check_story_states.py` is clean on `main` (`607450a`).
**Result:** 1 h actual (no estimate made, D-052), owner-confirmed. Open estimates go from 24 h to 45 h, or 48 h if G-12 is filed. No code changed and no decision was recorded, so no D-number was taken.
**Concluded:** A-15, and G-12 if taken, have to land by Dec 2, and A-15 merges at that boundary only by named exception (D-031). P-38 and P-39 fit S7 and S8's 20 h.
**Next:** the team decides #407's options on the issue. A-15's exception, how a turn runs, and the agent-against-policy comparison go to the Dec 2 call. Comment on #406 naming A-15.

## 2026-11-20 — R-43 claim merged and initial fusion sweep

**Who:** @dalwalyk
**What changed:** Claim #424 merged as `553c189`. Replayed saved s-04 and s-05 inputs
with 2.0, 1.5 and 1.0 mm fusion voxels and fixed 8 mm truncation.
**Command:** Run the block in `stories/R/R-43.md` with the shared R-32 sessions under
`R32_ROOT`. It writes to `proofshape-data/r43/shared-sweep.*`. The original local results
are retained under `proofshape-data/r43/local-sweep/`.
**Result:** Review reproduced the main trends on the shared R-32 sessions. A separate rerun on
older local inputs reversed the 1.5 mm coverage trend. The story reports the shared sessions
as primary and gives the confidence, alignment RMS, and per-wall spread for context.
**Concluded:** The screening evidence does not support changing the served grid.
**Next:** Compare paired caliper edge error across mesh stages with the same physical walls.

## 2026-11-21 — P-41 Done: what ten calipered parts read on `main`, a likely cause of the wall error, and the stories it calls for (PR #426, PR #427)

**Who:** @TabeenRaoof. @dalwalyk ran the script a second time, and @dalwalyk and @mbj1994 reviewed.
**What changed:**
- **The measurement:** `main` at `607450a` on the ten printed parts with caliper readings, each against its own CAD, one capture per part. The write-up is `docs/accuracy-review-2026-11-20.md`.
- **What a good part reads:** top-face vertices scatter 0.10 to 0.35 mm about their own median. Wall vertices read 0.1 to 2.1 mm inside the CAD, and single readings reach 5.6 mm. A good part first Passes at 3.7 to 6 mm with ambiguity set aside. Six of the ten are symmetric and flag ambiguous, as D-061 intends.
- **A likely contributor to the wall error:** after R-23, a photo's own board corners land a median 2.2 mm from where the board says they are. R-30 corrects each photo's height and tilt, and leaves about 1.6 mm in the board plane.
- **A scratch test, not repo code:** re-anchoring each photo to its own corners took the typical worst reading on a part from 4.3 to 1.9 mm, and seven parts Pass at 3.7 mm against three today. Three parts read worse. The test doesn't measure how much of the served pipeline's wall error comes from this cause.
- **Surface that isn't the part reaches the CAD pose search:** on six parts, 12 to 44% of the Observed model is surface a few millimetres above the board. With the correction on, the G-05 control came out 180° off with no ambiguity flag.
- **The script:** `scripts/measure_part_accuracy.py`, with 38 unit tests, reproduces the per-part table and the per-photo corner residuals.
- **Stories:** R-44 (6 h) and I-15 (5 h) are claimed by @TabeenRaoof (#426). G-13 (5 h) is filed Blocked on both, and unclaimed.
- **Corrections at review:**
  - A deviation from a part's own CAD is not reconstruction accuracy. It also holds the print's own departure from nominal and the registration error.
  - Every photo is accounted for: 284 photos are 281 measured, 1 skipped and 2 rejected.
  - "Most of the wall error" became "a likely contributor".
  - I-15's diagnosis was rewritten to follow `registration.py`.
- **Found after the write-up, and not in it (2026-11-21):** the golden s-04 model is the mirror image of its CAD, and on `main` the CAD sits about 10° off s-05's own walls and about 15° off the hexagon's. Both are scratch results, posted as comments on #426 and #427. I-15 takes them up.
- **How it merged:** the claim is #426 (`1b48c68`), and the write-up #427 (`7d28c8d`). #427's branch held #426's commits, so updating it from `main` after #426 merged dismissed both approvals. It merged on a fresh approval of an unchanged tree.

**Command / how to reproduce:** section 8 of the write-up: `python scripts/measure_part_accuracy.py run`, then `report` and `corners`, on the captures in the committed manifests.
**Result:** 1.8 h actual (no estimate made, D-052), measured from session timestamps. @dalwalyk's fresh run of s-04 and s-05 read the wall figure 0.13 and 0.12 mm away from the first run's.
**Concluded:** The wall error has a contributor that the board's corners can correct, and so far only a scratch test says so. R-44 has to reproduce it in the repository, and its default waits on I-15. No code on the served path, no threshold and no decision changed.
**Next:** I-15 first, then R-44. I-15's first commit restates how a pose is judged, with the two findings above. G-13 stays Blocked until both are Done.

## 2026-11-24 — Reviewed the G-14 and P-42 claims and follow-up PRs

**Who:** @dalwalyk
**Result:** Approved the claims in #443 and #444, with #443's P-40 waiting note to land first.
Requested changes on #445 for G-15's missing required output argument and the scope of the
accuracy evidence. Requested changes on #446 for malformed JPEG and EXIF handling and the
Drive cutover criterion. The story-state checker passed on all four heads. The 30 focused
#446 tests and the v2 manifest checksum passed. The clean Drive run verified s-01 and s-02
before gdown reported public-link/access errors on s-03.

## 2026-11-24 — Approved the P-42 accuracy-testing write-up on re-review (PR #445)

**Who:** @dalwalyk
**Result:** Approved `ea3ea6b` after verifying the required output option against the CLI and
checking the wording for the ten-part camera-photo comparison, app evidence on s-04 and
CAD deviation. The story-state checker, diff check and all GitHub CI checks passed.

## 2026-11-24 — P-42 Done: the accuracy-testing stories, from a ten-part re-run of `main` (PR #444, PR #445)

**Who:** @TabeenRaoof. @dalwalyk reviewed.
**What changed:**
- **The run:** after I-15 (#440) and R-44 (#442) merged, P-41's `scripts/measure_part_accuracy.py run` was re-run on the ten calipered parts with `main` at `70b2773`. It was compared with P-41's own committed-script run at `89d0de4`.
- **Reconstruction:** every part's model was byte-identical, so R-44's correction, off by default, changes nothing.
- **Poses:** eight of the ten are the same by I-15's `poses_are_same`. s-05 (5.50 mm) and `g05_00` (2.28 mm) moved, both exactly as I-15's criterion-4 record shows.
- **Ambiguity flags:** unchanged on all ten.
- **Deviations from each part's own CAD:** these include print and registration error. Wall readings mostly held. `g05_00` improved, 3.46 → 3.00 mm, and s-05 3.93 → 3.77 mm. `g05_02` got worse, 3.02 → 3.44 mm, with the same pose.
- **Stories:**
  - **G-15** (4 h, Ready): the calipered parts captured through the app on `main`, and again in a second room and light;
  - **I-17** (4 h, Ready): trace `g05_02`'s wall change and s-05's pose, and fix only what can land before the Dec 4 code freeze.
- **The index:** both stories sit in a new "Accuracy testing (P-42)" section of `stories/README.md`. There's no new lane letter: each story keeps its lane.
- **Routed, not storied:** the expo hall (Sat Dec 5) goes into R-36's runbook in #371.
- **Corrections at review:**
  - G-15's command lacked `--out`, which `run` requires.
  - The text said every figure came from camera-app photos, though P-41 measured three s-04 phone sessions. App-capture evidence so far covers s-04 only.
- **How it merged:** the claim is #444 (`99c7a9f`) and the write-up #445 (`8006f17`). #445 was stacked on the claim, then retargeted to `main` and updated before its approval.

**Command / how to reproduce:** P-41's `run_committed_script.sh`, pointed at `main`, with `PROOFSHAPE_RECON_DEVICE=mps` and `OMP_NUM_THREADS=1`. Then run `measure_part_accuracy.py report` on the ten output folders.
**Result:** 1 h actual (est 1.5), owner-confirmed. The full suite on `70b2773` passed: 1798 passed, 7 skipped.
**Concluded:** `main` after I-15 and R-44 reads the calipered parts as before, with two untraced changes. The app path, which the expo uses, has evidence on one part only. No code, threshold or decision changed.
**Next:** someone claims G-15 and I-17. I-17 coordinates with I-16 (#441) on `registration.py`, as commented there. R-36's owner adds the expo hall to #371.

## 2026-11-26 — A-15 Done: the live capture agent (PR #431)

**Who:** @mbj1994; reviewed by @TabeenRaoof and @dalwalyk.
**Result:** 5 h actual (est 6). Contract v1.9 serves the read-only agent-message route, with
background turns and deterministic fallback. The final Gemini-enabled iPhone test on
`894e904` accepted all 13 orbit positions, finished without a manual Finish tap, and downloaded
the model 36 s after the last upload (87.2% Observed area, not dimensional accuracy; no warnings).
Both reviewers approved final head `866e0f7`; all four CI jobs passed. Both explicitly accepted
the D-031 timing exception before merge: [Tabeen's review](https://github.com/proofshape/proofshape/pull/431#pullrequestreview-6078072130)
and [Dalwalyk's direct agreement](https://github.com/proofshape/proofshape/pull/431#issuecomment-7209096486). Merged as `3ec95d1`. Queue pressure under concurrent uploads remains
a documented follow-up, not proven load safety. The timing exception does not authorize public AWS
wiring under D-072/O-005.

## 2026-11-26 — R-42 Done: scale agreement in the service (PR #454)

**Who:** @mbj1994; reviewed by @dalwalyk.
**Result:** 2 h actual (est 3), owner-confirmed. The service now uses the metric ChArUco pitch and
selected CAD residual with R-41's corrected formula. Missing evidence or a check failure omits
the diagnostic; deviation and verdict measurement continue. No API change or new verdict rule.
Dalwalyk reported 94 focused tests, the story-state checker and CI passing on `8cfd0a0`.
Merged as `c42844c` before D-038 closeout; the separate documentation PR records the omission.
**Real-data limitation:** [Tabeen's post-merge review](https://github.com/proofshape/proofshape/pull/454#pullrequestreview-6083636630) reports 88 focused tests passing,
but the exact scale-check path flagged 7 of 10 correct metric ChArUco parts from the Nov 25
saved-model run. CAD residuals ranged from -0.1044 to +0.1234; this is not evidence of
reliable 2% substitution detection. R-42 is complete as wiring only; the warning remains
live and must not be relied upon for scale accuracy or substitution. See [issue #456](https://github.com/proofshape/proofshape/issues/456).
**Next:** C-21 public deployment preparation, with the team to settle interim handling of
the diagnostic before public use; X-03 still waits for G-12 and may use verified shape evidence.

## 2026-12-02 — I-18 Done: a CAD pose that leaves the board is flagged (PR #476)

**Who:** @TabeenRaoof; claim #475 approved by @dalwalyk.
**Result:** 2.5 h actual (est 4). `refine` fits six parameters and nothing checked the result
against the board, so a fit could lift or sink the CAD and hide a part of the wrong height. On
the review's synthetic check, parts 6 mm too tall Passed at a 4 mm tolerance with the CAD base
6 mm above the board, and on Linux a part 9 mm too short Passed with it 9 mm below.
`check_ambiguity` now flags a best pose more than 3.5 mm off the board plane or tilted more than
4.5 degrees, with reason `registration_off_board`, and the verdict returns Rescan. No wrong-height
synthetic part Passes and no Fail changes; on 30 real captures the check fires on none (deepest
good run -2.59 mm). It bounds what the fit can hide to 3.5 mm rather than removing it.
Found on the way: the same synthetic input registers differently on macOS and Linux; the cause
isn't established.
**Next:** a second member's clean-checkout re-run. Merge before the Dec 3–4 freeze to be served
at the expo; the AWS image needs a rebuild to pick it up (@mbj1994). On `main`, s-04 lying on its
other triangular face returns Rescan since I-16, so at the expo it lies on its CAD's down face.

## 2026-12-02 — C-28 Done: the assistant's latest message inside the viewfinder (PR #474)

**Who:** @TabeenRaoof; reviewed by @dalwalyk (approved) and @mbj1994 (no defects; approval held
for the clean-checkout run). Claim #472.
**Result:** 3 h actual (est 1). The capture assistant's latest message shows as a caption inside
the viewfinder, where the person capturing is looking; C-22's panel stays the accessible log.
@mbj1994's review of #473 found that on short previews the caption covered the arrow (by 24–52 px
in Chrome at phone sizes, and the chips in landscape). The caption is now fitted to the preview:
up to three lines above the shutter on a tall preview, a column beside it in landscape, hidden
where nothing fits, and hidden under "Orbit complete". 416 capture tests pass; checked on an
iPhone in portrait (sess_5216bb4622da, Pass) and in landscape (sess_b4d957d15ad5). No message,
contract or server change.
#473 was merged into the claim branch rather than `main`, after the claim had merged, because a
stacked PR targets its base branch; the work reached `main` through #474. Merged as `3cfc5b7`.
**Next:** a second member's clean-checkout run of the capture checks on `main` (definition of
done), still owed; @mbj1994 asked @dalwalyk. The capture app is published to GitHub Pages from
`main` by the Capture Pages workflow; the AWS image is unaffected.

## 2026-11-22 — C-26 Done: the capture viewfinder's arrow, guidance-coloured frame, round shutter and Finish button (PR #418, PR #419)

**Who:** @TabeenRaoof. @mbj1994 and @dalwalyk reviewed, and @dalwalyk ran a phone check.
**What changed:**
- **The viewfinder:**
  - a large teal arrow drawn over the camera preview, which is never cropped;
  - a frame around the preview coloured by guidance: green when aligned with the next target, amber within twice the 15° tolerance, red beyond, grey before the first frame;
  - a round shutter at least 72 px across;
  - a centred "Orbit complete" banner, and a full-width Finish button.

  Every existing id and accessible name is kept.
- **A bug found from recorded sessions, and fixed:** the 45° and 70° rings overlap. A reading at about 58° showed green for the 45° target, while coverage credited the photo to an already-covered 70° slot. `computeTargetGuidance` now shows on target only when coverage's own nearest-slot rule would credit the target. Tests: the recorded readings, plus a sweep of 52,416 orientations.
- **Green re-worded at @dalwalyk's review of #418:** green means the phone is aligned with the target now. A photo counts toward coverage only once it is captured and accepted, using its own gyro reading.
- **Work in progress (D-064):** C-26 was recorded as waiting on review only from 2026-11-20, after its implementation was finished, so it wasn't a third active story beside R-44 and I-15.
- **C-27 (auto-capture) is not in this.** It is a draft on #420, after the Nov 13 feature freeze, unless the team makes an exception.
- **How it merged:** the claim is #418 (`3070a93`), and the implementation and close-out #419 (`6c38032`). #419 was stacked on the claim's branch and retargeted to `main` after the claim merged.

**Command / how to reproduce:** `npm test` in `capture/` (vitest). The device checks are written checks in `stories/C/C-26.md`.
**Result:** 4 h actual against an estimate of 2 h, measured by @TabeenRaoof. The extra 2 h went to the banner and Finish button, added after the first phone run, and to the ring-overlap fix. Final device check: iPhone 16, iOS 26.6, held in landscape for the whole session. 13 frames reached 13/13, including 7 inside the overlap band, and Finish built the model.
**Concluded:** the guidance the capture screen shows now agrees with what coverage counts. The one failing sequence that wasn't repeated on the phone (a steep first photo, then a hold at about 58°) is covered by tests built from the recorded readings.
**Next:** nothing for C-26. C-27 stays a draft until the team decides.

## 2026-11-24 — C-27 Done: auto-capture, off by default, merged under a freeze exception (PR #436, PR #420)

**Who:** @TabeenRaoof. @mbj1994 and @dalwalyk reviewed. @dalwalyk ran an early phone check against the contract stub (2026-11-20) and the final tests on a clean checkout.
**What changed:**
- **Auto-capture.** The first photo is still a tap, since it sets the orbit's zero heading. After that, the app takes each photo itself once the phone has been on the next target (C-26's green) for 0.6 s and stayed within 3°. It uses the tap's own gates, upload, rollback and VLM tip, and tries at most once every 1.5 s. The logic is a pure module, `capture/src/auto_capture.ts`. The shutter keeps working, and automatic messages start "Auto:".
- **Off by default.** The switch "Take the photo automatically when on target" starts off. With it off, every photo is a tap, as before.
- **The freeze exception.** C-27 is new behaviour after M5's feature freeze (Nov 13), and @mbj1994 objected on #418 and #420 to changing the default. The team granted an exception on #436 (`2052c93`, 2026-11-23) with the switch off by default. The case is ease of use, not accuracy: nothing has measured whether automatic photos are sharper. It had to merge before the Dec 3–4 code freeze.
- **Fixed at review** (@dalwalyk's reviews, and one fix from the owner's own):
  - a failed upload, automatic or tapped, turns the switch off instead of sending a new photo every 1.5 s while the phone stays on target; if the session is gone, the message doesn't offer a retry;
  - a tap restarts the hold and the retry gap;
  - a gyro reading from before the motion permission was granted no longer enables capture;
  - turning the switch off updates the on-target line at once, and does nothing after Finish.
- **The last target, straight down, is the slowest to fire.** On every orbit the 13th photo had been a tap. A diagnostic run with temporary logging showed that auto-capture does take it. The target turns green only within 15° of vertical, often while the phone is still tilting, so the 3° check restarts the hold until the phone stops; the photo came 0.58 s after it did. Recorded as an observation, not a defect.
- **The manual:** §5, step 3 describes the switch, the 0.6 s hold, the switch-off on a failed upload, and "point straight down over the part and hold still".
- **How it merged:** the claim is #436 (`2052c93`), and the implementation and close-out #420 (`6a776fa`). Both teammates approved #420's final head, `9a82726`.

**Command / how to reproduce:** `npm test` in `capture/` (vitest, 376 tests across 26 files). The device checks are written checks in `stories/C/C-27.md`.
**Result:** 5 h actual against an estimate of 3 h, measured by @TabeenRaoof: 2 h to 2026-11-20; 1.5 h from 2026-11-22 to 2026-11-24 for the exception, the default-off change and the first device check; 1.5 h on 2026-11-24 for the review rounds, the device check on the merging code, the straight-down run, the owner's-review fix and the manual. Device check on `660689c`, iPhone 16, iOS 26.6: the switch started off, the first photo was a tap, and auto-capture took the orbit to 13/13 in 13 photos. Reconstruction took 46 s with 82% of the surface Observed, and the phone loaded the model and the report. The part was a toy car against the s-04 CAD, so the report's Rescan says nothing about inspection.
**Concluded:** auto-capture is on `main` and stays off unless the person capturing turns it on. It is a usability change; no effect on photo sharpness or accuracy has been measured.
**Next:** keep it off by default for the expo (@mbj1994's condition on #420). After the defense: a story for @dalwalyk's written angle and distance prompts, and the four refactors left from the owner's review (listed in `stories/C/C-27.md`).

## 2026-12-02 — C-29 Done: the report fits a phone, and the capture page drops its developer text (PR #477, PR #478)

**Who:** @TabeenRaoof. @mbj1994 approved the claim (#477) and reviewed the implementation (no
blocking issue; approval deferred to the claim, the retarget and the C-21 window). @dalwalyk
approved the implementation on its final head.
**What changed:**
- **The report on a phone.** On `main` at 390 px the report was 465 px wide in a 375 px view, so
  it scrolled sideways, and labels in the header and reconstruction summary printed over each
  other. A `screen`-only rule below 640 px now stacks the header and summary in one column, long
  values wrap inside their column, and "Download GLB" and "Colour by" have a 16 px gap. At
  1280 px both keep their two columns, and the print stylesheet is unchanged.
- **The capture page.** The tab title is "ProofShape capture", the C-04 "not yet the real
  capture flow" paragraph is gone, the headings carry no story IDs, and the page uses the
  system font.
- **The freeze exception.** Found on the evening of Dec 2, after M6. The claim named a
  display-only exception for the capture app's report layout and wording before the expo; its
  approvals record the team's agreement. No request, contract, verdict or flow changed.
- **How it merged:** the claim is #477 (`3e9cb1e`), and the implementation and close-out #478
  (`ba04658`), retargeted to `main` after the claim merged. The Pages gates were all `false` at
  the merge.

**Command / how to reproduce:** `npm test` in `capture/` (vitest). Two new tests keep story IDs
out of the page title, the page body and the mounted shell. The layout check is a written check
in `stories/C/C-29.md` (Chrome at 390 px and 1280 px against the contract stub).
**Result:** 0.7 h actual against an estimate of 1 h, measured by @TabeenRaoof from the session's
timestamps. At 390 px the report's `scrollWidth` equals its `clientWidth` (375), against 465 on
`main`.
**Concluded:** the report reads on a phone without sideways scrolling, and the first screen a
visitor sees has no developer text.
**Next:**
- The second member's clean-checkout run was skipped by @TabeenRaoof's decision on #478
  (display-only, and the freeze left no room), so CI is the only check of the merged head beyond
  the owner's.
- An iPhone check of the served report, when a device is to hand.
- #479 (@dalwalyk's capture UI polish) edits the same files and syncs with `main` next.

## 2026-12-04 — C-23 Done: hosted Android capture check (PR #481)

**Who:** @mbj1994; reviewed by @dalwalyk and @TabeenRaoof.
**What changed:** recorded the Dec 3 supervised Android device check and reviewer disposition; no application changes. Galaxy A15 5G / Chrome (owner-reported) completed 13 accepted frames, automatic Finish through model_error fallback, metric reconstruction, viewer and report export. The inspection verdict was Fail, not a failure of the capture workflow.
**Result:** 5 h actual vs 2 h estimate. Known limits include untested phone GLB download, prefill, isolated orientation cases and network independence. Follow-ups [#483](https://github.com/proofshape/proofshape/issues/483) (completed result persistence) and [#484](https://github.com/proofshape/proofshape/issues/484) (PDF heatmap) are filed, not fixed.
**Evidence:** [C-23](../stories/C/C-23.md), PR #481 merged as `db908a5`; Python and TypeScript CI passed.
**Next:** retain the recommended iPhone/Safari path and update the manual after the freeze; no extra paid test requested.

## 2026-12-04 — C-21 Done: bounded hosted capture and rollback closeout (PR #338)

**Who:** @mbj1994; reviewed by @dalwalyk and @TabeenRaoof.
**What changed:** reconciled the hosted iOS/Android evidence, documented lifecycle coverage and untested checks, recorded the operator's EC2 stop/ingress closure and independent GitHub-side rollback verification. No runtime or infrastructure changes in the closeout.
**Result:** 6 h actual vs 4 h estimate, separate from C-23. PR #338 merged as `7171bbb`; both Python and TypeScript CI passed on `a8aa83c`. Both C-21 and C-23 are Done in the main index.
**Evidence:** [C-21](../stories/C/C-21.md) and [runbook](c21-expo-runbook.md). Latest UI polish #479 was already merged and its Pages build/deploy [47301665154](https://github.com/proofshape/proofshape/actions/runs/47301665154) succeeded.
**Next:** story completion is not Dec 5 expo authorization. Require separate go-ahead, previous schedule reconciliation, automatic stop armed, trusted TLS, current allowlist, unchanged budgets, prior-token HTTP 401 and host cleanup before public publication, D-072 checks, and Stage C after the window. Actual stale-token rejection has not yet been tested; no new AWS boot requested. Use M2/recording if a gate fails.

## 2026-12-10 — R-36 Done: the M2 Max demo-day runbook, closed without the room rehearsal (PR #371)

**Who:** @TabeenRaoof. @mbj1994 and @dalwalyk reviewed, and both approved the final head, `bd19e27`.
**What changed:**
- **The runbook** is in `recon/README.md`, "R-36 · demo day on the M2 Max". It covers setup from a clean checkout, the service, the phone path, the order through `buyer.html` with a `curl` fallback, the certificate, what to do when something fails, the memory ceiling (about 14 phone frames on an 18 GB Mac, #146), and shutting down. Two stale lines saying the service accepts any order code were corrected, in `recon/README.md` and `capture/README.md`.
- **Fixed at @mbj1994's review (2026-12-09):** the `curl` fallback sends a one-feature spec (a critical edge at 5 mm) instead of `{}`, which got no verdict. Step 8 expects automatic finish at 13/13 (A-15). The runbook no longer calls X-05's recording available or the presentation date settled.
- **Criterion 2, the rehearsal in the defense room or on its network, was not run.** It is waived by team agreement on #371 (2026-12-10), and a go/no-go rule replaces it. No live demo runs on a network that wasn't tested that day. If the check session in the room fails or can't run, or the live run fails or the model isn't back 2 minutes after Finish, the team shows the saved offline report (`sess_5216bb4622da`, Pass, 2026-11-30). Both approvals of `bd19e27` record the agreement.
- **How it merged:** #371, as `27cd464`.

**Command / how to reproduce:** the runbook's steps. The records are in `stories/R/R-36.md`.
**Result:** 1 h actual against an estimate of 3 h, as reported by @TabeenRaoof. Criteria 1, 3 and 4 are met; criterion 2 was not run, and is waived. The home pre-check (2026-11-15/16, home Wi-Fi) measured 31–51 s from Finish to model for 15–23 iPhone frames, and 47–50 s for the 30 golden frames. The service was stopped for 91 s and 138 s mid-session, and both sessions recovered.
**Concluded:** the M2 Max path works on a home network and is written down. No network the presentation might use, campus Wi-Fi or the iPhone's hotspot, has been tested with it. The M2 Max never ran at the Dec 5 expo.
**Next:** before the final presentation (most likely Fri Dec 11; O-002 has no written course notice), open the saved report with Wi-Fi off, and pass the check session on the presenting network before any live demo. X-05 stays Blocked.

## 2026-12-10 — P-40 Done: the expo poster, printed and shown at the Dec 5 expo (PR #437, PR #425, PR #491)

**Who:** @TabeenRaoof. @dalwalyk and @mbj1994 reviewed. #491 merged on @mbj1994's approval; @dalwalyk's agreement to the waiver is their review 6275067436.
**What changed:**
- **The poster** is 48 × 27 in, landscape, on the SFBU template the team was given. `scripts/build_expo_poster.js` builds `submissions/expo-poster.pptx`, and `scripts/render_expo_figures.py` the figures. The 3D figure is real pipeline output from s-04, labelled "76% of its surface area observed". The results are four cards, each scoped to what was measured, and each AI feature carries a status badge. Figures and limits are as they stood at print (2026-11-23). The print copy adds the members' student IDs from a file outside git.
- **Printed and shown:** SFBU printed it from the file @TabeenRaoof sent the professor on 2026-11-24, and it was shown at the expo on 2026-12-05, where ProofShape placed third.
- **One criterion waived:** "the file that went to print is the committed one, and the completion record gives the print size" is not verified. The printed size and which file was sent weren't recorded, by the owner's decision. The team waived the criterion on #491 (2026-12-09), as the documented waiver @mbj1994 asked for.
- **How it merged:** the claim is #437 (`e63fa92`), the poster #425 (`3c85670`), and the close-out #491 (`7bb0639`).

**Result:** 1 h actual against an estimate of 1 h, as reported by @TabeenRaoof. Third place at the expo.
**Concluded:** the poster is on `main` and was used at the expo. Whether the printed copy matches the committed file isn't known.
**Next:** nothing for P-40.

## 2026-12-20 — @mbj1994 close-out: P-39, AWS and remaining follow-ups

**Who:** @mbj1994.
**P-39:** PR #499 merged as `c789daa`, with Python and TypeScript CI passing on
`2f5461d`. The owner reports the team delivered the final presentation/demo and spent
approximately 3 h personally (est 5 h). The released deck and runbook are linked from
[P-39](../stories/P/P-39.md); the exact presentation date, rehearsal duration and
presentation-day network/session evidence are not independently verified. O-002 was retired.
PR #459 was closed as superseded.
**AWS:** the user authorized permanent removal of the C-21 expo deployment in Oregon
(`us-west-2`). AWS API verification on 2026-12-20 confirmed the GPU instance terminated,
its 80 GiB EBS volume absent, and the dedicated security group, SSH key pair, scheduler
IAM role and inline policy deleted. No remaining EBS volumes, Elastic IPs, owned snapshots,
owned AMIs or schedules were found in that regional inventory. No new instance started.
This verified resource retirement, not a zero account balance; previously incurred charges
may still be billed. Shared GitHub configuration and the local Mac path were not changed.
The [C-21 runbook](c21-expo-runbook.md) is historical only.
**Known limitations:** #246, #456, #483 and #484 were closed as not planned for the capstone,
with reopenable future-work notes; none is claimed fixed. Their evidence remains in GitHub.
**P-38:** @mbj1994 reports 2 h personal drafting contribution and confirms the team submitted
@TabeenRaoof's revised version. The team's final ownership, other actual hours and course
due date/receipt remain to be confirmed; see [P-38](../stories/P/P-38.md).
**Next:** coordinate with the team on P-38 and any future public hosting. This is my personal
close-out entry, not the team's final progress-log entry.
