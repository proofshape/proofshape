# Decisions log

Settled decisions and the reasoning behind them. **Do not relitigate these.** If one needs
revisiting, raise it with the team and stop there — do not build past it in either direction.

A decision without its reasoning gets reversed by whoever forgets it, so every entry says *why*.
Superseded entries are marked, never deleted.

---

## Product and scope

**D-001 · Three delivery tiers; Tier 1 is never cut.** (2026-09-02)
Tier 1 is photos in, metric 3D model out. Tier 2 is CAD alignment, heatmap and verdict. Tier 3
is stretch.
*Why:* a capstone must produce something that works. Tiering guarantees a working product at
every milestone rather than a half-finished everything at the end.

**D-002 · Batch capture is the guaranteed path.** (2026-09-02)
Capture all frames, reconstruct once. Interactive reconstruction is built only if the M2 latency
table shows it is nearly free.
*Why:* the interactive loop is the most latency-sensitive part of the system and the most likely
to be impossible on available hardware. Batch always works.

**D-003 · No metrology claims.** (2026-09-02)
Coarse geometric inspection, several millimetres on hand-sized parts. Complements CMM
inspection, never replaces it.
*Why:* the method cannot support tighter claims, and a capstone that overclaims loses more
credibility than one that scopes honestly.

**D-004 · No CAD, no verdict.** (2026-09-03)
Tier 1 runs without a CAD file and returns a measured model. Alignment, heatmap and verdict all
require one.
*Why:* inspection is a comparison. Without the design there is nothing to compare against.

---

## Correctness rules

**D-005 · The hard rule: unobserved geometry never passes or fails a part.** (2026-09-02)
Surface the camera did not properly see may only trigger a Rescan. It cannot contribute to a
Pass and cannot cause a Fail.
*Why:* the model's guess must never approve or condemn a component. Without this the report
means nothing.

**D-006 · Uncertainty comes from reconstruction statistics, not generative spread.** (2026-09-02)
σ per vertex is the spread of depth residuals across the frames that observe it. The spread
across generative completion samples is a *guidance* signal only.
*Why:* completion spread measures the completion model's behaviour, not measurement error, and
it collapses wherever the surface was actually seen. Using it as the verdict denominator would
reduce observability scoring to coverage under another name.

**D-007 · Scale has three independent sources that must agree.** (2026-09-02)
The printed board pitch, an optional typed caliper reading, and the CAD registration residual.
Any two disagreeing by more than about 2% flags the session.
*Why:* a home printer can scale a page silently. The typed caliper value is untrusted input and
must never be the only source.

**D-008 · Registration must detect orientation ambiguity.** (2026-09-02)
Robust ICP with a Tukey loss, and if the runner-up alignment residual is within 10% of the best,
the session is marked ambiguous.
*Why:* on a near-symmetric part the feature that breaks the symmetry is often the defect. A
least-squares fit can silently choose the alignment that explains it away.
*Threshold superseded by D-061 (2026-11-06): 20%, not 10%. The rule itself stands.*

---

## Technology

**D-009 · VGGT primary, MASt3R then COLMAP behind one config flag.** (2026-09-02)
Chosen for real at M0 by running all three on the golden capture.
*Why:* VGGT is fast enough for guidance and works on glossy featureless parts where COLMAP has
nothing to match. Its failure mode is quiet, so the fallbacks stay one flag away.

**D-010 · Development on the M2 Max MacBook; rented GPU as fallback.** (2026-09-03)
Measured: Metal works, 26.8 GB working set, the whole non-neural stack runs natively.
*Why:* removes pod re-provisioning from daily work and cuts the infrastructure budget. Compute
is the constraint, not memory.

**D-011 · Force fp16 on Apple Silicon.** (2026-09-03)
Measured: bf16 runs at 5.4 TFLOP/s against fp16 at 10.9 — half speed on Metal, the opposite of
a modern NVIDIA card.
*Why:* reconstruction models commonly select bf16 automatically when they detect a capable GPU.
That default is wrong here and must be overridden.

**D-012 · Run natively for local development; containers are for the pod.** (2026-09-03)
*Why:* Docker Desktop on macOS gives containers no Metal access, so the "one image, one command"
story does not survive on a laptop.

---

## Process

**D-013 · Public GitHub repository.** (2026-09-03)
Branch protection on `main`: pull request required, one approval, stale approvals dismissed,
force pushes blocked, bypass disabled. Deploy only from `main`.
*Why:* branch protection on a private repo needs GitHub Pro, and the deploy-time approval gate
needs Enterprise. Public makes all of it free. It also avoids the trap where a team Organization
on the free tier cannot protect private branches even if one member holds Pro.

**D-014 · Deployment is gated by construction, not by a second approval.** (2026-09-03)
*Why:* `main` is unreachable except through an approved pull request, so deploying only from
`main` is simpler and harder to circumvent than an extra gate.

**D-015 · Biweekly progress reviews, seven of them.** (2026-09-03)
Assumed every second Friday from 11 September, using a fixed four-slide template.
*Why:* graded deliverables are planned work, not something absorbed on the day. The fixed
template is what keeps the cost at roughly 18 person-hours.

**D-016 · Capacity raised to 9 hours per person per week, and every added hour goes to AI.** (2026-09-03)
*Why:* adding capacity without spending it on generative AI *lowers* the share, because the
denominator grows faster than the numerator. Spending only the agent's 30 hours across 39 new
hours would have produced 30.4%, worse than building it inside the old budget.

**D-017 · Generative-AI components are never cut; the cut list was inverted.** (2026-09-03)
*Why:* the original ordering dropped the report narrative and frame checks first, which were the
only generative components. Any schedule pressure would have cut precisely what the course grades.

**D-018 · The reconstruction backbone is a learned model, not a generative one.** (2026-09-03)
It is counted separately in the AI share and described that way everywhere.
*Why:* it is deterministic — same photographs, same output. Calling it generative is an argument
we would lose, and losing it in the defence costs more than the hours it claims.

**D-019 · Backend first.** (2026-09-04)
The reconstruction engine is built before the other layers. Exit criterion: the golden capture
goes in and a metric segmented mesh with per-vertex provenance comes out, reproducibly, with
per-stage timings recorded.
*Why:* it is the hardest risk in the project. Retiring it first gives certainty for everything
built on top.

**D-020 · Lanes are places, not people.** (2026-09-04)
`/recon`, `/capture`, `/inspect` are directories. Any member picks up any story in any of them.
*Why:* it is what lets all three push on the engine at once.

**D-021 · One person per story; either of the other two reviews.** (2026-09-04)
A second person joining to unblock someone stuck is expected and gets noted. Two people quietly
working the same story is not.
*Why:* shared backlogs fail when claiming is invisible.

**D-022 · Next-view scoring belongs to the capture lane.** (2026-09-03)
*Why:* it is a guidance feature, capture already owns guidance, and it runs on the processor so
no GPU work crosses the boundary. It also levelled a 20-hour imbalance between lanes.

**D-023 · Per-story files, with the index keeping one row each.** (2026-09-05)
*Why:* stories accumulate implementation notes, decisions and review discussion. One long file
becomes unnavigable and generates merge conflicts on every edit.

**D-024 · The repository lives in the `proofshape` organisation, not a personal account.** (2026-09-05)
`proofshape/proofshape`, public, free org plan.
*Why:* a project-specific home rather than one member's profile, so ownership is shared and the
repository does not depend on a single account. This reverses the earlier recommendation in
D-013, which argued against an organisation — that argument was specific to *private*
repositories, where a free org cannot protect branches. Going public removed the constraint, so
the only remaining cost was one setup step. Free orgs do get protected branches on public repos,
and all eight settings survived the transfer.

**D-027 · Unblocking a dependent story is a mechanical check, not a role.** (2026-09-11)
`scripts/check_story_states.py` reads the dependency graph in `stories/README.md`, flags any
story whose file and index disagree, and (`--fix`) flips `Blocked` → `Ready` once every
dependency is `Done`. Run after every merge that sets a story to `Done`, by whoever does the
merge — not reserved to the approver.
*Why:* the question this answers was "should the approver be the one who unblocks dependent
stories." Making it one specific person's job is the same single-point-of-memory failure that
already caused two bugs (F-01 left `In review` after merging; F-02/F-03 unblocked in the index
but not in their own files). The fix isn't a better-chosen owner, it's removing the step from
memory entirely — a deterministic script gives the same answer regardless of who runs it or
whether they remember to. The script never marks anything `Done` or `Claimed`; only a human
decides work is actually finished.
*Note on numbering:* `D-025` is independently claimed on both `chore/proposal-revisions-2026-09-05`
(module layout) and `chore/pr-template-dod-checklist` (PR template), and `D-026` on the former
(tests ship with code). This entry uses the first number free across *every* open branch at the
time of writing. **When any of these branches merge, reconcile all of D-025 through D-027 in one
pass** rather than resolving them one at a time as each branch lands.
**D-030 · `inspect/` is not an installed Python package; `recon/` is.** (2026-09-11)
The repository-skeleton `pyproject.toml` registers only `recon` as a top-level package.
`inspect/` stays a plain directory with no `__init__.py` until inspection-lane code exists.
*Why:* `inspect` is the name of a Python standard-library module. Installing our `inspect/`
directory as a top-level package of the same name would shadow that module for the whole
environment — anything doing `import inspect`, including tooling like pytest, would silently
get our (empty) package instead. The directory name is fixed by D-020 and the story's
acceptance criteria, so the fix is on the packaging side: whoever starts I-01 picks a real
import name for that lane's code (a prefix, a namespace package, or something else) once there
is actual code to hang it off, rather than guessing now.
*Note on numbering:* originally written as `D-025`, which collided with independent decisions on
`chore/pr-template-dod-checklist` and `chore/proposal-revisions-2026-09-05`. Renumbered to
`D-030` per the check `D-028` describes — as of this update the highest claimed number on any
open branch was `D-029` (`chore/tests-during-implementation-rule`). A branch opened after this
check still won't see it; **reconcile again if D-030 turns out to collide too.**
**D-025 · The definition-of-done checklist ships as the PR template.** (2026-09-11)
`.github/PULL_REQUEST_TEMPLATE.md` mirrors the definition-of-done list in `AGENTS.md`, with the
`State: Done` / index-row item called out specifically.
*Why:* F-01 merged twice without its story state or index row updated — once on the initial
merge, once again after the fix PR itself merged without anyone re-checking it. A rule stated
only in `AGENTS.md` is read once, at onboarding, and forgotten under a real merge. Putting it in
front of every PR as a checkbox costs nothing and is the cheapest thing that could plausibly
catch the specific failure that already happened twice. Deliberately *not* duplicated into
`CLAUDE.md` — that split exists precisely so there is one source of truth; copying the rule into
a second file is the same failure mode as the one being fixed here.
*Note:* `D-025` and `D-026` are also claimed on the unmerged `chore/proposal-revisions-2026-09-05`
branch for unrelated decisions (module layout; tests ship with code). This entry was numbered
from what is actually on `main`. **Renumber one side when that branch merges** — do not let two
different `D-025` entries coexist.

**D-028 · Check every open branch's `docs/decisions.md` before claiming the next number.** (2026-09-12)
Documented in `AGENTS.md` under *Working with the team*, with the one-liner to run.
*Why:* three unrelated decisions independently claimed `D-025`, and one more claimed `D-026`,
each written against only its own branch tip — see D-027 for the first fix and the collision it
was already responding to. This entry's own number was picked using the check it describes: as
of writing, six other branches were at D-024, D-024, D-025, D-025, D-026 and D-027, so D-028 was
the first free everywhere. Doesn't prevent every future collision on its own — a branch opened
after this check still won't see it — but it turns "guess and hope" into "check and know," which
is most of the fix.
*Amended (2026-09-14):* the original one-liner had two bugs, caught in review by dalwalyk —
`git branch -r` lists `origin/HEAD -> origin/main` as a single line, which a naive `sed`/`grep -v
HEAD` mangles into malformed output; and it only checked already-fetched local remote-tracking
branches, silently missing a branch nobody had fetched yet. Fixed in `AGENTS.md` with a
`git fetch --prune` first and a filter on the long refname rather than the short one, since
`refs/remotes/origin/HEAD`'s *short* name is literally `origin`, not `origin/HEAD` — a subtlety
that would have broken a short-name filter too. Verified by reproducing both failures before
landing the fix.

**D-029 · Tests are written during implementation, and it's a joint obligation — engineer and assistant. (2026-09-12)**
Brought forward onto `main` now: unit tests for a story's logic ship in the same pull request as
that logic, written as it's written, not batched before or after and never deferred to a
follow-up. Reflected in `AGENTS.md` (*While building*, the definition of done, and the refusal
list) and in `docs/story-template.md`, which now asks for tests explicitly per story.
*Why:* `main` only had the softer form of this — "one automated test or one written manual
check," phrased as an either-or with no enforcement of *when*. Tests written after code exists
are written to pass, not to find defects; a story that defers tests to a follow-up rarely gets
one. The genuinely new part is naming this a **joint** obligation: an AI assistant doesn't get to
skip tests because a turn didn't ask for them, and the engineer directing it doesn't get to skip
them because the assistant didn't offer. Neither party gets to point at the other afterwards.
*Note:* this substance already exists as `D-026` on the unmerged `chore/proposal-revisions-2026-09-05`
branch (added 2026-09-06, before this project's decision-numbering collisions were even
understood as a pattern). That entry and this one cover the same ground; when that branch
merges, keep one of the two — this one additionally has the joint-accountability framing and the
refusal-list/story-template wiring, so folding D-026's wording into this entry (or vice versa)
is preferable to keeping both. **Also note:** this branch was created before `D-028` (the
cross-branch numbering check this entry's own reasoning refers to) had merged, so `D-028` won't
literally appear in this file until that PR lands too — the reference above is to the practice,
not a broken link.

**D-031 · Changing the frozen contract needs both other members' approval, at a sprint boundary.** (2026-09-13)
`CONTRIBUTING.md` states the rule for changing `contracts/openapi.yaml` after v1: approval from
both other team members — which, with the author, is all three signed off — merged only at a
sprint boundary. This is a written rule, not a branch-protection setting: `main` still requires
one approval repo-wide, left alone rather than raised project-wide to cover one directory.
*Why:* F-03's third acceptance criterion said the contract needs "all three approvals," but
GitHub cannot count the PR author's own approval — the author is barred from approving their own
PR — so on a three-person team the mechanical ceiling is two. `docs/sprint-plan.md` §7 already
says "two approvals" for exactly this reason. This entry reconciles the two: they were never in
tension, "all three agree" and "two reviewer approvals" describe the same outcome once GitHub's
approval-counting limit is accounted for. Recorded so nobody re-opens this as a contradiction
between the story and the sprint plan.
*Checked against D-028 at write time:* D-031 and D-032 were free on every open branch, `main`
included, as of 2026-09-13 — thirteen branches checked, highest claimed anywhere was D-030.

*Timing exception record (2026-11-16):* R-34 / PR #335 was merged before the Dec 2 sprint boundary
after the team explicitly reviewed the early-boundary exception. C-16 / PR #346 is proposed under
that same exception because it is the buyer UI for R-34 and adds only the server-side `parseSpec`
route needed to land A-03 safely. C-16 still must receive both other members' approvals on its
final head before merge; this note records the exception, not an approval.

*Timing exception record (2026-11-18, I-10 / PR #385):* @mbj1994 explicitly requested an
early-boundary merge because the capstone schedule no longer has room to hold this additive
contract change until Dec 2. This exception waives **only the sprint-boundary timing** for
PR #385. It does **not** waive D-031's substantive review requirement: both other team members
must still approve the final head, all required CI must be green, and any later code change
invalidates those approvals in the normal way. The exception changes no runtime behavior or
contract semantics; it only allows the already-reviewed I-10 contract addition to merge as soon
as the final-head review gates are satisfied.

*Proposed timing exception (2026-11-26, A-15 / PR #431):* @mbj1994 requests an early-boundary
merge to allow time for public expo deployment and validation before Dec 5. A-15 adds the
read-only agent-message route in v1.9 and has passed the Gemini-enabled iPhone acceptance
test on `894e904`. This proposal waives only timing (including the named feature-freeze
exception) **if both other members explicitly agree**, with both approving the final head
and required CI green. Until then, Dec 2 remains the merge boundary. It does not authorize
AWS public wiring or change D-072/O-005; those are separate C-21 decisions.

*Outcome (2026-11-26):* #431 merged as `3ec95d1` on both approvals of `866e0f7` and four
green CI jobs. Both explicitly accepted the timing exception before merge: [Tabeen's review](https://github.com/proofshape/proofshape/pull/431#pullrequestreview-6078072130)
and [Dalwalyk's direct agreement](https://github.com/proofshape/proofshape/pull/431#issuecomment-7209096486). The exception is limited to A-15's timing, not public hosting.

*Proposed named M5 feature-freeze / D-031 timing exception (2026-11-28, C-21 deployment safeguards):* @mbj1994 requests permission to implement only the mandatory expo-only controls required by the agreed D-072 amendment before the Dec 2 boundary. Service scope: atomic single active session and single reconstruction, duplicate Finish handling, bounded expiry, finite persistent window/session/attempt/upload/agent budgets, and fail-closed configuration; ingress scope: request/body limits, token expiry/revocation, private buyer routes and bounded model access. Any new busy/limit status or response must be documented in the frozen contract and tested with the capture client. The proposed exception waives only feature-freeze and (if needed) early sprint-boundary timing for this narrow safety work; it requires both other members' explicit agreement before implementation proceeds, both approvals of the final contract-changing head and all CI green before merge. No behavior-changing commits during M7 Dec 3–4. Target code landing by Dec 2, with staged evidence before Dec 5; if this cannot be met, keep Pages fail-closed and use the M2/recording fallback. This proposal is not an approved exception and does not authorize AWS public wiring. #456 interim behavior must be separately agreed; no change to verdict semantics is authorized here.

**D-032 · Contract v1 freezes Tier 1 in full; the verdict is an envelope only.** (2026-09-13)
`contracts/openapi.yaml` v1 specifies session creation, frame upload, session finish and the
reconstruction result completely — real stories (R-02, R-04, R-08, R-09, R-10, R-13) already
define those fields. The verdict result freezes only the envelope the existing decisions already
settle: the four verdict values (D-005's hard rule needs exactly these), per-region provenance,
and reason codes. Tolerance-table internals, `k` and `σ_floor` are marked
`x-proofshape-extends-at` in the schema rather than invented.
*Why:* Phase 3 (inspection) is deliberately titles-only in `stories/README.md` — "we elaborate
one sprint ahead... because most of these would be wrong if written in September." Freezing
tolerance-table shapes now would mean designing I-01 through I-10's data model before any of
those stories exist, and would violate the "no promised numbers" rule by giving `k` and
`σ_floor` a schema presence before the October calibration study measures them. The API is
versioned by the `/v1` path prefix specifically so a v2 can be introduced alongside this one,
once inspection is designed, rather than requiring this frozen file to be reopened.
*What this leaves as future work:* whoever picks up I-01 onwards defines the tolerance-table
schema and requests the D-031 approval to add it — this decision does not pre-approve any
particular shape for it.

**D-033 · `AGENTS_START_HERE.md` is the entry point; actual-hours must be measured, never copied from the estimate.** (2026-09-14)
Added `AGENTS_START_HERE.md` at the repo root as the literal first file to open, every session —
a numbered order of operations that points at the file governing each step rather than
restating any of them. `CLAUDE.md` (auto-loaded at the start of every Claude Code session in
this repo) now sends the reader there before `AGENTS.md`; `README.md`'s front door does the
same for a human or another assistant. Also closes a real gap `AGENTS.md`'s definition of done
already covers in spirit but not in words: `stories/F-01.md`'s completion record has sat with
its actual-hours field as the unfilled `<n>` placeholder since 2026-09-11, and nothing said
in writing that copying the *estimate* into that slot would be worse than leaving it unfilled.
`AGENTS.md` now says so explicitly, in both the definition of done and the refusal list.
*Why:* a startup file only works if something forces it to be opened first — a good checklist
nobody's pointed at is no better than no checklist. Wiring `CLAUDE.md`'s auto-loaded content to
name it is what actually makes this session-start-time, not just a file that exists. On the
hours question: the actual-hours field exists specifically so estimates get less wrong over
time (`stories/README.md`'s own words); a completion record with the estimate silently
duplicated into the actual slot is visually indistinguishable from one that was really measured,
which quietly defeats that mechanism while looking complete.
*Checked against D-028 at write time:* D-033 was free on every open branch as of 2026-09-14 —
fourteen branches checked, highest claimed anywhere was D-032 (on the unmerged
`foundations/F-03-interface-contract-v1`).
*Restored 2026-09-17:* this entry merged to `main` via PR #14 on 2026-09-14, then was silently
dropped — not reverted by any commit, just never carried forward — by a later two-parent merge
(`493164b`, "Merge branch 'main' into foundations/F-03-interface-contract-v1") that combined
this branch's tip with the F-03 branch's tip. Both sides had independently appended different
new decisions (this one; D-031/D-032) at the same point in the file, immediately before the
"Open" section — a textbook same-location conflict — and the merge resolved it by keeping only
the F-03 side's addition instead of combining both, with no conflict markers left behind to
flag it. `mergeable: MERGEABLE` on the resulting PR never meant the content was complete; see
the new entry on this exact failure mode below, D-035.

**D-034 · ChArUco golden-capture board: `DICT_5X5_250`, 8×6 squares at 20 mm, 15 mm markers.** (2026-09-17)
Board generated with [calib.io's Camera Calibration Pattern Generator](https://calib.io/pages/camera-calibration-pattern-generator)
(free for educational use; picked over generating directly via `cv2.aruco` for print precision —
it targets exact physical dimensions and explicitly warns against printer-driver rescaling, the
same risk this decision's margin reasoning is built around), exported to PDF and printed at 100%
scale — never "fit to page." Physical pattern size 160 mm × 120 mm, comfortably inside both A4
and Letter with wide margins (~25–28 mm sides, ~60–88 mm top/bottom), leaving room for the
per-PO QR code and orientation arrow the proposal's design already reserves margin space for.
35 interior corners ((8−1)×(6−1)) for a stable pose/intrinsics solve even with part of the board
occluded by a part, per R-02's own acceptance criterion. Marker size is 0.75× the square size
(15 mm in a 20 mm square), a standard detection margin. ~24 markers needed, well inside the
250-ID dictionary.
*Why:* R-02 (board detection) and R-03 (camera intrinsics from the board) both need to agree
with F-06 on these exact parameters, and nothing had fixed them yet. `DICT_5X5_250` is the most
widely documented ChArUco choice in OpenCV's own tutorials, which matters more than an
optimality argument for a team building this detector from scratch. The margin sizing follows
directly from this project's own scale-integrity design — the proposal already uses "the sheet
outline" (the paper's physical edge) as one of three independent scale checks, which only works
if there's a clean, measurable margin between the pattern and the paper edge in the first place.
*Not yet decided:* whether/when the per-PO QR code and orientation arrow actually get added to
the printed sheet — margin space is reserved for them, but F-06's golden capture set does not
need them (there is no real PO to bind to yet).
*Amended 2026-09-17:* generating the actual print file surfaced a parameter this entry originally
missed — calib.io's "ChArUco Legacy" toggle, which selects OpenCV's older pre-4.6 marker-to-
square layout versus the current default. **Left unchecked (non-legacy),** matching a fresh
build against OpenCV ≥4.7 with no old boards to stay compatible with; R-02/R-03's code must
construct its `cv2.aruco.CharucoBoard` the same way, since legacy and non-legacy boards can fail
to detect against the wrong mode's detector even with dictionary and geometry both correct. The
final print file is committed at `fixtures/charuco_board.pdf` (an exception to fixtures/ normally
holding nothing but a download script — this is the calibration target itself, not captured
data, and small enough to version directly) so the exact parameters, including this one, never
have to be re-derived from a third-party tool's UI.
*Corrected 2026-09-25 (R-02):* the print choice above stands — the board was generated with
calib.io's Legacy box unchecked, and the golden capture was shot on that print. **What was wrong
is the inference about OpenCV:** that print is the layout OpenCV builds with
`setLegacyPattern(True)`, not `False`. Evidence: rasterising the committed
`fixtures/charuco_board.pdf` and detecting it gives 35/35 corners with `True` and 0/35 with
`False` (all 24 markers found either way — the wrong flag only breaks corner interpolation); on
the real `s-01` golden frames the same check gave 26/26 frames posed with `True` and 0/26 with
`False`. The failure mode this amendment warned about — the right dictionary and geometry, the
wrong layout, nothing detected — is exactly what happened; only the mapping between calib.io's
checkbox and OpenCV's flag was backwards. R-02/R-03 code therefore uses `setLegacyPattern(True)`
(`recon/board_pose.py::make_board`), and `tests/test_board_pose.py` now checks the code's board
against the committed PDF itself (all 35 corners, and a 20 mm pitch measured from the PDF's
point units), so the code can't drift from the paper again unnoticed. Marked as a correction
rather than a new decision because nothing about the board or the print changes. Agreed by
@TabeenRaoof while working R-02.

**D-035 · A two-parent merge can silently keep only one side's independent addition, with no conflict markers.** (2026-09-17)
Two branches each appended a different new decision at the same location in `docs/decisions.md`
(immediately before the "Open" section) without editing any of the same lines each other had
already written. Git's merge did not treat this as a conflict — nothing overlapped byte-for-byte
— and silently kept only one side's addition. `mergeable: MERGEABLE` on the resulting pull
request never reflected this; the loss surfaced only when a routine cross-branch decision-number
check (`D-028`) computed the true maximum decision number on `main` and found it lower than a
number known to have been merged already.
*Why:* this is the same class of defect the F-02 corruption already demonstrated for a story
file's `State:`/`Owner:` lines (see the 2026-09-14 progress-log entry) — a clean two-parent merge
proves the absence of conflict *markers*, not the presence of all intended *content* — but this
instance shows it is not limited to two sides editing the *same* lines. Two sides *appending
different new content at the same insertion point* can trigger the identical silent-drop
behavior. *Whenever a file is structured as an append-only log (a decisions file, a changelog),
treat a merge that touches it as unverified until someone reads the result and confirms every
independently-added entry from both sides survived — not just that the file merged cleanly.*


**D-036 · Lightning AI is the shared remote GPU platform; Teamspace Drive holds shared large artifacts.** (2026-09-17)
F-05 moves the remote-GPU path from RunPod to Lightning AI. Day-to-day local development remains
on Apple Silicon per D-010, while NVIDIA-only reconstruction work uses the shared Lightning
Teamspace/Studio. Large assets that must survive Studio recreation — model weights, checkpoints
and golden-capture data — live outside git in the Teamspace Drive (or an attached external object
store later if capacity requires it), not only in one Studio's home directory. Studio-local files
and installed packages may use Lightning's native Studio persistence, but they are not the sole
copy of shared project data.

F-07's "pod" therefore means the shared Lightning GPU Studio for reproducible remote environment
setup. R-15 deploys the reconstruction service through Lightning's deployment/public-endpoint path
and must still prove that the resulting service answers over HTTPS/TLS; this decision does not
waive that acceptance criterion. RunPod remains an emergency paid fallback if Lightning capacity,
quotas, or deployment behavior blocks the project.

*Why:* the RunPod network-volume path required a payment method before the team could even finish
F-05, while Lightning allowed all three members to access the same T4 workspace and complete the
GPU smoke test without that upfront billing blocker. The platform choice must preserve the
original engineering intent, not merely rename it: shared durable data, reproducible GPU access,
and a secure deployable endpoint. Lightning documents a Teamspace Drive shared across Studios,
persistent Studio environments/files across sleep, and deployment options with TLS-secured
communication. Those capabilities cover the roles that the original RunPod volume/proxy design
was meant to provide, while keeping RunPod available as fallback rather than deleting it.

*Checked against D-028 at write time:* every open branch visible in the repository was checked
before assigning this number. The highest claimed decision found was D-035, so D-036 was the
first free number.


**D-037 · A claim puts the person's GitHub handle on the story file *and* the backlog index, and the checker enforces it.** (2026-09-26)
The backlog index (`stories/README.md`) gains an **Owner** column next to **State**. Claiming a
story means setting `State: Claimed` and the owner in **both** the story file and its index row,
written identically, in one commit, before any code. The owner is always the person who answers
for the work, as an `@github-handle` (several: `@a; @b`). **When an AI assistant makes the
claim, it writes the handle of the person it is working for, never its own or its tool's
name**; it asks if it can't tell whose handle that is. `scripts/check_story_states.py` now
reports: an index owner that differs from the story file's; a Claimed, In review or Done story
with no owner; a Blocked or Ready story that has one; an owner that isn't an `@github-handle`;
an AI assistant as owner; and any index row it can't parse. Before this, such a row was silently
skipped, so it dropped out of every check. Like the Blocked → Ready cascade (D-027), it only
reports owner problems and never writes an owner itself.
*Why:* until now a claim lived only in the story file, while the index everyone scans to pick
work showed just a state. "Claimed" said *that* someone had a story, not *who*, so finding out
meant opening every file. Agents made this worse: an assistant told to "claim R-03" had no
written rule about whose name to use, so a claim under the assistant's name, or under no name,
was one ambiguous instruction away. Following D-027's reasoning, a rule that lives only in prose
is kept by memory, and memory is what has failed here repeatedly (F-01's state twice, R-02's
state at merge). So the rule is written into `stories/README.md` step 2, `AGENTS.md` step 5, the
refusal list, `AGENTS_START_HERE.md`, `README.md`, the story template and the PR template, and
the script checks it on every run.
*Not decided here:* whether the checker should confirm that a handle is a real member of the
`proofshape` organisation. That needs network access and a token, and the script deliberately
runs offline. R-01's owner, `@yashidalwala`, passes the format check, but the matching GitHub
account appears to be `@dalwalyk`. Left for its owner to confirm rather than edited here.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-036, so D-037 was the first free number.

**D-038 · The `State: Done` commit ships inside the story's own pull request, before it merges — never as a follow-up.** (2026-09-28)
`AGENTS.md`'s definition of done previously said the state change happens "the moment a pull
request merges... in the same action" as the merge. That wording is retired: it describes
merging and updating state as one click, but GitHub's merge button cannot add a commit, so in
practice the state change either rode along in the PR (correct) or became a separate mental step
for whoever clicked merge (what kept failing). The rule is now sequential and mechanical: push a
commit to the pull request that sets `State: Done` in the story file, updates the matching index
row, and runs `check_story_states.py --fix`, with the completion record filled in — **pushed
*before* the approval the PR will merge on, not after**, so it is part of what gets reviewed, not
an addendum once review is finished. Only merge once that commit is in and approved, with
nothing pushed after it. Merging a pull request while its story still shows `In review` is not
allowed; an AI assistant finishing a PR pushes this commit itself, before asking for review,
rather than leaving it for whoever clicks merge. Instructions updated in `AGENTS.md` (definition
of done and the refusal list), `AGENTS_START_HERE.md`, `stories/README.md` step 6, `README.md`,
and the PR template.
*Why:* this exact step — set `State: Done` at merge — has now been missed on three consecutive
merges: R-02 (PR #29, closed out separately in #30), R-01 (PR #31, closed out in #34), and R-03
(PR #33, closed out in the same #34). Each time the fix was a whole extra pull request, and R-04
— the single bottleneck story the sprint plan calls out by name — sat `Blocked` between R-01's
merge and its close-out even though its real dependency was already satisfied. D-025 already put
this checklist item in front of every PR and D-027 made the cascade itself mechanical; neither
fixed the failure, because both still described the state change as something that happens *at*
or *after* merge, which is exactly the moment attention has moved on to the next thing. Moving it
to *before* merge — a required commit on the PR, not a separate action after it — is the same
fix D-037 applied to claiming: don't rely on someone remembering a step at the moment they're
least likely to remember it, make the artifact incomplete without it.
*Amended before this ever reached `main`:* the first draft of this entry said to push the state
commit "once it's approved... then merge." @dalwalyk caught in review that this cannot work —
`main`'s branch protection dismisses a stale approval on every new commit (D-013), so a commit
pushed after approval always needs a second approval round, which is exactly the two-event
problem this decision exists to remove. Fixed by reordering: the state commit is pushed *before*
the approval that will actually be used to merge, as part of the PR's normal content, not after
it. Left as an amendment rather than a silent rewrite so the reasoning that caught it isn't lost.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-037, so D-038 was the first free number.

**D-039 · R-05's three scale sources are compared as ratios to the nominal board pitch.** (2026-09-29)
D-007 states the printed board pitch, the caliper reading, and the CAD registration residual must
agree to within about 2%, but they start out as different kinds of quantities: the board pitch and
the caliper reading are both lengths in millimetres, while the CAD registration residual is
already a fractional scale error, not a length. R-05 (`recon/scale_agreement.py`) converts all
three to a scale ratio relative to the nominal board pitch before comparing them: the board pitch
is always the anchor at ratio 1.0 (it is the assumption the whole reconstruction is built on, not
an independent measurement of itself), the caliper ratio is `caliper_reading_mm / board_pitch_mm`,
and the CAD ratio is `1.0 + cad_registration_residual`. Any two of the ratios that are present and
differ by more than the threshold (default ~2%, configurable) flag the session. Board pitch alone
is rejected — at least one of the caliper reading or the CAD residual must also be supplied,
matching `minItems: 2` on `sources_compared` in the `ScaleAgreement` schema.
*Why:* without a shared unit, "any two disagreeing by more than 2%" is not well-defined between a
length and a fractional error. Ratios relative to the same anchor make every pairwise comparison
meaningful regardless of which two sources are actually present on a given session.
*Note:* the CAD registration residual is accepted as a plain optional float parameter. CAD
registration itself (`inspect/`) is Tier 2 and not built yet (`docs/manual.md` section 7 marks the
check "Planned"); R-05 does not depend on it or stub it out, it only defines the shape the input
takes once that residual exists.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-038, so D-039 was the first free number.
*Amended 2026-11-19 (R-41, #181): the CAD ratio is `1 / (1 + cad_registration_residual)`, not
`1.0 + cad_registration_residual`.*
- The text above is left as written. The ratio it gives for the CAD source points the wrong way.
  Every ratio is meant to estimate the same thing, true printed pitch ÷ nominal pitch, and the
  caliper ratio does.
- The reconstruction is scaled assuming the nominal pitch, so a page printed small makes the
  model come out *large*: model ÷ CAD = nominal ÷ true. The residual is model ÷ CAD − 1, so true
  ÷ nominal is `1 / (1 + r)`.
- With `1 + r`, #181's two cases went wrong:
  - a 98.8% print (caliper 19.76 mm, r = +0.012) was flagged, the sources 2.4% apart;
  - caliper 20.3 mm with r = +0.015, which contradict each other, showed no gap.
  Corrected, they are 0.01% apart (not flagged) and 3.0% apart (flagged).
- The comparison rule, the ~2% threshold and the board-pitch anchor are unchanged.
- The contract's `ScaleAgreement` exposes only `sources_compared` and `flagged`, not the ratios,
  so `contracts/openapi.yaml` is unchanged and there is no D-031 round.
- Agreed by the team through both approvals of PR #401, as R-41's first criterion requires.

**D-040 · `capture/`'s npm project is Vite + vanilla TypeScript + Vitest, local to `capture/`,
on Node 24.** (2026-09-29)
C-01 is the first real code under `capture/`; nothing before it had picked a build tool, a test
runner, or even where the manifest should live. The npm project (`package.json`,
`node_modules`, configs) lives inside `capture/`, not at the repository root — matching
`capture/README.md`'s existing statement that "the npm project ... arrive[s] with the capture
stories" — so `.github/workflows/typescript-ci.yml` now detects `capture/package.json` and runs
with `working-directory: capture`, instead of the placeholder root-level detection it shipped
with at F-04. No UI framework is chosen here; that choice is left to C-04 (the app shell), since
C-01 only needs a file input and three number inputs. `docs/sprint-plan.md`'s CI table already
named Vitest as the intended TypeScript test runner, so that part was already settled — this
decision is about where the project lives and what else surrounds Vitest (Vite as the bundler,
plain TypeScript, ESLint's `strictTypeChecked`, Prettier).
*Why:* Vitest 5 requires Node `^22.12 || ^24 || >=26`; the CI workflow's Node 20 cannot run it,
so `typescript-ci.yml` moves to Node 24 (current LTS) in the same pull request that first makes
the `typescript` job actually execute something.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-039, so D-040 was the first free number.

**D-041 · `uploadFrame`'s `gyro` field travels as a JSON-encoded multipart part.** (2026-09-29)
`contracts/openapi.yaml`'s `UploadFrameRequest` schema has no `encoding:` block for the `gyro`
property, so OpenAPI's default for an object-typed property inside `multipart/form-data` applies:
it is serialized as its own part with `Content-Type: application/json`, not spread across
multiple form fields and not embedded inside the `frame` part. C-01's client
(`capture/src/api.ts`) builds it as `form.set("gyro", new Blob([JSON.stringify(gyro)], { type:
"application/json" }))`; the `FormData` spec then gives that blob part a synthesized filename
("blob"), which is what makes it arrive as a `File` on the receiving end rather than a plain
string field.
*Why:* recorded so R-14 (the real reconstruction endpoint, `Blocked`) parses `gyro` the same way
the client actually sends it, rather than guessing from the JSON-only example in
`contracts/examples/uploadFrame.request.json`, which — being JSON itself — cannot represent a
multipart request's part boundaries.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-040 (this pull request's own D-040, above), so D-041 was the
first free number.

**D-042 · The deployed reconstruction service is published on every merge, started by hand,
token-gated, on demand, and never more than one replica.** (2026-10-05)
R-15 splits D-014's "deployment runs only from `main`, on push" into two steps. Every push to
`main` that can change the image builds it, smoke-tests the container, and publishes it to GHCR
(`.github/workflows/recon-image.yml`). That step costs no GPU. Starting the service is a separate
manual workflow (`deploy-recon.yml`), which runs only on `main`. It deploys the image by digest,
never by a moving tag, to one Lightning T4 with bearer-token auth and a four-hour
`--max-runtime` cap. The service is started for testing, demos and sprint boundaries, then stopped.
Callers present the token; the phone app cannot hold a secret, so browser-facing access is
decided by whichever story first connects capture to the deployed service, not here.
*Why:* deploying on every push would start a paid T4 on every merge to `recon/`. It would also
restart the service mid-session, losing work in progress. Without auth, R-14's default accepts
any non-empty order code, so anyone holding the URL could spend our GPU credits. Gating by
construction is unchanged: `main` is still unreachable except through an approved pull request,
and the deploy job refuses to run against any other ref. **One replica, one uvicorn worker, is a
correctness constraint, not a cost choice:** R-14's `SessionStore` keeps sessions on one
container's local disk behind an in-process lock. A second replica or worker would answer
`session_not_found` for sessions the other created. Lifting that needs shared session storage,
which is a separate story.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-041, so D-042 was the first free number.

**D-043 · Story files are organised into one subfolder per lane letter.** (2026-10-09)
`stories/` had grown to 39 files in one flat directory (7 F, 19 R, 13 C) with more lanes (I, G,
A, X) still to come. Files now live at `stories/<lane-letter>/<ID>.md` (e.g. `stories/F/F-01.md`,
`stories/C/C-09.md`) instead of directly under `stories/`. This does not relitigate D-023 (one
file per story, index keeping one row each) — it only changes where those files sit.
`stories/README.md`'s own index links are updated to point at the new paths, and
`scripts/check_story_states.py` now resolves each story's file from whatever path the index
actually links to, rather than assuming `<ID>.md` directly under `stories/` — so the checker
does not silently break the next time the layout changes. No story file links to another story
file by markdown path (only the index does), so that was the only link surface to fix; prose
mentions of the old flat paths in `docs/progress-log.md` and code comments are left as-is,
consistent with the progress log's own append-only, never-rewritten history.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-042, so D-043 was the first free number.

**D-044 · R-06's height cut is measured from the reconstructed board surface, not R-04's z=0
assumption; R-04 itself is unchanged.** (2026-10-11)
R-17 measured the real board sitting 1.6-5.4 mm below z=0 after R-04's alignment, with tilt up
to 0.9°, so R-06's "2 mm above z=0" cut removed 3.6-7.4 mm of every part's base (a quarter of
s-04's 30 mm height). R-21's story notes left the owner a choice: fix it at the source (teach
R-04 to land the board on z=0) or measure it downstream (fit the real board plane in R-06 and
cut relative to that). Chosen: measure it in R-06, via a new `measure_board_surface` in
`recon/part_segmentation.py`. R-04 is left alone, for two reasons. First, R-22 (owned separately,
in progress) is investigating a different R-04/R-01 scale discrepancy at the same time; changing
R-04's alignment now would move the ground under that measurement while it's being taken.
Second, the plane fit's own residual noise is what the height threshold needs anyway (see
below), so R-06 has to do this measurement regardless of what R-04 does.

The height threshold itself is no longer a fixed 2 mm: R-17 also found VGGT reconstructing a
weak second board layer 4-6 mm above the real board on two of the five golden objects, which a
fixed margin moved down to the real board would let through. `measure_board_surface` instead
histograms point density above the fitted plane and sets the threshold to the top of the
highest dense bin (never below a 2 mm floor), so a noisier or thicker board layer gets a taller
cut automatically. `recon/tsdf_fusion.py`'s `fuse_run` fits the same surface from its own
valid-depth pixels and uses it for both the mask and the voxel grid's z bounds, so the fused
mesh (and so the deployed service, which calls `fuse_run` directly) keeps the same base R-06
now keeps.

Real-data rerun on the golden set (offset / tilt / threshold, measured vs. R-17's old cut):

| | s-01 | s-02 | s-03 | s-04 | s-05 |
|---|---|---|---|---|---|
| Offset (mm) | 1.9 | 0.9 | 3.2 | 5.4 | 3.2 |
| Tilt (deg) | 0.38 | 0.53 | 0.23 | 0.78 | 0.47 |
| New threshold (mm) | 6.0 | 4.5 | 3.5 | 2.5 | 3.5 |
| Old cut above real board (mm, R-17) | 4.2 | 3.6 | 4.8 | 7.4 | 5.3 |

*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-043, so D-044 was the first free number.

**D-045 · Default confidence threshold is `1.0001`, chosen to exclude only VGGT's exact
confidence floor.** (2026-10-11)
R-17 found 11.5-29.3% of segmented points on the golden set are stray, and that almost all of
them sit at VGGT's confidence floor of 1.0 (R-01's own note: "VGGT's depth confidence bottoms
out at 1.0"). R-20's committed sweep (`recon/confidence_sweep.py`, replacing R-17's one-off
script) measured stray-point fraction and part voxel coverage at a grid of thresholds on all
five real golden-set runs; the full grid is in `stories/R/R-20.md`'s notes. It reproduced R-17's
own numbers as a cross-check first: s-04's baseline stray fraction (29.3%) matches exactly, and
R-17's diagnostic 1.5 cut reproduces R-17's reported 1.1-2.3% band.

The measurement's result was not the one expected going in. Almost all of the achievable
stray-fraction reduction is already captured the instant the threshold clears the *exact* floor
value -- the median pixel confidence is 1.0 on every object, and 50-73% of pixels sit exactly
there. Pushing the threshold any higher past that buys negligible further stray-fraction
reduction while steadily costing part coverage, until a much higher value (~3-5, object-
dependent) where fusion starts fragmenting badly -- R-17's own warning against overshooting:
at confidence >= 5, s-05 kept only 21% of its points and its walls became too sparse to measure.
Baseline vs the chosen value vs R-17's informal 1.5 diagnostic, stray fraction / part voxel
coverage:

| | s-01 | s-02 | s-03 | s-04 | s-05 |
|---|---|---|---|---|---|
| baseline (0.0) | 19.2% / 100% | 18.7% / 100% | 11.4% / 100% | 29.3% / 100% | 17.7% / 100% |
| chosen (1.0001) | 2.5% / 88.2% | 2.5% / 96.6% | 1.8% / 93.5% | 2.0% / 99.8% | 2.5% / 99.1% |
| R-17's diagnostic (1.5) | 2.3% / 68.4% | 1.9% / 75.3% | 1.0% / 86.7% | 1.8% / 96.2% | 1.7% / 92.0% |

1.0001 reaches nearly the same stray-fraction cleanup as 1.5 while preserving meaningfully more
of the part on every object, most visibly on s-01 (88.2% vs 68.4%). s-01 and s-02's baseline
cluster is itself contaminated by R-17's "weaker second board layer" (its baseline x/y extent is
exactly 160x120mm, the board pattern's own size, not the padlock's), so their coverage numbers
are measured against a cluster that is partly that spurious layer, not purely the part -- the
true coverage cost on those two is likely lower than the table shows.

`recon.vggt_runner.DEFAULT_MIN_CONFIDENCE = 1.0001` and the CLI default change with this
decision. `recon.reconstruction_runner`'s dispatcher leaves MASt3R and COLMAP at `0.0`: MASt3R's
confidence is a different, unmeasured scale, and COLMAP's is a binary validity mask, not a
learned confidence, and already refuses any nonzero threshold.

*Why not a simpler round number like 1.5 or 2.0:* the sweep showed those cost real part coverage
for no further stray-fraction benefit; the knee sits essentially at the floor itself, not
partway up the confidence scale.

*Checked against D-028 at write time:* every branch on `origin` was fetched and checked.
`recon/R-21-board-surface-height-cut` (PR #125, open at the time) already held D-044 for an
unrelated decision, so D-045 is the next number free everywhere, not D-044.

**D-046 · `requestCameraPermission` hands back a live `MediaStream`; the caller owns stopping
it.** (2026-10-15)
C-05 changed `requestCameraPermission` (`capture/src/camera.ts`) to stop doing what C-02's
version did — requesting the camera, proving permission, then immediately stopping every track —
and instead hand the granted `MediaStream` back alive, so a caller can keep it running for a real
session. That shifts an obligation onto every caller: nothing stops the stream automatically
anymore, so whoever holds it has to release it on every path that's done with it, not just the
one happy path. `capture/src/shell.ts`'s `releaseCamera()` is the reference implementation —
called before acquiring a new stream (so a second `Start` can't overwrite a live one without
stopping it first), when a granted stream turns out to be unusable (`cameraPreview.play()`
rejecting), and on definitive teardown (a confirmed-successful `finishSession`). Any future caller
of `requestCameraPermission` — C-09's capture loop is the next one — needs the same discipline:
hold the stream only as long as it's wired to something live, and release it on every exit path,
not just success.
*Why:* TabeenRaoof's review of PR #134 (C-05) caught three separate camera-stays-on leaks that
all trace to this one unwritten rule — a second `Start` click overwriting `state.cameraStream`
without stopping the first, a `play()` rejection leaving a granted-but-unusable stream running
with no way to release it, and a successful-finish teardown that stopped the stream's tracks but
left `srcObject` and `cameraGranted` stale. Three independent bugs from the same missing
invariant is exactly the pattern D-025/D-027/D-038 already exist to stop recurring in different
forms — the fix here is writing the rule down where the next caller (C-09) will find it, not just
patching the three call sites.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-045 (on `recon/R-20-confidence-in-fusion`, not yet merged), so
D-046 was the first free number.

**D-047 · Open3D is a pinned `requirements.txt` dependency.** (2026-10-15)
`open3d==0.18.0` is now in `requirements.txt`, the CPU/laptop-and-CI set, so CI, laptops and the
recon image all install it. C-08's next-view scoring uses Open3D's `RaycastingScene`, which is
what the proposal's pinned stack names for "visibility and next view". `recon/next_view.py`
imports Open3D at module level, as R-08 does with its real dependencies. R-07's Poisson fallback
keeps its lazy import, which still works.
*Why:* C-08's story says outright that tests skipping in CI don't count toward the definition of
done, and an optional Open3D is precisely what makes them skip. It is CPU-only use, and
`requirements.txt` exists for CPU dependencies. The separate requirements files (GPU, COLMAP)
hold things that must *not* be installed on CPU, macOS or CI, which is the opposite case.
0.18.0 is the version verified on macOS ARM64 with numpy 1.26.4 (VGGT needs numpy<2):
`RaycastingScene` works there, and `pip check` is clean. R-20's macOS crash is inside Open3D's
Poisson reconstruction, not its raycaster.
*Cost, accepted:* the Linux wheel is ~400 MB and pulls dash, flask, pandas and scikit-learn, so CI
installs are slower and the recon image is bigger. Two side effects: R-07's Poisson success-path
test now runs in CI instead of skipping, and R-07's "Open3D not installed" test now fakes the
missing import rather than skipping whenever Open3D is present.
*Alternatives considered:* a separate `requirements-open3d.txt` installed by CI and the bootstrap
script but not the image. It works, but it's one more file to keep in sync, for an image size
the service will likely need anyway once rescan guidance runs there. `open3d-cpu` (~100 MB) only
ships Linux wheels, so it would need platform markers and two package names for one import. A
pure-numpy raycaster would need its own BVH or z-buffer to be fast enough on golden-size meshes.
That doesn't fit a 4-hour story, and it departs from the pinned stack.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-046 (on `main` and every open branch), so D-047 was the first
free number.

**D-048 · C-13 connects `capture/` to the deployed service with a wildcard-origin CORS policy
and the bearer token embedded in the client build; the order code is the real access control.**
(2026-10-15)
D-042 deliberately deferred this: "the phone app cannot hold a secret, so browser-facing access
is decided by whichever story first connects capture to the deployed service, not here." Traced
concretely before deciding: Lightning's `--token-auth` (R-15, `scripts/deploy_recon.py`) gates
every request at the proxy, including a plain page load (R-15's manual check: POST without the
token → 401). That rules out serving `capture/`'s static files from the recon container itself
— a phone's top-level navigation can't attach an `Authorization` header before any JS runs, so
the page would never load — and it would tie the free static frontend's reachability to the
paid, on-demand GPU container's uptime.

So `capture/` is served from a separate origin (for C-13 itself, the existing `npm run
dev:device` LAN-HTTPS pattern C-02/C-03/C-09 already used for phone checks, pointed at the
deployed base URL instead of the stub; a permanent host like GitHub Pages, named in the original
proposal, is explicitly deferred to its own future story). `recon/service.py`'s `create_app` adds
`CORSMiddleware` with `allow_origins=["*"]` and `allow_credentials=False`. The bearer token is
resolved from a build-time `VITE_RECON_TOKEN` (`capture/src/config.ts`) and attached as
`Authorization: Bearer <token>` on every outgoing `fetch` (`capture/src/api.ts`) — visible to
anyone who opens dev tools on the page, not a real secret.

*Why the wildcard origin is deliberate, not an oversight:* CORS only restricts *browser* JS; a
non-browser caller (`curl`, `scripts/smoke_r14.py`) ignores it entirely. Once the token is
already public-in-the-bundle, restricting the allowed origin adds no real protection and would
otherwise have to track whatever LAN IP a tester's phone session happens to use that day. The
service's real access controls stay what they already were: Lightning's bearer token at the
proxy, and `create_session`'s check against `known_order_codes` — the order code is what
actually gates whether a session does real work, which is why it is named as "the access
control" in C-13's own acceptance criteria.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-047 (on `capture/C-08-next-view-scoring`, not yet merged), so
D-048 was the first free number.
*Superseded in part by D-049 (2026-10-15):* C-13 ended up not using Lightning, so this hosting
choice did not govern C-13's end-to-end check. The code it describes stays, unit-tested, for
whichever story next connects to Lightning. Two of its premises are open questions, not facts,
and are recorded as O-005: whether the browser's preflight gets past `--token-auth`, and the
order code as access control — the deployed `app = create_app()` passes no `known_order_codes`,
so it accepts any non-empty code.

**D-049 · C-13's end-to-end check runs against `recon.service` on the M2 Max, reached through the
dev server's `/v1` proxy; Lightning is out of C-13's scope.** (2026-10-15)
Agreed by the team on 2026-10-15, after C-13's real-phone check hit two walls on Lightning. The
service image only exists for code already on `main` (D-042), so the branch's own changes could
never be tested before merging. And the next start never got a ready replica (run `38838190937`,
no status reported for 30 minutes), with the teamspace's credits in doubt. D-010 already makes
the M2 Max the development machine, and R-17 ran the whole chain on it over Metal.

So for C-13, `recon.service` runs natively on the Mac — `uvicorn` bound to `127.0.0.1`, not in
Docker, which has no Metal access (D-012). `PROOFSHAPE_RECON_DEVICE=mps` selects Metal
(`recon/reconstruction_runner.py`'s `resolve_device`); unset stays `cuda`, so the container is
unchanged. The phone keeps loading `capture/` from `npm run dev:device` over HTTPS, and
`PROOFSHAPE_RECON_PROXY` makes that dev server forward `/v1` to the service instead of mounting
the contract stub (`capture/stub/dev-recon-target.ts`).

*Why a proxy rather than calling the service directly:* the page is HTTPS (Safari only allows the
camera in a secure context), so the browser blocks `http://<mac>:8000` as mixed content, and
serving the service over HTTPS too would mean a second self-signed certificate to accept on the
phone. Through the proxy every request is same-origin: no CORS, no token, one certificate. `xfwd`
makes the service's existing `public_model_url` return a `glb_url` on the dev server's own
origin, which the phone can load. The service itself listens only on `127.0.0.1`; the dev server
is the only way in, and it is on the LAN only while a check is running.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. The
highest decision anywhere was D-048 (on `capture/C-13-connect-deployed-service`, this branch), so
D-049 was the first free number.

**D-050 · When frames carry no EXIF focal length, the service calibrates the camera from the
board (R-03) and poses the frames with that.** (2026-10-15)
C-13's first two real-phone sessions failed with 0 board poses although the board was found in
every frame (16–18 markers each). The capture app takes each frame from the live camera preview
through a canvas, and a canvas JPEG has no EXIF, so R-02 had no focal length to pose with: every
frame was `intrinsics_unavailable`. The golden capture never exercised this, because it is
Camera-app photos with EXIF. `recon/service.py` now runs R-03's `calibrate_from_board` on the
corners R-02 already recorded, then R-02 again with that K for every frame, into
`board_pose_calibrated/`, with the fit recorded in `board_calibration.json`. On the first failed
session's own 19 frames this gave 0.20 px calibration RMS and 18 of 19 frames posed, and the full
pipeline then completed with a metric result.
*Why the board rather than another source:* the board is in every frame by design, R-03 already
calibrates from it with no initial guess, and the frozen contract has no field for the phone to
send a focal length (changing it is a D-031 contract change). Frames that do carry EXIF never take
this path. A calibration failure is reported by name, under the existing
`metric_alignment_failed` code, rather than as the misleading `insufficient_baseline` the phone
showed before.
*Checked against D-028 at write time:* D-049 on this branch was the highest decision anywhere, so
D-050 was the first free number.

**D-051 · Metric alignment is anchored on lifted ChArUco board geometry, not camera centres.** (2026-10-16)
R-23 replaces R-04's camera-centre similarity fit with a direct fit from reconstructed ChArUco
corner observations to the printed board's exact millimetre coordinates. The corners R-02
already detects are rescaled into R-01's processed pixel frame, lifted through R-01 depth and
camera intrinsics/extrinsics, and solved with the existing Umeyama `solve_similarity`. R-22's
board-scale diagnostic reuses the same lifting helper rather than carrying a second copy.

*Why:* R-22 measured every golden reconstruction 4–9% small and found the error tracked the focal
ratio between the board-pose and VGGT cameras. Camera-centre distance depends on the focal length
assumed by the pose source; the physical board dimensions do not. A synthetic regression test
makes the legacy centre fit recover a deliberately wrong 0.9 scale while the board anchor
recovers 1.0 from the same reconstruction. Fewer than 30 usable lifted corners is an explicit
error; there is no fallback to camera centres.

The `metric_alignment.json` transform keys and convention stay unchanged, so R-06, R-07 and
R-09 continue consuming the same scale/rotation/translation representation.

Three implementation constraints were made explicit during review:
- R-23 uses the exact resize/crop geometry recorded by VGGT in `run.json`. Legacy runs are
  accepted only when they are clearly uncropped landscape frames; portrait/ambiguous legacy
  runs are refused and must rerun R-01 rather than guessing a crop offset.
- Only board frames where R-02 wrote `pose_found = true` contribute lifted corners to the fit.
  A frame R-02 distrusted cannot silently affect metric scale.
- R-22's post-R-23 `measure_board_scale` is an acceptance measurement on the same board anchor,
  so it is expected to sit near 1 by construction. The separate legacy camera-centre diagnostic
  is retained to preserve the independent signal that exposed the original focal-length scale
  mechanism; CAD checks on s-04/s-05 provide a part-level cross-check.

The board anchor intentionally samples depth at the detected ChArUco corner locations without
applying R-20's global point-cloud confidence threshold. Those observations are the ruler used to
set scale, not a dense surface estimate; dropping them with a threshold chosen for cloud/fusion
would change the physical ruler opportunistically. Fit quality is therefore reported by residuals
instead of silently substituting the camera-centre fallback.

*Checked against D-028 at merge-sync time:* `main` has D-047 and D-052–D-053; open C-13
holds D-048–D-050. D-051 remains unique and is inserted here before D-052 for readability.

**D-052 · Planning work gets stories too, in a P lane; past work is recorded as it was.**
(2026-10-16)
A new lane, **P — Planning**, holds the work that belongs to no single story: the proposal and
the sprint plan, decisions and process rules, writing and splitting stories, keeping documents
such as `docs/manual.md` in step with `main`, audits and reconciliations across stories, and the
class reviews and reports. Its place is the planning documents (`docs/`, `submissions/`,
`stories/` and the process files at the root), so D-020 still holds: a lane is a place, and anyone
picks up a P story. Branch names use `planning/`. Tier is `—`, because the delivery tiers
(D-001) apply to product features, not to documents.
- **The boundary.** Anything done inside a story's own pull request stays in that story's hours:
  its claim, its `Done` state and completion record, its progress-log entry, and any follow-up
  stories it files. P takes only what no single story owns, plus work on someone else's story
  after its pull request merged (a late close-out, a reconciliation, a record correction),
  because that owner's actual hours never include it.
- **Past work** becomes `Done` stories, owned by the handles git shows did the work; teammates
  confirm, correct or remove their names in review. Where no estimate existed before the work,
  Est is `—`, never a number made up afterwards. `check_story_states.py` accepts `—` there, and
  nothing else that isn't `<number> h`. Actual hours stay `<n> h actual` until the owner gives a
  real figure (D-033), and a figure reconstructed from memory says so. A co-owned story records
  total person-hours, with each person's share in its notes where known. Work pushed straight
  to `main` before branch protection existed (root commit `88d4ad6`) had no pull request. Its
  record says so, and the pull request that adds the story is its first review.
- **Claims that predate the lane** (P-20, P-21, P-22) land with it. They could not reach `main`
  before the lane existed there (D-037).
- **Definition of done for P.** Merged through a pull request and approved by one other member,
  as always. A document can't be unit-tested, so its written check is the reviewer reading it
  against the story's acceptance criteria. Code inside a P story keeps the normal rules: tests
  written alongside it (D-029), and a run on a second member's machine.
- **Budget.** Class review and report stories count against the sprint plan's 18 h `Reviews`
  row. Stand-ups and boundary calls are ceremony overhead, already inside the weekly hours, and
  get no story. Nothing else P covers had a budget line; recording it is how we find out what it
  costs.

*Why:* only code stories carried actual hours. Every hours total therefore left out the
proposal, the plan, the process rules, the backlog write-ups, the documents and the reviews, and
no estimate for that work could ever be checked. Recording it in pull request descriptions
instead would have kept it out of the index, out of the checker and out of the completion records
everyone already reads, so it uses the same story machinery as everything else.
*Not decided here:* whether time spent reviewing others' pull requests is recorded anywhere. The
sprint plan (§8) already counts review time inside each lane's estimates, and a review is not a
deliverable with one owner, so it gets no P story.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. D-047
(`capture/C-08-next-view-scoring`, #144), D-048–D-050 (`capture/C-13-connect-deployed-service`,
#146) and D-051 (`recon/R-23-board-scale-anchor`, #152) are held on open branches, so D-052 was
the first free number. Whichever of these merges after another will need its decisions
reconciled together, not one at a time.
*Rechecked 2026-10-17:* #144 has since merged, so D-047 now sits just above this entry.
D-048–D-050 (#146) and D-051 (#152) are still on open branches, and nothing else on `origin`
goes past D-047. When those two merge after this one, their entries land below D-052, out of
numeric order; that is expected, not a lost or duplicated number.

**D-053 · Inspection code is the package `inspection`, at `inspect/inspection/`; `inspect/` stays
a bare directory.** (2026-10-19)
Settles the import name D-030 left to I-01. The lane directory stays `inspect/` (D-020) with
**no** `__init__.py`. The importable package is `inspection`, living at `inspect/inspection/`,
and `pyproject.toml` replaces `[tool.setuptools.packages.find]` with an explicit
`packages = ["recon", "inspection"]` plus `[tool.setuptools.package-dir] inspection =
"inspect/inspection"`. Code imports it as `from inspection import registration`. I-01 implements
this and strengthens `tests/test_packaging.py` to prove it: the standard library's `inspect` still
resolves under `sysconfig`'s stdlib path, and `inspection.__file__` sits under
`inspect/inspection/`.
*Why:* two simpler layouts fail. An `inspect/__init__.py` at the repository root makes `inspect/`
a regular package, and `python -m pytest` (how CI runs) puts the repository root first on
`sys.path`, so `import inspect` inside pytest itself would get ours; a bare directory is only a
namespace package, which the import system tries last. And mapping `inspection` straight onto
`inspect/` needs that same `__init__.py`, while `packages.find` cannot discover a package under a
name different from its directory, hence the explicit list. Renaming the directory would reverse
part of D-020 and every document citing it; folding the code into `recon/` would make `recon/` the
whole backend, which the lane layout exists to prevent.
*Not decided here:* anything about the lane's modules beyond their package. Their names
(`synthetic`, `cad`, `registration`) are in I-01..I-05's story files.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked. D-048–D-050
(`capture/C-13-connect-deployed-service`, #146) and D-051 (`recon/R-23-board-scale-anchor`, #152)
are held on open branches and D-052 is on `main`, so D-053 was the first free number.

**D-054 · Orbit coverage is recomputed server-side; `check_frame` is `unavailable` until the
frame-gate result is actually reported.** (2026-10-23)
A-06's two phone-side tool sources (`capture/src/frame_gate.ts`, `capture/src/orbit.ts`) reach
the server two different ways. Orbit: every accepted frame's gyro reading is already persisted
at `<session_dir>/frames/frame_NNNN.gyro.json` by `SessionStore.add_frame`, so
`recon.agent_tools.coverage_report` replays `orbit.ts`'s `computeCoverage` logic over those files
directly — no contract change. Frame gate: a rejected frame's pixels and gyro are never
uploaded, so there is nothing to recompute server-side, and nothing has ever reported a
rejection to the server either — only a new contract field could carry that, which needs a
D-031 request at a sprint boundary (Oct 30 or Nov 13), deliberately not added here.
`recon.agent_tools.check_frame` is therefore `unavailable` for every call, the same honesty
`vlm_inspect` already applies to A-01 not existing yet.
*Rejected alternative, caught in review:* an earlier version of this decision had `check_frame`
answer `upload_frame`'s own server-side accept/reject outcome instead — a real signal, but a
different question than the one the acceptance criteria name ("`check_frame` over the gate
result"). @mbj1994 caught that this made the story's own criterion look satisfied while actually
implementing a different tool under the same name. Reverted; no `last_frame_event` state was
kept.
*Why:* A-06 was picked over A-11 specifically to avoid being gated on a D-031 sprint boundary.
Adding frame-gate telemetry now would reintroduce that same gate. Honestly returning
`unavailable` costs nothing and invents nothing; a real, gate-rejection-aware `check_frame` is
explicit future work once the agent (A-07) actually needs it and the team decides to spend a
D-031 slot on it.
*Checked against D-028 at write time:* every branch on `origin` was fetched and checked; nothing
past D-053 exists anywhere, so D-054 was the first free number.

**D-055 · A-01 samples asynchronous Gemini observations outside session.json.** (2026-10-26)
The implementation pins the stable Developer API model code `gemini-3.5-flash-lite` and
`google-genai==2.33.0`, never a `-latest` alias. Google's model documentation identifies
that exact model code as stable, image-input capable and structured-output capable:
https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite . The deprecation schedule
checked on 2026-10-26 announces **no shutdown date** for it:
https://ai.google.dev/gemini-api/docs/deprecations . Record each response's actual model
version and reported token counts; absent counts stay unknown, never zero-filled.

**Owner-confirmed setup (2026-10-26):** Google project name `ProofShape`, **free** API
tier. @mbj1994 reports that the `GEMINI_API_KEY` GitHub Actions secret is saved. The key
has not been read or copied into source code. No paid billing account is used for this
free-tier check; identify the project and tier in the local evidence report. The real
API check subsequently ran from the owner's Windows checkout: 11 checked replies,
correct screen/different-part controls, and returned model/token metadata recorded in
`stories/A/A-01.md`. The key was loaded privately in that PowerShell session. Lightning
key loading and the production rollout remain unverified; the smoke check follows merge.
Private account identifiers and keys stay out of git.

**Data-use limit:** the free tier is permitted here only for team-owned, non-confidential
test parts. Google's [Gemini API terms](https://ai.google.dev/gemini-api/terms), checked
2026-10-26, allow unpaid inputs/outputs to be used for product improvement, including
human review, and prohibit submitting confidential information. Real supplier photographs
require a paid-tier project: Google says paid prompts, images and responses are not used
for product improvement. This is a condition of enabling supplier use, not evidence that
the current free project has been upgraded.

Two app-owned executor workers have at most 16 jobs running/queued across all sessions.
An upload never waits for API work or capacity. Full queues, missing keys, API failures,
invalid/blocked/empty responses, shutdown and missing join results become `unchecked` with
a reason. Each SDK request has a 30 s transport timeout and one attempt (no SDK retries).
The post-pipeline join waits at most 5 s across the entire session; a late reply cannot
replace a terminal timeout file. These are declared operational bounds, not measured
latency or cost claims. D-042's single process/replica remains required.

Per-frame files live at `<session>/vlm/frame_NNNN.json`; the aggregate is
`<session>/vlm_checks.json`. Neither is stored in `session.json`. A-06's `vlm_inspect`
now takes an optional explicit session directory to read this evidence; existing callers
without that path remain unavailable. The caller must not read guessed VLM fields from a
session record. A-02 is still responsible for any veto policy; A-11 owns the future wire
field/UI. There is no endpoint/contract change or Pass/Fail decision here.

*Why:* SDK latency cannot block capture, bounded work cannot grow without limit, and
reconstruction overwrites its saved session record. Separate atomic terminal evidence
prevents both lost worker results and timeout/aggregate disagreements. Failure reasons
and counts are evidence rather than a fabricated pass. Supplier frames, including frame 0
as a reference for later checks, are sent to Google only after key setup.
*Checked against D-028:* fetched all origin branches, inspected their decisions logs;
D-054 was the highest number anywhere. D-048–D-050 remain on C-13's open branch and are
not reused. The owner-run live Gemini evidence is recorded in A-01. Production Lightning
smoke testing follows merge under D-013; repeated --env support was checked in the pinned
SDK source.

---

**D-056 · Contract v1.1: the VLM hint on the upload response, and two error codes.** (2026-10-29)
The first change to the frozen contract, made under D-031 by A-11. `info.version` goes from
1.0.0 to 1.1.0 and the path stays `/v1`: a change that only adds an optional field or an enum
value is a minor bump under the same path, and D-032's `/v2` stays for a breaking change.
An optional field that has nothing to say is left out of the response, never sent as `null`.
Three things change:

- `UploadFrameResult.vlm_feedback` carries the newest *checked* A-01 result for the session:
  its `frame_index`, `hint` and the four checks (`same_part`, null for frame 0, the reference;
  `hands_occluding`; `screen_photo`; `lighting_adequate`). It is read from the per-frame files
  on disk after the upload is queued, so an upload never waits for the model. The model name,
  token counts and `unchecked` reasons stay on the server. The hint is coaching only: it never
  rejects a frame or affects a verdict, and capture shows it as plain text.
- `malformed_request` is for a request that is itself broken: a missing multipart part, an empty
  photo, an unreadable gyro reading. It replaces the borrowed `vlm_veto` and
  `frame_rejected_exposure` (R-14's recorded debt), so `vlm_veto` now means only A-02's semantic
  check. It is described for any route, so another route can use it without a new D-031 round.
- `internal_error` is for a crash unrelated to the photos: an unexpected exception during
  reconstruction, or a session left pending by a restart. Until now these were reported as
  `metric_alignment_failed`, whose advice (lay the sheet flat) was wrong for them. The
  supplier gets a fixed message; the exception text goes to the server log only (#186). Today it
  reaches the phone only inside `ReconstructionResult.warnings` (`internal_error: ...`), because
  a failed reconstruction has no `ErrorDetail` of its own in v1.

The same change widens `Region.contributes_to_verdict`'s wording from `unobserved` to every
provenance other than `observed`, which D-005 already required, and `tests/test_contract.py`
now checks it that way.

*Why:* the hint can't reach the phone without a field, and the app polls nothing during capture,
so the upload response is the only place for it. Sending only the newest checked result keeps
the response small and avoids showing a stale `unchecked` placeholder as advice. The two codes
ride along because each needs the same two approvals, and holding them for separate rounds
would cost a sprint boundary each. They are not generative AI; A-11's completion record notes
their share of the hours.
*Checked against D-028:* fetched every origin branch and read its decisions log on 2026-10-29;
D-055 was the highest number anywhere, so D-056 was free.

---

**D-057 · Shape completion uses LaS-Comp on a T4, installed at build time, in its own environment.** (2026-11-02)
A-10's spike chose [LaS-Comp](https://github.com/DavidYan2001/LaS-Comp) (CVPR 2026) for the
completion stage. It is pinned to commit `0da46f2569b484986d3737d97213428db962161f` and runs on the
`microsoft/TRELLIS-image-large` weights at revision `25e0d31ffbebe4b5a97464dd851910efc3002d96`
(MIT). Input is the observed part surface as points, in board-frame millimetres turned z-up, plus
one capture photo. Output is a mesh in the same coordinates.

What it does on our data, measured on a T4 with golden part s-04 and five seeds (A-10's notes):
- about 5 min per sample, plus 48 s to load;
- 11.3 GB peak GPU memory;
- 94.5–100% of observed points within 1 mm of the completion;
- seeds differ by a median of 1.19 mm, and up to 9.9 mm, in the surface that wasn't seen, against
  0.36 mm where it was seen.

Different seeds give different surfaces, and the differences sit in the unseen surface.

Three conditions apply to A-04:
- **Installed at build time, never vendored.** The repository has no LICENSE file; only its README
  says MIT. Nothing of it is copied into this public repository until a licence file exists.
- **Its own environment.** It needs Python 3.10, torch 2.4.0+cu121, spconv, kaolin, pytorch3d and
  xformers. That conflicts with this project's Python ≥3.11 and with the Lightning Studio's torch
  2.8, so the stage runs as a separate process, not inside the service's interpreter.
- **After finishing only, one at a time, with K measured against time.** It can't share a 15 GB T4
  with VGGT at the same moment. At about 5 min a sample, the proposal's final-pass K of 8–10 would
  take 40–50 min. A-04 sets K from a measured time budget, and fewer sampling steps (it uses 100
  sparse-structure steps) may be worth testing there.

*Why:* it was the only candidate that takes a partial point cloud directly, works without being
trained on our part's class, gives different surfaces per seed, has released weights and code, and
carries no non-commercial or territorial licence restriction. The candidates screened out, and
why, are in A-10.

**What this changes in the plan:** the proposal's in-loop K of 3–5 (§6.6) can't run during capture
on this hardware. Completion runs once, after the session is finished. Capture guidance during the
session stays with coverage and next-view (proposal §9's fallback). That is a change from the
proposal, so it is raised with the team, not settled here. D-017 still holds: completion isn't
cut.
*Checked against D-028:* fetched every origin branch on 2026-11-02; D-056 (A-11's open PR) was the
highest number anywhere, so D-057 was free.
*Narrowed by D-058 (2026-11-03):* "installed at build time" now means installed by A-12's setup
script on the CUDA host, not built into the service image. It is still never vendored.

**D-058 · A-04 is split: the service side builds the completion stage around a runner contract,
A-12 builds the real runner.** (2026-11-03)
@TabeenRaoof, A-04's owner, settled this while planning A-04. The team's review of the pull
request that splits the story is its agreement.

D-057 left A-04 with a model the service can't run. LaS-Comp is CUDA-only and needs Python 3.10
and torch 2.4. The service runs on the M2 Max (D-049), and the image's torch is 2.8. So:
- **A-04** builds the stage inside `run_reconstruction_pipeline`, after R-10, and everything
  around the model:
  - part isolation and the partial point cloud;
  - one cropped capture photo;
  - a versioned file contract with a runner run as a separate process, whose command comes from
    `PROOFSHAPE_COMPLETION_RUNNER`;
  - ingesting K samples, and `LABEL_INFERRED`.

  It is tested in CI against a stub runner.
- **A-12** builds the real LaS-Comp runner and a setup script for a CUDA host. It measures them on
  the golden set and sets K and the time budget from that measurement.
- **Neither changes the image.** Adding a second Python and torch 2.4 to the image is a later
  follow-up with no story yet. `tests/test_container.py`'s one-torch rule stands until then.
- **No runner, no warning.** A host without a runner (every session on the Mac today) still
  prepares the inputs and records `unavailable` in `completion.json`, but adds no warning. A runner
  that is configured and then fails adds one fixed warning. `PROOFSHAPE_COMPLETION=0` turns the
  stage off.

*Why inline:* A-04's criteria already asked for it, it keeps GPU use one stage after another, and
no host runs the model today, so nobody waits yet.
*Why no warning without a runner:* capture shows `warnings` to the supplier
(`capture/src/shell.ts`). A stage that isn't installed on the host isn't something the supplier
can act on, and `completion.json` still records why it didn't run.
*The known cost:* once a runner is configured, the served model waits for completion's budget. At
A-10's measured ~5 min a sample, that's longer than capture polls for: 300 polls 2 s apart, so it
gives up after 10 min. It's also longer than `smoke_r14` waits (15 min). Whoever first configures
a runner for suppliers must shorten the budget or move the stage after the result is saved. That
is a change to this decision, not a tuning of it.
*Checked against D-028:* fetched every origin branch on 2026-11-03; D-057 was the highest number
anywhere, so D-058 was free.

---

**D-059 · R-26's criterion 1 does not cover a flat part whose side wall was never reconstructed
at all.** (2026-11-05)
R-26's redesign (#241, round 3) tells a flat part apart from a legitimate raised board layer by
connectivity: it pools the points around each elevated cell cluster and looks for any point at a
height strictly between the board and the cluster's own top -- evidence of a side wall. That
signal requires at least one camera angle to have seen some part of the wall. `#241`'s review
surfaced a case with none: a large, thin part whose wall is never captured by any angle, so the
point cloud has literally zero points at an intermediate height anywhere near it (the review's
added test, `test_residual_risk_a_large_wall_less_part_with_real_occlusion_is_not_protected`,
builds this directly -- board points are dropped under the part's own footprint to model real
occlusion rather than the fixture's own default of scattering them everywhere). From height data
alone, that case is indistinguishable from a legitimate floating board layer (R-17's case), which
must still be excluded from the cut.

Criterion 1 is narrowed: a flat part lower than `DEFAULT_MAX_BOARD_LAYER_MM` survives
segmentation unless every camera angle failed to capture any point on its side wall, in which
case it is excluded like a floating board layer, and that is accepted rather than treated as a
defect in `#241`. This is a statement about what the geometry alone can support, not a tuning of
thresholds -- raising or lowering `DEFAULT_MIN_WALL_POINTS` does not change which case this is.

*Why:* height/connectivity data cannot carry a signal that was never captured. Closing this
residual case needs a different kind of input (for example color/texture from the capture photo,
or a VLM hint) and is out of R-26's scope as written; a future story can take it up if a part this
thin and this occluded turns out to matter in practice. Recording this now rather than leaving a
code comment to carry the exception means a future reviewer checking criterion 1 against the
code finds the actual, narrower claim instead of a mismatch.
*Checked against D-028:* fetched every origin branch on 2026-11-05; D-058 was the highest number
anywhere, so D-059 was free.

**Disputed, raised with the team (2026-11-05):** @TabeenRaoof's re-review of #241 found this
entry describes the wrong limit. The test it's built on,
`test_residual_risk_a_large_wall_less_part_with_real_occlusion_is_not_protected`, had its sign
backwards (`part_z = -(offset_mm - 6.0)` placed the part 6 mm *below* the board, not above), so
it was passing for an uninteresting reason, not because of anything connectivity-related. With
the sign fixed and independently reconfirmed, a wall-less, fully-occluded part is actually kept
correctly, including #180's own 40 x 40 x 6 mm case -- *unless* the part's own top has more
points than the visible board, at which point the robust plane **fit** itself locks onto the
part. That is a board-plane-fit robustness limit, unrelated to walls or connectivity. The same
review found round 3's search also cuts worse than `main`'s plain, whole-footprint histogram on
the real golden objects (s-01 fails outright; s-02 through s-05 all cut lower, admitting board as
part), and suggested reverting to that plain search with a to-be-designed loud refusal for the
ambiguous case, rather than this entry's connectivity-based narrowing.
This decision is therefore **not reaffirmed and not re-decided here** -- per this file's own
header, a decision that needs revisiting is raised with the team and the matter stops there
rather than being built past in either direction again. @TabeenRaoof and @mbj1994 should settle,
together, whether criterion 1 is better served by this entry (corrected), by no exception at all
with a loud-refusal design instead, or by something else, before `#241` relies on either.

**Superseded by D-060 (2026-11-06):** the team settled it. @TabeenRaoof traced the actual cause
(per-frame VGGT pose misalignment, not a wall/connectivity question at all) and both reviewers
agreed to stop iterating segmentation heuristics in R-26. D-059's framing -- a side-wall
exception to criterion 1 -- is retired along with round 3's connectivity code; D-060 records
what replaces it.

---

**D-060 · R-26 stops at `main`'s plain layer search; the real fix is per-frame board
re-anchoring, a new story (R-30).** (2026-11-06)
Three rounds of segmentation-only redesigns on `#241` (per-cell median, then side-wall
connectivity) each fixed the previous round's synthetic failure and introduced a new real-data
one, most recently round 3 cutting too low on s-02 through s-05 and failing s-01 outright.
@TabeenRaoof traced the actual cause with reproduction scripts against the five golden objects
(posted on `#241`): the 3-6 mm "raised board layer" R-17 found is not a second physical layer.
It is the *real* board, as seen by a handful of frames whose VGGT pose is misaligned by a few
millimetres -- confirmed three ways (board-pixel grey level and checker-square parity rule out a
depth or colour artifact; per-frame re-fitting directly shows individual frames 2.3-4.7 mm off
on every golden object). R-23's alignment is one global similarity transform and cannot correct
per-frame drift. On the merged point cloud this misalignment artifact and a genuine flat part's
own top are the same shape -- a dense planar patch a few millimetres up -- so no classifier
built from the merged cloud's height/location data alone can tell them apart; `DEFAULT_MIN_WALL_POINTS
= 3` made round 3's connectivity check pass on every real cluster precisely because real data
always has a few hundred points at intermediate heights from board noise, part walls or the
layer's own spread, carrying no information. @mbj1994 independently reviewed the finding and
agreed.

**For R-26:** `measure_board_surface`'s layer-top search reverts to `main`'s original
whole-footprint histogram (proven correct on all five golden objects), dropping rounds 2-3's
per-cell/connectivity code entirely. The explicit `height_threshold_mm` override
(`segment_run`/`fuse_run`/the confidence sweep) is kept -- it has worked every round -- as is a
plain `min_kept_points` floor. A flat part under `DEFAULT_MAX_BOARD_LAYER_MM` is not reliably
protected by the measured search; the override is the documented way to segment one correctly
until R-30 lands. The five golden objects must be rerun on the final head and confirmed to match
`main`'s existing cuts before D-038 close-out.

**New story, R-30 (per-frame board re-anchoring before fusion):** fit each frame's own board
plane (points already available in `fuse_run`, which has per-frame points and extrinsics) and
correct that frame's extrinsic before merging, with a loud refusal when a frame shows too little
board to anchor. This is upstream of segmentation and, per @TabeenRaoof's prototype, removes the
ghost layer entirely (3-6x tighter board noise, the "first density gap" rule then correct on all
five objects including a synthetic #180-style thin plate) while also sharpening the part's own
geometry and shrinking #231's board-skin artifact. It is not filed as blocking R-26.

*Why:* height/location data on the merged cloud cannot distinguish two things that are
genuinely the same shape there; fixing it needs the per-frame signal that gets lost at merge
time, not a cleverer post-hoc classifier. Three independent attempts at the latter each traded
one golden-data failure for another, which is itself evidence the ambiguity is real, not a
tuning gap. `main`'s search is the only version actually proven against all five golden objects.
*Checked against D-028:* fetched every origin branch on 2026-11-06; D-059 was the highest number
anywhere, so D-060 was free. R-29 was the highest story number anywhere, so R-30 is free for the
new story.

---

**D-061 · The orientation-ambiguity threshold is 20%, superseding D-008's 10%.** (2026-11-06)
I-05's `check_ambiguity` refines every I-03 candidate with I-04's `refine` and marks the session
ambiguous when the runner-up's inlier RMSE is within this threshold of the best's. D-008 set 10%;
this sets 20%. D-008's rule, and its reason, are unchanged.

Measured on I-01 output (σ 0.3 mm, I-01's 20% Unobserved patch), 12 seeds per class, runner-up
over best:

| Class | Ratio | Flagged at 10% | 15% | 20% |
|---|---|---|---|---|
| s-05, truly four-fold symmetric (should flag) | 1.00–1.01 | 12/12 | 12/12 | 12/12 |
| 60 × 40 × 8 mm plate whose 10 mm hole is **missing** (D-008's case; should flag) | 0.82–1.15 | **9/12** | 11/12 | **12/12** |
| The same plate, hole shifted 3 mm (shouldn't) | 1.22–1.35 | 0/12 | 0/12 | 0/12 |
| The same plate, hole in place (shouldn't) | 1.67–2.25 | 0/12 | 0/12 | 0/12 |
| s-04, scalene (shouldn't) | 3.07–5.76 | 0/12 | 0/12 | 0/12 |

With nothing hidden, D-008's case reads 0.98–1.04 and 10% catches all 12. The hidden patch breaks
the symmetry on the model side by about as much as a small missing feature does, which is what
pushes a quarter of those cases past 10%.

*Why:* 10% misses D-008's own case a quarter of the time on an occluded scan, and real scans are
always occluded (the board-contact face is never seen). The two errors don't cost the same: a
missed ambiguity can let the fit choose the alignment that explains the defect away, giving a
wrong Pass or Fail, while a false flag costs one Rescan. 20% catches every measured case of D-008's
kind and flags none of the disambiguated ones.
*Limits, stated plainly:* the margins are narrow on both sides. D-008's case reaches 1.15 and the
3 mm shifted hole starts at 1.22, so 20% sits in a gap of 0.07. This is one synthetic test part and
one noise level; the threshold should be re-measured when real captures of near-symmetric parts
exist. A part with a smaller symmetry-breaking feature than this one may need more than 20%, and
that would be a change to this decision, not a tuning of it.
*Checked against D-028:* fetched every origin branch on 2026-11-06; D-056, D-059 and D-060 are
held on open branches and D-058 is the highest on `main`, so D-061 was the first free number.
Re-checked after R-26 merged: D-059 and D-060 are now on `main`, and D-061 is still free.
*Agreement:* proposed in I-05's PR, which asks both @mbj1994 and @dalwalyk to agree and merges
only with both approving.

*Proposed I-13 amendment (2026-11-19, pending final approvals):* use the ratio of capped
nearest distances from CAD samples to the Observed model surface. The comparison uses the CAD
samples within the refinement radius under any candidate pose. The first 12 seeds per class at
σ = 0.3 mm with a 20% Unobserved patch suggested a cutoff of 1.0225. The largest missing-hole
ratio was 1.018260, and the smallest shifted-hole ratio was 1.026777.

The extended review at the same settings found overlap between the missing-hole and shifted-hole
classes. At 1.0225, one of 100 missing-hole cases cleared and 16 of 100 shifted-hole cases
flagged. At 1.025, zero of 100 missing-hole cases cleared and 22 of 100 shifted-hole cases
flagged. At 1.030, the counts were zero and 34. These are outcomes for the measured seeds.

The valid real captures agree at both proposed cutoffs: g05_00 and golden s-04 clear, and
golden s-05 stays ambiguous. The tightest real clearance in the review was s-04 at 1.0483,
about 0.023 above 1.025. The g05_02 capture was upside down and cannot validate the rule.
I-13 records the ratios and fitness values. Both reviewers confirmed 1.025 on PR #414.
The team chose it to catch the missed missing-hole case in the measured seeds, accepting six
additional shifted-hole Rescans. The control's coverage ratio differed by about 0.09 between
its two reconstructions (1.1256 and 1.2171), while s-04 was stable at 1.0483 and 1.0491.
A scalene part near the cutoff may still produce a false Rescan on some reconstructions.
Both other members must approve the amendment on the final head.

*I-15 amendment (2026-11-24):* I-15's model-side support cut (see
`POSE_SUPPORT_MIN_HEIGHT_CAP_MM` in `registration.py`) removes surface below
`min(5 mm, ¼ CAD height)` from `refine`. The coverage ratio itself uses the full observed
surface and full CAD surface, as before, but the refined poses it compares come from the cut
surface, so the class counts shift:

| Class | Before I-15 (`main`) | After I-15 |
|---|---|---|
| Hole missing (should flag) | 100/100 flagged | 99/100 (seed 99 clears at ratio 1.026) |
| Hole shifted 3 mm (shouldn't) | 22/100 flagged | 28/100 (seeds 3, 21, 28, 30, 50, 75 newly flag) |

Seed 99 is 0.001 above the 1.025 cutoff, the only missing-hole miss. The shifted-hole rise
(six more false Rescans, the safe direction) is a consequence of the same refinement change.
The rule, the cutoff and the reason code are unchanged. Seed 99 is pinned as the known clear,
so a change that moves it is noticed. Seeds 46, 77 and 87, the nearest flagged, are pinned so
that a change that clears more fails CI. Accepted by @TabeenRaoof on PR #440 (2026-11-24);
@mbj1994 conditionally accepts, final on approval of the last head.

**D-062 · The heatmap's data travels in the served GLB as numbers, not colours; COLOR_0 keeps
provenance, and the viewer does the colouring.** (2026-11-09)
Settles how I-06's per-vertex deviation reaches C-14's viewer. Recorded by P-30, so that I-06, still
titles-only, is written against it.

**Two new vertex attributes.** The GLB served at `getReconstruction`'s `glb_url` gains two
application-specific vertex attributes. glTF requires the leading underscore.
- **`_DEVIATION_MM`:** one float32 per vertex, in the served mesh's own vertex order. The vertices
  are not moved. The value is the signed distance to the CAD in millimetres: positive where the
  part has extra material, negative where material is missing (glossary; proposal §7.2).
- **`_DEVIATION_MEASURED`:** one float32 per vertex, exactly 1.0 where I-06 computed a deviation
  and 0.0 everywhere else. `_DEVIATION_MM` is 0.0 wherever this is 0.0.
- Neither may hold NaN, which glTF forbids in float accessors.
- Both are float32 so that every element sits on the 4-byte boundary glTF requires for vertex
  attributes. A tightly packed uint8 mask would not.
- three.js's GLTFLoader exposes them as `_deviation_mm` and `_deviation_measured`.

**COLOR_0 is unchanged.** It is still 255 for Observed and 128 for Unobserved
(`recon/provenance.py`), remapped by `capture/src/provenance-colors.ts`.
- **I-06 measures Observed vertices only.** It sets `_DEVIATION_MEASURED` to 1.0 only on Observed
  vertices that it actually compared with the CAD. That excludes any it leaves out, such as
  surface outside the registered part.
- **The viewer has two independent gates.** It colours a vertex by deviation only when COLOR_0
  says Observed **and** `_DEVIATION_MEASURED` is 1.0. Every other vertex is drawn the Unobserved
  grey. So a fault on either side can't paint unseen surface (D-005).

**When it appears.** A GLB without these attributes is valid: every session with no CAD, and every
session before its verdict. The viewer then offers no heatmap. I-06 writes the new GLB beside the
old one and switches the session record in one atomic write, the way `SessionStore` already
writes. So `glb_url` stays the same and no viewer reads a half-written file.

**One writer.** `recon/mesh_cleanup.write_glb` gains optional extra vertex attributes. C-14's mock
fixture and I-06 both use it, so the format is one piece of code on both sides.

**No contract change.** The contract says per-vertex provenance and uncertainty "travel inside the
GLB itself, not in this JSON body". It doesn't specify the GLB's contents, and the `model.glb`
route is outside the schema. So this layout is recorded here, not in the frozen file.

*Why:*
- **Colours baked on the server** would fix the palette, the range and the legend when the file is
  written, and would overwrite the provenance colours the viewer already relies on. That is the
  sprint plan's stand-in (§5, D4: "Vertex colors in the GLB") and R-09's note that heatmap
  colouring is I-06's job. This decision departs from both.
- **Numbers let the viewer choose.** The viewer can take its range from the order's tolerance,
  label the legend in mm, and switch back to provenance without fetching anything.
- **One file needs no new route and no D-031 round.**

*Known cost:* the served GLB grows by 8 bytes per vertex (for 30,000 vertices, about 240 kB). A
tool that doesn't know these attributes ignores them.

*Not decided here:*
- the colour scale, its range and its legend (C-14);
- how the distance is computed and which vertices are compared (I-06);
- whether a later D-031 request names these attributes in the contract;
- σ, which today lives in `uncertainty/sigma_mm.npz`, not in the GLB, despite the contract's
  wording.

*Checked against D-028:* fetched every origin branch on 2026-11-09. D-061 is the highest anywhere,
so D-062 was the first free number.

*Agreement:* it binds I-06's writer, and nobody has written I-06 yet, so P-30's pull request asks
both @mbj1994 and @dalwalyk to agree, and merges only with both approving.

**D-063 · The board height-clearance floor is also sigma-relative:
`max(min_clearance_mm, clearance_sigma_k * residual_sigma_mm, board_layer_top_mm)`, k = 4.0.**
(2026-11-11)
R-30 (D-060's downstream fix) moved every golden object's measured-path height cut to the fixed
`DEFAULT_MIN_BOARD_CLEARANCE_MM` floor (2.0 mm). R-30's own completion record flagged that s-02's
post-correction `residual_sigma_mm` (0.58 mm, s-03 close behind at 0.57 mm) sits only about 3.4
sigma under that floor -- thin enough for real above-plane board noise to cross it and read as
part/skin -- and explicitly punted a sigma-relative fix to "R-33 or a later story." R-35/#292 is
that story.

*Measured:* swept k = 4.0 and 4.5 against all five golden objects' real fused data
(`scripts/measure_wall_share.py`'s board-skin face share, plus `isolate_part`'s core stats; full
table in R-35.md). s-02's and s-03's residual sigma (0.575/0.566 mm on this run) are both close
enough to each other, and to s-01's (0.438 mm), that any k large enough to meaningfully raise
their floor also narrows the margin before s-01's own floor would start moving too. At k=4.5,
s-01 is left with only 0.03 mm of headroom before its own sigma floor would cross 2.0 mm --
too close to a coincidence of one run. At k=4.0, s-01 keeps about 12% headroom, a real margin,
while s-02's board-skin share still drops 8.4 points and s-03's drops 2.0 points. s-04/s-05 are
unaffected at either value.

*Why:* a single fixed floor assumes every board is at least as clean as the noisiest one it was
ever tuned against; the golden set alone spans a 1.6x range in residual sigma (0.36-0.58 mm), so a
floor sized for the clean end leaves no margin on the noisy end. D-003 requires this k be
measured, not guessed, since it is exactly the kind of tolerance/k that decision governs.

*Known cost:* does not fully close s-02's board-skin problem -- its share (46.0%) stays far above
the other four objects' (0.6-4.9%) even at the chosen k. s-02 is the reflective padlock under a
different lighting condition from its twin s-01; the remainder is likely reflectivity- or
lighting-related, not a sigma-floor problem, and is left for a later story if the team wants it
closed further.

*Does not change:* D-060's layer-top search logic or `board_layer_top_mm`'s own computation --
this is a second, independent floor under the same `max(...)`, not a revision of the search.
Does not change the explicit `height_threshold_mm` override path (R-26), which still takes
neither floor, by design.

*Checked against D-028:* fetched every origin branch on 2026-11-11. D-062 is the highest anywhere,
so D-063 was the first free number.

**D-064 · The WIP cap counts active stories only; a story waiting on something outside its
owner's hands doesn't count.** (2026-11-11)
Sprint plan working agreement 5 capped work in progress at two stories per person. It now caps
*active* stories at two. A claimed story isn't active while it waits only on something its owner
can't move: a review, a sprint-boundary merge (D-031's kind), lab or GPU access, or a teammate's
input. That holds only while its notes say what it waits on and since when. When the wait ends
the story counts again; an owner who is then at three takes no new claim until one is Done or
released.

*Why:* the cap exists for the reason the plan gives: three half-finished features at a milestone
is worse than one finished one. A story parked on a lab slot or a teammate's answer isn't being
half-worked by anyone, so counting it only stops its owner starting the next thing. The cap was
waived by named exception four times in five days, each time for this reason: G-01 (2026-11-06),
G-05 and P-30 (2026-11-09), R-32 (2026-11-10). A rule that needs an exception for nearly every
claim no longer says what the team actually does. What still matters is that a waiting story
stays visible, so the note is required.
*Does not change:* one person per story, claimed visibly before work starts (D-037); and no story
crosses a gate (working agreement 4). A waiting story at a boundary is still finished, cut or
explicitly carried.
*Risk, stated:* more claims held at once means more stories that can be caught waiting at a gate.
Working agreement 4 still applies to them, and the required note makes them quick to find at the
boundary call.
*Checked against D-028:* fetched every origin branch on 2026-11-11. D-063 is the highest anywhere,
so D-064 was the first free number.
*Agreement:* it changes a working agreement for all three, so its pull request asks both
@mbj1994 and @dalwalyk to agree, and merges only with both approving.

**D-065 · Android device testing is parked; an iPhone in Safari is the only tested path until
C-23 runs, revisited before the expo if time allows.** (2026-11-11)
#305 split the Android device check out of C-18 into C-23. The team parks C-23 rather than
cutting it:
- **What's parked.** C-23 stays written, `Ready` and unclaimed. Its content and estimate are
  unchanged. C-18, the iPhone check, is unaffected.
- **Until it runs,** the capture app is tested on an iPhone in Safari only. The manual says so
  (§2), so a supplier knows to use one. X-04 (I4) runs on the iPhone, and adds an Android phone
  only if C-23 has run.
- **The revisit point.** Before the expo, if time allows. The expo is ~~most likely Fri
  2026-12-05~~ Sat 2026-12-05, confirmed 2026-11-22 (O-006), the day after M7's code freeze
  (Dec 3–4: "no behavior-changing commits"). So:
  - the check is decided at the Dec 2 boundary at the latest;
  - any fix C-23 finds lands before Dec 4;
  - after the freeze, it can only be recorded.
- **The trigger.** Someone on the team has an Android phone to run it on, an open question since
  C-18 was written up on 2026-11-09, and the boundary call finds C-23's 2 h.

*Why:* nobody has an Android phone lined up, and the capture lane's S6 hours were oversubscribed
before this was split out (P-30, P-31). Parked on purpose and written down, the check stays visible
instead of being quietly dropped, and it stops blocking I4 and the backup demo (X-05), which
otherwise wait on it forever.

*Cost, stated:*
- **The proposal's §12 acceptance rule is unmet** while this stands: "run on one iOS and one
  Android phone at every milestone. Tier 1 must pass on both." So is the sprint plan's S6 line,
  "test on one iPhone and one Android".
- **Android behaviour that differs from iOS is untested:**
  - C-03's path for a browser without `DeviceOrientationEvent.requestPermission`;
  - a relative rather than compass `alpha` for C-20's heading maths;
  - Chrome's handling of the dev server's self-signed certificate.
- **If C-23 hasn't run by the expo,** the final report says so.

*Does not change:* C-18; C-23's acceptance criteria; the proposal itself, which is a historical
submission (this entry records the departure from it).

*Checked against D-028:* fetched every origin branch on 2026-11-11. D-064 is held on
`chore/wip-cap-active-work` (#307), so D-065 was the first free number.

*Agreement:* it changes the proposal's acceptance rule for this semester, so P-33's pull request
asks both @mbj1994 and @dalwalyk to agree, and merges only with both approving.

**D-066 · The disagreement map weighs each unseen point by its spread above the session's own
seen-surface spread; it ranks next views alongside C-08 and never blocks one.** (2026-11-11)
A-05 builds the map from A-04's K completion samples (`recon/disagreement.py`). It has five parts.
- **Spread.** For each point of each accepted sample, the spread is the median, over the other
  samples, of its point-to-triangle distance to their meshes. That is A-12's measure, applied per
  point. The median keeps one outlier seed from raising every other sample's spread.
- **Seen.** A point is seen within 2 mm of the partial cloud: A-12's split, unchanged.
- **Weight.** The noise level is the median spread over this session's seen points: what the model
  does with surface it was shown. An unseen point weighs max(0, spread − noise level) times the
  area it stands for, in mm·mm².
  - Points below fusion's board cut never count. No camera above the board sees the board-contact
    face, and the cut band is never in the partial, so no photo helps there.
  - Counted points are pooled into 2 mm voxels (R-07's TSDF voxel).
- **Ranking.** Every candidate view gains the weight it would see and a `disagreement_rank`.
  - `ranked` keeps C-08's order and `best` stays C-08's first, because `agent_policy` reads
    `best`'s count as what is left under-observed. The map's own choice is `best_by_disagreement`.
  - Only the served mesh blocks a ray, so guessed surface never hides anything (C-08's rule).
  - A target up to 2 mm behind served Unobserved surface still counts, as the same surface, and
    0.5 mm applies behind Observed surface.
  - A target facing away from the camera doesn't count, but only when every sample's mesh is
    consistently wound (each shared edge walked once each way). Its signed volume then says which
    way is out.
- **Where it runs.** Inline, straight after the completion stage. It never raises, never adds a
  warning, and records `unavailable` with fewer than 2 samples. That is every host without a runner
  today (D-058).

*Why:* the owner chose this weighting on 2026-11-11. A fixed "high spread" threshold would turn one
part's measurement into a constant for every part. A raw sum would let large, low-spread areas
outvote one small, uncertain feature. Measuring against the session's own seen surface needs no
number from anywhere else, so the threshold moves with the part, the lighting and the model.
*Measured on A-12's prepared folders (2026-11-11, M2 Max, CPU):*
- **s-04:** the per-pair figures came out at U 0.78 / 1.67 / 2.15 mm and O 0.24 / 0.24 / 0.25 mm,
  against A-12's U 0.77 / 1.58 / 2.08 and O 0.24 / 0.24 / 0.25. The difference is a different point
  sampling.
- **s-02:** U 0.88 / 1.07 / 2.56 and O 0.26 / 0.24 / 0.20 mm, against A-12's 0.87 / 1.08 / 2.48 and
  0.26 / 0.24 / 0.20.
- The noise levels were 0.26 and 0.24 mm. The maps took 0.6 and 1.0 s, and all six LaS-Comp
  meshes were consistently wound.
*Limits, stated plainly:*
- **A guess over seen surface still counts.** On s-04, 17% of the weight is the raised patch above
  the observed top that P-29 saw change with the seed. A photo from above re-observes that top but
  can't stop the model guessing there. Telling such a guess apart from unseen surface isn't done
  here.
- **The weight's absolute size is new.** Whether a view that sees N mm·mm² is worth a photo is not
  decided.
- **At K = 3 the median of two is a mean.** The median's protection against an outlier starts at
  K = 4.
*Does not change:* D-005 and D-006, since nothing in `inspect/` may import the map (a test checks);
A-04's files; and the contract (D-031). The only new response key is
`stage_timings_s["disagreement"]`, and that object is open-keyed. **Nothing the scorer ranks
reaches the phone's arrow yet**, with or without the map. That needs a contract field, at a
boundary.
*Checked against D-028:* fetched every origin branch on 2026-11-11. D-064 is the highest on `main`
and D-065 is held on `planning/P-33-android-parked` (#310), so D-066 was the first free number.

**D-067 · A-03's prose-to-spec parser pins Gemini Flash-Lite, the same snapshot name A-01
pins, as its own independent decision.** (2026-11-12)
Proposal §9's component table names "Gemini Flash-Lite API, structured output" for this row,
the same model row A-01's VLM supervision uses. `recon/spec_parser.py` pins it as its own
constant (`MODEL`, not imported from `recon.vlm_check`), following A-01's own precedent (a
stable snapshot, never `-latest`) rather than assuming A-01's pin covers this unrelated
component too.

*Why:* each generative component names its own model, even when the answer happens to agree
with another component's — the same pattern A-10/A-12 already set for shape completion. A-03
and A-01 are unrelated capture-time/buyer-time components that could diverge in the future
(a cheaper or better model for one without touching the other); treating them as one pin now
would make that split harder later for no reason today.
*Checked against D-028:* fetched every origin branch on 2026-11-12. D-066 is the highest
anywhere (`generative-ai/A-05-disagreement-map`), so D-067 was the first free number.

**D-068 · A-13 independently pins Gemini Flash-Lite and invokes agent tools on demand.**
(2026-11-12)
`recon.agent_model` pins `gemini-3.5-flash-lite` through the already-pinned
`google-genai==2.33.0` Developer API client, as a separate A-13 constant rather than importing
A-01/A-03's pin. The provider returns one structured `action` (one A-06 tool or `done`), whose
enum is built from the current turn's unresolved tools; `check_frame` is omitted while D-054
holds, and `finish_session` is offered only after coverage reports every orbit slot covered.
A-13 validates and maps the action into A-07's provider-neutral `ToolCallDecision`. Coverage code,
not the model, determines whether the session continues or may finish: with uncovered slots the
model can only end its current turn with `done`; only full coverage permits `finish_session`. The
model chooses whether to consult `vlm_inspect` before coverage is read and how to phrase its
supplier-facing message. A-07 runs only the requested read tool and caches its result; on model
error, timeout or loop, its existing A-08 fallback still gathers the full snapshot it needs. No
HTTP or phone wiring is added.

*Why:* the project already has a stable Gemini pin, SDK and key handling, so this avoids a second
provider/credential path while keeping each generative component independently changeable. Lazy
tool execution makes the agent's decision about when to invoke the mesh scorer real instead of
paying that cost before the model asks. The live check uses only synthetic gyro state; free-tier
API use stays within D-055's non-confidential test-data limit. No cost, latency or accuracy claim
is made. The Gemini SDK request timeout is 10 seconds, equal to A-07's default turn budget; if
A-07 falls back first, its bounded worker may remain alive until that SDK request times out.
*Checked against D-028:* fetched all origin branches on 2026-11-12; D-067 was highest anywhere,
so D-068 was free.

**D-069 · G-05 prints only the control and the 4 mm hole shift; the rest of the ladder is cut.**
(2026-11-12)
G-05 prints and calipers two parts: `g05_00_control_50x32x20mm.stl` and
`g05_02_hole_shift_4mm.stl`. The other eight parts (the 2 and 8 mm hole shifts, the three pockets
and the three bumps) are out of the story and won't be printed this semester unless time is left
after M6. Their STLs, `scripts/make_g05_defect_ladder.py` and its tests stay on `main` unchanged.
G-09 photographs the same two parts.

*Why:* three weeks remain to M6 (Dec 2). The Tier 1 chain to I3 and I4 runs G-05 → G-09 → X-03
→ X-04 → X-05, and X-03 names `g05_02` as its planted-defect part, so those two prints are the only
ones on it. Each extra part adds lab time, caliper readings and 25–30 photographs (G-09), when
the backlog left on 2026-11-11 was about 118 estimated hours against about 63 h of planned build
capacity (the rest of S5 plus S6). Keeping the files costs nothing, and printing them later needs
no new design.

*What's given up:* the proposal's planted-defect test (§12) planned "shifted holes and missing or
excess material at 2, 4 and 8 mm", and M3 a printed 2 / 4 / 8 mm amplitude ladder. The test now
has a single rung, a 4 mm hole shift, so it can't show a smallest detectable defect or test
missing and excess material on a real print. The report states that limit instead of implying a
ladder. I-07's synthetic (I-01) tests still plant deviations, but they don't replace a printed
part.
*Checked against D-028:* fetched all origin branches on 2026-11-12; D-068 was highest anywhere,
so D-069 was free.

*Amendment 2026-11-21 (G-12, #407's option 1):* one more ladder part is printed,
`g05_09_bump_8mm.stl`. `g05_08_bump_4mm.stl` may be printed in the same lab session. The rest
stay cut.
*Why:* X-03 names the 4 mm hole shift as its planted defect, and the re-shot capture reads like
its control at #407's specs (#421). P-41's review found the same under every fusion and
alignment variant it tried, because the control's own 12 mm hole is bridged over in the
reconstruction, at +5.1 to +5.6 mm. A top-face bump is judged against the height floor (D-073).
#407's what-if, which planted the bump into the control's real session, suggested a tolerance
window where the control Passes and the 8 mm bump Fails. That motivates testing the print. It
establishes neither a physical result nor a bound. This decision allowed more prints only "unless
time is left after M6". This one is taken before M6, because X-03 has to run before it.
*What doesn't change:* the report still states that the hole-shift test has one rung, and what
that rung measured. Nothing is claimed for the bump until the print is measured (G-12's last
criterion).
*Agreement:* the amendment merges with G-12's claim, which needs both other members' approval.
*Outcome 2026-12-19:* neither bump was printed. G-12 and X-03 are cut, so the ladder's only
printed defect is still the 4 mm hole shift.

**D-070 · Orders are file-backed, use server-generated Crockford codes, and createOrder is guarded by a server-held buyer key.** (2026-11-15)
R-34 stores each order under `PROOFSHAPE_ORDERS_DIR` (default
`proofshape-data/orders`) as `<order_code>/order.json`, with an uploaded CAD beside it as
`cad.<ext>`. The JSON write is atomic through a temporary file and replace, matching the
session-store pattern. The CAD is validated with `inspection.cad.load_mesh`, but the stored bytes
are never converted or rewritten.

The server generates codes as `PO-` plus eight Crockford-base32 characters. The buyer's own PO
number belongs in `buyer_reference`; it is not used as the access code. Codes are not single-use:
a Rescan may legitimately create another session for the same order.

`POST /v1/orders` requires `X-ProofShape-Buyer-Key`, checked against
`PROOFSHAPE_BUYER_KEY`. If the key is unset or wrong, order creation is refused. This closes
O-005's "any code can start paid GPU work" gap without putting a buyer credential in the public
capture bundle: `createSession` now accepts only a stored order code, while the explicit
`known_order_codes` argument remains a test override.

*Why:* the public supplier path may need a deployment bearer token, so that token cannot also be
the authority to mint new orders. A separate buyer key keeps order creation on the buyer/operator
side while preserving a simple file-backed semester implementation.
*Known limit:* Lightning container storage is ephemeral (D-042), so orders disappear when that
deployment's disk disappears. Shared durable storage is a separate future story.
*Does not change:* buyer accounts/portal routing, single-use codes, verdict computation, or
tolerance interpretation.
*Checked against D-028:* D-069 is the highest decision on the current main history and no D-070
entry was found in the open-PR search when this was recorded, so D-070 was free.

---

**D-071 · X-02/M2: batch is the committed reconstruction mode; interactive is not built.**
(2026-11-15)
R-13's real measurement on the shared T4, `s-04`, 30 frames (`stories/R/R-13.md`, 2026-10-07):

| Backbone | Total (s) | Dominant stage |
|---|---:|---|
| VGGT | 80.21 | `model_load_s`, 45.0% |
| MASt3R | 265.90 | `alignment_s`, 79.6% |
| COLMAP | 80.63 (refused, 28/30 registered) | `feature_extraction_s` + `mapping_s`, 92.2% |

The proposal's own bar (§M2): "Interactive mode if a reconstruction update takes under ~2 s,
otherwise every third frame." These totals include a one-time model load (VGGT's `model_load_s`
is 36.12 s of the 80.21 s total, 45%) that a per-frame interactive update would not pay each
time; without it, VGGT's 30-frame pass is about 44 s — still tens of seconds, nowhere near
"nearly free," but no per-increment timing was measured, so the decision rests on that 44 s
figure, not the raw total. R-32 also ran VGGT on the M2 Max (`mps`), 36–67 s for 30 frames —
faster than the T4 in some runs, so this isn't "the fastest GPU this project has used"; the
conclusion holds regardless of which GPU. Batch is confirmed as the only mode built; interactive
mode is not built this semester.

*Why:* the gate (`docs/sprint-plan.md` §7, Gate M2 · I2) exists to decide this with a real
number instead of guessing, and the number is unambiguous — this isn't a close call the team
needs to weigh.
*What's given up:* nothing new. Batch was already the shipped path since M1 (proposal's own risk
table: "GPU too slow for interactive mode → Batch mode ships at M1 and is always the fallback");
this closes the M2 gate on real evidence rather than leaving the decision implicit.
*Checked against D-028:* fetched all origin branches on 2026-11-15; D-070 (held on
`recon/R-34-order-store`) was highest anywhere, so D-071 was free.

**D-072 · The demo's reconstruction service runs on the M2 Max, reached from the phone over the
local network; a public URL comes later only if four conditions hold.** (2026-11-15)
This covers the integration runs (X-03, X-04), the Dec 2 backup recording (X-05) and the live
defense. They all run against `recon.service` on @TabeenRaoof's M2 Max (32 GB). The phone reaches
it through the capture dev server's HTTPS proxy (`npm run dev:device` with
`PROOFSHAPE_RECON_PROXY`, D-049), as C-13 and C-18 did. R-36 owns the runbook and the rehearsal.
The hosted GitHub Pages app (C-21) stays fail-closed. It calls a public service only once all four
of these hold:
- Lightning Deployments work again;
- credits are allocated to the teamspace;
- a cost guard that actually stops an idle deployment exists (#107);
- O-005 is answered and R-34's order-code gate is merged.

*Why:*
- **Lightning is unavailable twice over.** Its credits ran out on 2026-10-07, after a deployment
  was left running for about 28.5 h (R-15). C-21's close-out notes (2026-11-15, not yet on `main`)
  report a Lightning platform security incident, with Deployments still down. And `--max-runtime`
  doesn't stop a deployment, so nothing caps the cost today (#107).
- **The Mac path is proven where it counts.**
  - It completed real iPhone sessions: C-13 with 19 frames, and C-18's pass on 2026-11-11 with
    20 frames.
  - It takes about a minute per session (R-31: 56 s through uvicorn), comparable to a T4.
  - The M2 Max runs 30-frame sessions; uncapped, 19 frames peaked at about 17 GB.
- **Nothing in the plan needs a public URL.** X-03 asks for "the real service" and X-05 for one
  recording. The sprint plan's own stand-in for a GPU service is "natively on Apple Silicon;
  rented pod as backup" (D6), and the recording is the plan of record if anything fails (M8).
- **It costs nothing, and nothing generative is lost.** The Lightning image has no completion
  runner either (D-058), so shape completion is `unavailable` on both hosts.

*What it changes:*
- X-04's open question about its run mode is settled: local dev mode on the Mac, so C-21 is not a
  dependency.
- C-21's "which service the hosted page calls" is answered for this term by the four conditions
  above.
- S6's "rehearse losing the pod and bringing it back" becomes losing the Mac service
  mid-session and bringing it back (R-36).

*Limits, stated plainly:*
- **One machine.** If the M2 Max fails on the day, the recording is the demo.
- **The network.** The phone and the Mac must reach each other on the room's network. Campus Wi-Fi
  may block that, which is why R-36 rehearses in the room, with the iPhone's personal hotspot as
  the fallback. The sprint plan's rule stands: never demo live on a laptop not tested in the room.
- **Memory on smaller Macs.** A teammate's 18 GB Mac fits about 14 frames. That was measured on
  #146 with Metal capped to match an 18 GB machine; 16 and 19 frames ran out of memory. So a
  fallback laptop caps sessions there.
*Checked against D-028:* fetched every origin branch on 2026-11-15. D-069 is the highest on
`main`, and D-070 and D-071 are held on open branches, so D-072 was the first free number.
Re-checked when syncing with `main` before merge: D-070 and D-071 have since merged, and D-072
is still held only here.
*Agreement:* it settles X-04's run mode and C-21's open question, which @mbj1994 holds, so its pull
request asks both @mbj1994 and @dalwalyk to agree.

*Proposed dated amendment to D-072 (2026-11-27, C-21; both other members must approve
this PR before it takes effect).* This is an exception for a supervised public expo test
and the Dec 5 expo only, not a replacement for the M2 Max defense, X-03/X-04 or X-05 path.
The owner proposes visitors can reach Pages over normal internet without joining the Mac's
LAN. Keep the existing Lightning conditions for any future Lightning deployment; do not
assume the outage or credit problem is solved. For the AWS alternative, the four public-host
conditions become:

1. **Host and release:** one EC2 G4dn T4, one service replica/worker, HTTPS ingress only;
   port 8000 private. Use the latest agreed main-built GHCR image by immutable digest and
   record its revision (D-042). Verify TLS, GPU readiness, persistent data and returned HTTPS
   model URLs. No long-lived paid service or automatic launch on merge.
2. **Funding and duration:** confirm sufficient AWS credits/budget and owner approval for
   each bounded run. AWS budgets/alerts do not stop compute. Reuse the existing instance,
   not a second GPU; no new recurring paid resource without approval. Keep stopped outside
   the approved window.
3. **Effective stop guard:** an automatic scheduled EC2 stop or independently verified
   shutdown timer must be armed for every run, no later than four hours from start
   (D-042). Verify the scheduler target, IAM scope and successful stop in a bounded test,
   using instance state and CloudTrail/event evidence; manually stop sooner if done.
   A configured schedule alone is not proof. A five-hour expo cannot be one continuous
   five-hour run under this cap: use separately authorized, separately guarded windows,
   or the M2/recording fallback. No automatic restart. A stopped instance may still incur
   storage costs; the owner checks billing. An auto-assigned public address may change on
   stop/start: recheck DNS, HTTPS ingress, model base URL and rebuild Pages for the actual
   address before each window. No permanent-address purchase is implied.
4. **O-005 / live gate and enforced usage limits:** both other members must agree to the
   AWS answers below. The bearer token embedded in Pages is readable, not a user-authentication
   secret; the buyer key and Gemini key remain server-side. R-34's order gate must reject
   unknown codes, but a valid order can be reused and one worker alone does not bound queues
   or spending. Before publication require deployed, tested server/ingress enforcement:
   - Only staff-created demo orders; at most one active capture/reconstruction session across
     the deployment and one reconstruction in flight, with no unbounded waiting queue.
     Reject competing sessions and duplicate Finish requests without starting additional work;
     release slots on completion or bounded expiry, not simply on client disconnect.
   - Explicit finite per-window session-creation/attempt and request-rate limits, per-request
     and per-session upload byte/frame limits, and an aggregate per-window upload/storage
     budget. Count retries and abandoned sessions; reject over-limit work before accepting
     uploads or invoking expensive processing. Enforce atomically across clients, not by
     trusting the browser or a shared order code.
   - Bound Gemini requests and token usage per session and per window (including retries);
     disable the optional paid agent path if those bounds cannot be enforced, and verify the
     agreed fallback behavior. EC2's stop guard is not a Gemini spending limit.
   - The deployment PR must state the actual numeric limits, timeouts and approved budgets
     (no unlimited defaults), with evidence that normal capture fits and concurrent clients,
     repeats, oversized/aggregate uploads and exhausted budgets fail closed. Missing or
     invalid limit configuration must prevent public access; restart must not silently reset
     a live window's budgets. Supervision is additional, not the enforcement mechanism.
   - Ingress must enforce an absolute UTC expiration for the scoped window-specific public
     transport token no later than the earlier of window end or the four-hour stop deadline;
     reject expired, revoked and missing tokens on protected routes before forwarding, even
     if Pages is cached. No public access when expiry configuration is missing/invalid.
     Keep buyer/admin routes private, do not expose provider keys, and bound any browser
     model-download capability to the approved window as well.
   - Resolve #456's interim scale-warning serving policy with the team before exposing
     inspection; neither a flag nor its absence establishes substitution/accuracy.
     No sensitive CAD/photos; stop on misuse or resource pressure. If any required control
     cannot be implemented and verified in time, keep Pages fail-closed and use M2/recording.

**Staged authorization and evidence (2026-11-28 revision):**

A. **Before public wiring:** both other members explicitly approve this amendment and it
   lands on main; agree #456 policy and numeric usage budgets. Keep all four public/O-005
   flags off. In a separately authorized, bounded, non-public test using staff-controlled
   access (restricted ingress or private tunnel), prove the immutable main-built release,
   TLS/HTTPS model URLs, Pages-origin OPTIONS and authenticated/non-authenticated API
   behavior, live known/unknown-order and buyer-key gates, enforced limits under competing
   requests and token expiry/revocation. Verify the automatic EC2 stop actually fires using
   instance state and event evidence; confirm credits, restart/address and the new window's
   stop/expiry before enabling it. Record these checks and the deployment configuration
   in the deployment PR. A curl preflight is not a hosted browser acceptance test. Do not
   set any public flags if a check fails or evidence is missing.
B. **First hosted acceptance window only:** after A passes, an admin may set the four
   public/O-005 flags plus actual HTTPS URL/token and deploy Pages for one supervised,
   authorized test, not general expo use. Record deploy ID and a real Pages/iPhone session:
   browser CORS/auth, order/session creation, frame upload, agent route or agreed fallback,
   Finish, reconstruction, GLB download, CAD/report behavior under #456 and navigation.
   Record failures; do not proceed on a partial pass.
C. **Rollback and expo gate:** at the end of the acceptance window (or immediately on
   failure), close ingress/revoke the token first, disable all four public/O-005 flags,
   remove stale URL/token configuration, rebuild Pages fail-closed and verify the hosted
   build cannot initiate paid work and stale credentials are rejected. Stop EC2 and verify
   state/time; record deployment IDs and rollback evidence. Expo access is permitted only
   after successful B and verified C, with second-member verification and agreement on
   a separately authorized window; recheck A's current-release/address, funding, controls,
   armed stop and new token expiry for that window. Repeat C afterward. On any failure use
   the M2 Max or recording fallback. Keep credentials, order codes, raw captures and
   sensitive logs out of git.

The 2026-11-25 local-Vite AWS check is feasibility evidence, not authorization, usage-limit
evidence or hosted acceptance. This amendment takes effect only on both other members'
approval and merge; until then existing D-072 public-host conditions remain in force.

*Outcome (2026-11-28):* #466 merged as `30ae90d`; Dalwalyk explicitly approved the revised head `69b97bd` in [#466](https://github.com/proofshape/proofshape/pull/466) at 08:36 UTC, and [Tabeen explicitly agreed](https://github.com/proofshape/proofshape/pull/466#issuecomment-7236849005) to the merged text at 08:50 UTC. Both agreements are now recorded; the expo-only amendment is effective. This is not evidence that any usage control, #456 policy, automatic stop or stage A/B/C has passed. Pages remains fail-closed until the agreed deployment gates are satisfied.

*Proposed additional amendment (2026-11-29, #469; not effective until both other
members explicitly agree and merge):* replace Stage B's one Pages/iPhone session with
one supervised Pages/iPhone and one Android Chrome session from different networks,
plus at most two staff sessions, sequential, within the same approved aggregate
limits and before the Dec 2 behavior-change boundary. All Stage A and C gates,
M2 defense, freeze and separate expo authorization remain unchanged. Keep Gemini
agent and sampled VLM enabled under approved finite budgets; fallback is only for
provider errors or exhaustion, not the planned expo. Tabeen agreed to this scope
and the proposed numeric maximums on #469 (2026-11-30 05:12 UTC); Dalwalyk's
2026-11-30 04:57 UTC review explicitly did not approve the scope
or budgets. Both agreements remain required.

*Proposed #456 interim decision (2026-11-29, #469; not effective):* suppress only
the CAD free-scale agreement diagnostic in expo mode, leaving D-007/D-039,
registration, observed verdicts and M2 behavior unchanged elsewhere. Tabeen
agreed in his 05:12 UTC review on 2026-11-30, citing 7/10 correct parts flagged;
Dalwalyk requires explicit agreement first. Until both agree and the decision
lands, retain the diagnostic. #456 remains open. No absence of a diagnostic
establishes accuracy. Add an expo-only omission test if the policy is approved.

*Outcome (2026-11-30 UTC):* [Tabeen's review of #469](https://github.com/proofshape/proofshape/pull/469)
at 05:12 UTC and [Dalwalyk's explicit agreement](https://github.com/proofshape/proofshape/pull/469)
at 06:41 UTC settle all three proposals: the runbook's finite usage maximums (with
both Gemini lanes enabled), the expo-only #456 diagnostic omission, and the expanded
supervised Stage B scope. The limits remain hard caps, not measured capacity or
permission to spend. #469 merged as `7cd8b44` on both code approvals; this follow-up
records and implements the separately agreed policy. On merge of this follow-up,
the Stage B amendment and narrow omission take effect. No public access before
Stage A, no general expo access before verified B/C and separate authorization.
#456 stays open for the measured reliability fix; D-084, registration and all
verdict rules remain unchanged.

---

**D-073 · G-04: the board reference's σ_floor, from heights only, is 0.86 mm — edges are not
yet trustworthy enough to include.** (2026-11-16, corrected same-day on review)
Real chain (R-01 → R-02 → R-04/R-23 → `cad_size_check.build_report`, extended for caliper truth
and G-06's measured board pitch) run on all six G-02 specimens (`fixtures/data/g04_board_error/
g04-board-error-evidence.json`), confidence filter `--min-confidence 1.0001` (D-045).

**This decision originally reported σ_floor = 7.52 mm from pooled edges and heights.** Review
on PR #348 (@TabeenRaoof) re-ran the identical chain on the identical photos and got different
edge numbers (board scale agreed to 4 decimals; edges did not) and traced it to two real,
pre-existing bugs this story's extension newly depends on, neither invented by this review:

1. `measure_prism`'s edge length is the 2nd–98th-percentile point extent along the edge, which
   reads a perfect, noiseless, reconstruction-free prism about 4% short of its true corner-to-
   corner length by construction (confirmed by sampling each G-02 CAD's own walls densely with
   no noise at all and running `measure_prism` on that alone). A caliper reads corner to corner;
   this convention mismatch alone explains most of g02_06's "consistent" negative edge errors.
2. `_fit_rigid_2d`'s exhaustive discrete pose search can land in a visibly wrong pose for a
   right triangle (g02_03) and the square (g02_01), confirmed against the point cloud directly,
   and is not stable run to run on identical input — tiny reconstruction differences can flip
   which discrete candidate scores best, landing a qualitatively different pose, not just a
   numerically close one. This is why the original run and the review's re-run disagreed by
   whole millimetres on individual edges while agreeing on the (robust, averaged) board scale.

Both make every edge-level number untrustworthy right now, for every specimen, not only the
symmetric/near-regular ones this decision originally named. **Fixing them — corner-to-corner
edge measurement via fitted-wall-line intersection, and a pose search that cannot land wrong on
these shapes — is real, open work, filed as R-37, not attempted here** (per the review's own
suggested path: report what can be trusted, record the gap honestly, rather than ship a number
from a known fitting artifact).

**Height has no such dependency** (it comes from the top-face point-density peak, computed
before `_fit_rigid_2d` ever runs) and is the only feature this decision now trusts:

| Specimen | Board scale | Height error (mm) |
|---|---:|---:|
| g02_01 (square, 15 mm) | 0.9947 | −0.76 |
| g02_02 (rect, 25 mm) | 0.8311 | **excluded entirely** — see below |
| g02_03 (triangle, 20 mm) | 0.9984 | −0.40 |
| g02_04 (pentagon, 25 mm) | 0.9976 | +0.86 |
| g02_05 (hexagon, 35 mm) | 0.9970 | −0.14 |
| g02_06 (rect, 40 mm) | 0.9959 | +0.61 |

Pooled over the 5 included heights: mean error **+0.03 mm**, **σ_floor_mm (95th percentile,
nearest-rank) = 0.86 mm**, equal to `max_error_mm` here — with n = 5, nearest-rank p95 is the
maximum, reported alongside rather than implied to be a finer-grained percentile than 5 points
support.

*Run-to-run noise, found by the review's independent re-run, not investigated further here:*
the reviewer's re-run agreed with these heights to within 0.03 mm on four of five specimens,
but `g02_05` read +0.14 mm against this run's −0.14 mm — a 0.28 mm swing, plausibly the top-face
search's 0.5 mm histogram bins. It doesn't change `sigma_floor_mm` here, but ~0.3 mm of run-to-
run noise is a third of 0.86 mm, worth keeping in mind as a lower bound on how tight this figure
can get without addressing the histogram bin width too.

*Conditions this holds under:* landscape phone stills (G-08's capture convention), the board
reference only (not app capture, not the sheet/card references — G-10's job), R-01's raw point
cloud (not the R-07/R-08 mesh), **heights only — edges are an open gap, not covered**.
*Why not the originally-reported 7.52 mm:* that number was itself a measurement artifact (the
two bugs above), not a real, reproducible finding about the board reference — reporting it
without the review's reproduction attempt would have been reporting noise as signal. 0.86 mm is
the smallest the real evidence currently supports; it is likely optimistic (n = 5, no edges),
not a claim that the board reference's true floor is this good.
*What 0.86 mm covers, stated precisely because R-16 and I-07 will read this literally:* 0.86 mm
is σ_floor **for out-of-plane (height) features on the board reference only.** At the time
D-073 was recorded, in-plane features — edge lengths and wall positions — had no measured floor
and were pending R-37. **D-078 now closes that gap with an independently rerun in-plane
σ_floor of 5.278 mm; D-073 remains authoritative for heights only.** Concretely, the bullets
below describe the historical pre-R-37 state and must not be read as the current in-plane rule:
- **R-16** judges in-plane comparisons (e.g. s-04's B–C leg, a 60 mm in-plane length) as
  **insufficient-evidence**, not within/out-of-tolerance against 0.86 mm — that story's own
  criteria already provide for this case.
- **I-07**'s `max(σ, σ_floor)` does **not** apply 0.86 to in-plane deviation (most Observed
  vertices are wall vertices, i.e. in-plane) until R-37 lands and a real in-plane figure exists.
- "Does not trigger M3's fallback" holds **for height tolerances only** — M3 ("every demo
  tolerance is set from it") is met for height, not for in-plane, which remains ungated.
- One interim bound for in-plane *scale* (not edge localisation) exists already in the board-
  scale column above: 0.9947–0.9984, i.e. −0.16% to −0.53% over the board's own span. That is a
  separate, smaller claim than an edge-localisation σ_floor and is not this decision's result.
*g02_02, with the real root cause named (not "the alignment didn't converge"):* one frame,
`IMG_4665`, has a median per-corner residual of 124.8 mm against every other frame's single
digits; R-23's unweighted least-squares has no per-frame outlier rejection, and
`metric_alignment.main` prints `PASS` with no residual threshold at all, so this failure would
reach the live service silently today. Dropping that one frame gives board scale ≈0.99, in line
with every other specimen — confirming the raw reconstruction is fine and the fault is R-23's
solve. **Filed as R-38**: a per-frame-rejecting R-23 solve, plus a real residual threshold
(`metric_alignment.main` stops printing unconditional `PASS`), with the question of whether that
threshold should also expand the `Unverifiable` verdict beyond its current intake-time-only use
(`docs/glossary.md`) left as R-38's own explicit design fork, not assumed here either way. This
matters beyond G-04: R-36 serves live sessions through this exact chain.
*Design note, scoped deliberately:* the pitch correction for G-06's measured (anisotropic)
board pitch is applied only inside `cad_size_check.py`'s new `apply_board_pitch_correction`,
never inside `recon/metric_alignment.py`, which R-23's live alignment also depends on — a future
story touching R-23's alignment should see this rather than rediscover it. Unaffected by the
edge-measurement finding above (pitch correction is a pre-`_fit_rigid_2d` coordinate scale, not
part of either buggy step).
*Checked against D-028:* fetched all origin branches on 2026-11-16; D-072 (held on
`recon/R-36-demo-host`) was highest anywhere, so D-073 was free.
*Related, checked, not a problem here:* GitHub issue #356 (@TabeenRaoof, found during R-36's
pre-check) found `cad_size_check`'s candidate-region blob selection can pick a low pile of
stray points instead of the part on low-resolution, few-frame phone-style captures. Checked
G-04's own six runs against it: every measured height lands in the right ballpark for its
specimen (a stray-point blob would read near zero), and none raised the error #356 reproduces.
Likely because G-08's captures (5712×4284, 25–30 stills) are far denser than the 480×640/10–16-
frame captures #356 reproduces on. Not re-investigated beyond this check.

**D-076 · R-16: known-size heights are within tolerance on two independent golden parts;
in-plane comparisons remain insufficient-evidence.** (2026-11-17, revised same day on review)
`scripts/judge_known_size_tolerance.py` judges every known reconstruction-vs-caliper comparison
against D-073's measured height tolerance (0.86 mm, the team-agreed figure recorded as a named
constant, `D073_HEIGHT_SIGMA_FLOOR_MM` — not re-read from a local, gitignored G-04 evidence file
by default, since different machines' own re-runs give slightly different figures from
run-to-run noise; `--evidence PATH` recomputes from one when wanted) by each comparison's
declared `feature_kind`.

*Heights: within tolerance, on two independent parts.* Review on PR #363 (@TabeenRaoof) found
that `fixtures/caliper_g-06.json` already has calipered heights for `s-04` and `s-05` — both on
the board reference, both out-of-plane, both with golden-set reconstructions, and neither in
G-04's `g02_*` set, so judging them against D-073's floor is not circular. Reproduced
independently here (`cad_size_check.build_report` with G-06's caliper features and board pitch,
the same call G-04 uses, on the current board-anchored `load_and_align`): `s-04` board_scale
0.9987, rms 2.078 mm, height error **−0.515 mm**; `s-05` board_scale 0.9982, rms 2.349 mm, height
error **−0.207 mm** — matching the reviewer's own −0.52/−0.21 mm. Both fall inside 0.86 mm, so
R-04's known-size criterion now has a real two-part answer: **heights within tolerance on two
independent golden parts; in-plane insufficient-evidence pending R-37.** Caveat, stated not
hidden: `s-04`'s −0.515 mm sits only 0.345 mm inside the floor, while D-073 separately notes
about 0.3 mm of run-to-run noise in the top-face search the height comes from — and two parts is
two parts, not a study.

*In-plane: insufficient-evidence, now including every known comparison, not just one.* R-04's
original comparison (PR #39: s-04's B-C leg, reconstruction 60.27 mm vs. caliper mean 60.011 mm,
+0.259 mm) is an edge length. G-06's own edges — s-04's three legs (nominal 26/60/65 mm) and
s-05's four wall edges (nominal 30 mm each) — are comparisons too, listed so they're shown
considered rather than missed; their real `cad_size_check.build_report` differences run from
−0.36 mm to −8.76 mm, confirming (not just by tolerance-absence but by D-073's own independently
flagged `measure_prism`/`_fit_rigid_2d` bugs, pending R-37) that these numbers aren't trustworthy
regardless of what any floor said. All eight land **insufficient_evidence**: D-073 has no
in-plane floor yet, so the only honest verdict is that one, never a pass/fail dressed up from a
tolerance this story would otherwise have to invent (D-003).

*No other specimen comparison exists to judge.* G-03 produces caliper-vs-CAD readings
(fabrication accuracy, not a reconstruction comparison); G-04's own six `g02_*` height-error
figures (D-073's table) are the data `sigma_floor_mm` was computed *from* — judging them against
a threshold derived from themselves would be circular, not a real validation, so they are not
treated as additional specimen comparisons here. R-22's older s-04/s-05 shrinkage comparison used
the pre-R-23 camera-centre alignment, superseded by R-04/R-23's board-anchored one; it is closed
investigative work, not a current known-size comparison.
*Recorded back in `stories/R-04.md`'s notes* per this story's own acceptance criteria, so R-04's
known-size acceptance criterion has a final, traceable answer instead of a permanent forward
reference.
*Checked against D-028:* fetched all origin branches on 2026-11-17; D-075 (held on
`recon/R-38-per-frame-rejection`, unmerged) was highest anywhere, so D-076 was free.

---

**D-074 · C-17 order sheets use landscape A4, embed the D-034 board at 1:1, and put per-order marks in a right-side panel.** (2026-11-16)
The browser-generated sheet is 297 × 210 mm (A4 landscape). The existing 200 × 150 mm
`fixtures/charuco_board.pdf` page is embedded unchanged at physical 1:1 with its lower-left
corner at x=5 mm, y=30 mm. That keeps the 160 × 120 mm calibration pattern exactly the size D-034
and R-02/R-03 expect. The browser copy is accepted only when its SHA-256 is
`1b64d0328a7551da20fee6ccf5c6edacd5f48858be4004dffb093a60c9c9a354`.

The per-order panel begins at x=212 mm, clear of both the board page and the A4 edge. It contains:
the printed order code; a 52 × 52 mm QR code encoding **only that order code**; a **Board +X**
arrow pointing left-to-right, parallel to the board's square columns; and the explicit instruction
**Print at Scale: 100%**. The QR is context/binding for the printed sheet only; C-17 does not add
QR reading or service-side sheet/session verification.

*Why A4:* C-17's source board page is 200 × 150 mm. A4 landscape leaves enough width for a
separate per-order panel without scaling or redrawing the board, while keeping a clean measurable
paper outline for the scale-integrity checks in D-034/manual §3. The generator stays entirely in
`capture/`, so printing works without a GPU endpoint once an order code exists.
*Libraries:* `pdf-lib@1.17.1` embeds the existing PDF page and writes the added marks;
`qr@0.7.2` supplies a zero-dependency QR matrix that C-17 draws as PDF vector rectangles.
*Checked against D-028:* D-072 was held by PR #340 and D-073 by PR #348 when this number was
chosen. An open-PR/code search on 2026-11-16 found no D-074, and current `main` still has no
D-074 before this close-out.

**D-075 · R-38: R-23's alignment solve now rejects per-frame outliers; the residual gate is
8.0 mm, measured against all 11 real captures available.** (2026-11-16)
`recon/metric_alignment.py`'s `solve_similarity` had no per-frame outlier rejection — found on
G-04/PR #348 review (@TabeenRaoof), D-073: one bad frame (`g02_02`'s `IMG_4665`, median per-
corner residual 124.8 mm) pulled the whole board-anchored fit's RMS residual to 23.3 mm, and
`metric_alignment.main` printed `PASS` unconditionally, with no threshold at all.

New `solve_similarity_rejecting_outlier_frames` (`recon/metric_alignment.py`): iteratively
solves, takes each present frame's *median* point residual, MAD-trims across those per-frame
medians (the same robust-fit style as `cad_size_check.fit_board_plane`), and drops the single
worst frame if it clears `reject_sigma_k` MAD-widths above the group's median — repeating up to
`DEFAULT_MAX_FRAME_REJECT_ITERATIONS=4` times, never below `MIN_FRAMES_AFTER_REJECTION=2`
distinct frames. `align_board_geometry` now calls it instead of `solve_similarity` directly;
`BoardAlignmentResult` gains `rejected_frame_names` and `per_frame_residual_mm` (written into
`metric_alignment.json` too). `metric_alignment.main` gains `--max-residual-mm` and a real
`FAIL`/exit-1 path instead of unconditional `PASS`.

**The real sweep (`reject_sigma_k=8.0`, every available real capture, no VGGT re-run needed —
all 11 already cached on disk). "Worst/threshold" is the worst frame's own median residual
divided by the first-iteration MAD-trim threshold — how close each capture came to rejecting
anything, not just whether it did:**

| Capture | RMS before fix (mm) | RMS after fix (mm) | Rejected frame | Worst/threshold |
|---|---:|---:|---|---:|
| **s-01** | **2.545** | **2.101** | **`IMG_3927.jpeg`** | **1.04** |
| s-02 | 3.019 | 3.019 | none | 0.56 |
| s-03 | 1.608 | 1.608 | none | 0.62 |
| s-04 | 2.080 | 2.080 | none | 0.51 |
| s-05 | 2.351 | 2.351 | none | 0.64 |
| g02_01 | 3.914 | 3.914 | none | 0.56 |
| **g02_02** | **23.353** | **1.863** | **`IMG_4665.JPG`** | **8.38** |
| g02_03 | 2.155 | 2.155 | none | 0.68 |
| g02_04 | 2.732 | 2.732 | none | 0.65 |
| g02_05 | 3.190 | 3.190 | none | 0.45 |
| g02_06 | 3.789 | 3.789 | none | 0.42 |

`g02_02`'s fix matches Tabeen's own manual estimate (RMS ≈1.86 mm after dropping `IMG_4665` by
hand) almost exactly, and the worst/threshold ratio (8.38) separates it by a wide margin from
every other capture.

**`s-01` is a genuine but borderline rejection, not a second confirmed-clean-margin case like
g02_02 — stated precisely, not oversold.** Its worst frame (`IMG_3927.jpeg`, 7.15 mm) clears the
threshold (6.88 mm) by only ~4%, a 1.04 ratio against every other clean capture's 0.42–0.68.
Review on PR #358 re-ran this independently and got 7.16/6.99 = 1.02 — close enough to confirm
the same conclusion, but the two runs' own ~0.01–0.03 mm-level differences (consistent with the
~0.3 mm run-to-run noise D-073 already noted for `measure_prism`'s top-face search, a different
but related floating-point/VGGT non-determinism) mean a future re-run could plausibly land
`s-01` on either side of the line. The effect either way is small and harmless: `s-01`'s scale
moves about +0.13% and its RMS goes from 2.545 to 2.101 mm. Kept as a rejection here because it
clears the line as measured, not because it's an obviously-bad frame the way `IMG_4665` is.

Every clean-after-fix result falls in **1.6–3.9 mm**. `DEFAULT_MAX_RESIDUAL_MM = 8.0 mm`, about
2x the highest of those (3.914 mm) — comfortable margin above real clean results, while far
below the ~23 mm the real g02_02 failure produced before rejection, so the gate would have
caught it even without the rejection fix alone.

*Why `reject_sigma_k=8.0`, not swept separately as its own parameter:* the same value correctly
separates the real g02_02 case (124.8 mm, worst/threshold 8.38, an unambiguous outlier) from the
9 unambiguously-clean captures (worst/threshold 0.42–0.68) without any false rejection among
them. `s-01` sits right at the boundary (1.04) rather than cleanly on either side — confirmed
live, not assumed to generalize from one case, and not claimed to be a crisp separation in every
instance.
*Known limit, found and recorded, not hidden:* the per-frame rejection is a single-shot
threshold on the initial (uncorrected) solve's residuals. If a single frame's corruption has
enough leverage to distort that initial solve severely (confirmed separately: an extreme,
~2x-true-depth synthetic corruption can collapse the fitted scale toward zero, at which point
the corrupted frame's own residual can shrink rather than stand out), this design will not
recover it. The real g02_02 failure (scale pulled to 0.83, not collapsed to near-zero) is well
within what this design handles; a future, more severe failure mode is not guaranteed to be.
Separately, the MAD-trim threshold has no absolute floor — on a capture whose own clean frames
happen to agree very tightly (`s-03`'s threshold is 4.62 mm), a frame only a few mm off could
still be rejected. That costs a frame's worth of observations, not correctness, so it's left as
is, not a bug.
*Rejected frames must stay excluded through every later stage too, not only alignment — this
took two review rounds to get right, and both rounds' real findings are kept here, not
smoothed over:*

Round one (@TabeenRaoof): `rejected_frame_names` was written to `metric_alignment.json` but
nothing downstream read it, so a rejected frame's depth — exactly the bad data the rejection
found — still reached `tsdf_fusion.fuse_run`. Confirmed live: once g02_02's alignment was fixed
in isolation, fusion then failed outright on `IMG_4665`'s own depth (R-30's per-frame
re-anchoring correctly refused it), with an error that didn't name the real cause.

**The first fix for this was itself wrong, and review caught it (round two, @TabeenRaoof and
@mbj1994):** it removed the rejected frame from `fuse_run`'s arrays entirely, shrinking the frame
axis. `provenance_run` and `completion.choose_view_frame` both index frames by *position* into
`poses.npz`'s own full list, so this silently misaligned every frame after the rejected one —
surfaced as `provenance_run` crashing on a `corrected_extrinsic.npz` shape mismatch, which is
worse than the round-one bug (that one failed loudly at fusion; this one would have failed, or
silently misattributed observations, one stage further in). Fixed properly: `fuse_run` and
`provenance_run` both now mark a rejected frame's pixels untrusted (`valid_depth`/
`trusted_pixel_mask` set `False` for its rows) without ever changing the frame axis's length —
`reanchor_frames_to_board` gained a `skip_frame_indices` parameter so it doesn't also try (and
correctly fail) to fit a per-frame correction on a frame already known bad. `corrected_
extrinsic.npz` is now always written at the same length `poses.npz` has, rejected frame
included, holding just its unreanchored global-alignment value.

**Confirmed for real this time, the whole way through, not assumed from a scratch-file
check:** ran `metric_alignment.load_and_align` → `tsdf_fusion.fuse_run` →
`mesh_cleanup.cleanup_run` → `provenance.provenance_run` on g02_02's actual captured data, in
that order, exactly as `run_reconstruction_pipeline` does. Alignment: 1.863 mm, `IMG_4665.JPG`
rejected. Fusion: succeeds, `frame_count=30` (not shrunk). Provenance: succeeds,
`extrinsic_source="reanchored"` (confirms it read fusion's real `corrected_extrinsic.npz` with
no shape error), `observed_fraction≈0.887`. Separately, `cad_size_check.build_report` on this
same alignment gives a board scale of 0.9989 and a height of −0.17 mm against caliper truth —
inside D-073's 0.86 mm σ_floor. `g02_02` rejoining G-04's aggregate (still a follow-up, not done
in this story) now has real evidence across the *entire* live chain, not just one downstream
measurement script.
*The live service never checked the residual either, only the CLI did (review on PR #358,
@mbj1994):* `recon/service.py::run_reconstruction_pipeline` called `metric_alignment.load_and_
align` directly and went straight to fusion, never through `metric_alignment.main`, so
`--max-residual-mm` only ever existed on the command line. A live session whose post-rejection
RMS still exceeds `DEFAULT_MAX_RESIDUAL_MM` now raises the pipeline's existing
`metric_alignment_failed` error right after alignment, before fusion ever starts.
*Design fork, decided explicitly (not assumed either way):* the residual-threshold failure is
`metric_alignment.main`'s own new `FAIL`/exit-1, **not** wired into the `Unverifiable` verdict.
No verdict-computation code exists anywhere in the repo today (`GET /v1/sessions/{id}/verdict`
unconditionally 404s "not available yet"), so there is no existing intake-time setter to extend
by analogy — expanding `Unverifiable`'s definition (`docs/glossary.md`, currently "declared at
intake, before any photo") to also cover a post-reconstruction alignment failure would be a
semantic/spec decision for whoever builds real verdict logic, not a code hookup this story can
make safely. `recon/service.py`'s `VerdictResult.declared_at` already has an unused
`"post_reconstruction"` enum value that looks purpose-built for exactly this — flagged for that
future story, not acted on here.
*What's given up:* none of G-04's own aggregate is re-run or changed by this story (explicitly
out of scope per R-38's acceptance criteria) — `g02_02` could now rejoin it, but that is a
follow-up, not done here. `s-01`'s newly-rejected frame changes more than its
`metric_alignment.json`: its fused mesh and provenance output also now leave `IMG_3927.jpeg`
out, the same as g02_02's does for `IMG_4665.JPG`. Other stories' historical numbers computed
from the old (unrejected) s-01 alignment, fusion or provenance are not retroactively audited or
corrected here.
*Checked against D-028:* fetched all origin branches on 2026-11-16; D-074 (held on
`capture/C-17-order-sheet-impl`) was highest anywhere, so D-075 was free.

---

**D-077 · G-07: per-vertex sigma weakly but genuinely predicts per-vertex *scatter* (k ≈ 0.25) —
but I-07/I-09 need a different, larger k ≈ 0.70 for the total-error formula they actually use.**
(2026-11-17, revised twice on review — PR #367, @TabeenRaoof and @mbj1994)

`scripts/g07_reliability_curve.py` runs the R-04 (alignment) → R-07 (TSDF fusion) → R-08 (mesh
cleanup) → R-09 (provenance) → R-10 (uncertainty) chain **fresh, every run** for every
board-reference specimen with independent caliper height truth (`s-04`, `s-05` from G-06;
`g02_01`–`g02_06` from G-03), pairing each near-top-face Observed vertex's own R-10 sigma with
its *signed* height-above-board error against caliper truth — 1494 pairs across all 8 specimens.

*Two real bugs found by review, independently reproduced here before touching any code, not
taken on faith:*

1. **The first version's `g02_02` figure (3.84 mm) came from a stale cached alignment, not an
   unpatched code path, as the first version of this decision wrongly claimed.** Checked
   directly: `g02_02`'s cached `metric_alignment.json` carried `"alignment_anchor": "in-scene
   ChArUco board geometry (R-23)"` — it *is* R-23's board-anchored output, just written before
   R-38 merged. Re-running `metric_alignment.load_and_align` fresh gives **RMS residual
   1.863 mm**, `IMG_4665.JPG` rejected — not 23.35 mm. `ensure_pipeline` silently trusted
   whatever was already on disk. Fixed: it now calls `load_and_align` + `write_alignment`
   unconditionally every run (the same two calls `recon/service.py`'s live path makes) and
   rebuilds the entire mesh pipeline from that fresh alignment (`shutil.rmtree`s `mesh/` first).
   No specimen needs excluding; the "legacy align_camera_centres path" claim in the first version
   of this decision was simply wrong.

2. **The pooled correlation mixed each specimen's own systematic offset with its per-vertex
   scatter, and sigma only claims to predict the scatter.** Independently reproduced: each
   specimen sits at a near-constant *signed* offset from its own caliper height (`s-04` −0.73 mm,
   `s-05` +0.46 mm, `g02_01` +0.23 mm, `g02_02` +0.12 mm, `g02_03` −0.51 mm, `g02_04` +0.15 mm,
   `g02_05` +0.17 mm, `g02_06` +0.65 mm — all within D-073's 0.86 mm height floor), with much
   smaller vertex-to-vertex scatter around that offset (MAD 0.04–0.25 mm). The two biggest
   offsets (`s-04`, `g02_06`) happen to have the lowest median sigma, which is what made the
   *pooled* absolute-error correlation negative (r = −0.30, reproduced here, close to the first
   version's −0.22 to −0.32). R-10's sigma is the spread of depth residuals **at a vertex** — it
   structurally cannot see a whole-part offset; that is `max(sigma, sigma_floor)`'s job (D-073),
   specifically sigma_floor's. Removing each specimen's own median error before pooling
   (`specimen_offsets_mm`/`scatter_pairs`) reverses the sign: **Pearson r = +0.24**, and mean
   scatter rises across five of six increasing-sigma bins (0.053 → 0.111 → 0.100 → 0.156 → 0.186
   → 0.243 mm — one small non-monotonic dip, not a clean monotone, but the overall trend is
   clearly upward, not flat or falling).

*The real conclusion: sigma shows a real, if modest, positive relationship with per-vertex
scatter once the offset is removed — the first version's "weak negative correlation, sigma does
not predict error" was an artefact of pooling offset and scatter together, not the honest result
it was presented as.* **k at 95% coverage on the scatter-only pooling = 0.243.** This is a
genuinely surprising direction: the planning prior of 3 assumed sigma *understates* real error,
needing a 3x safety margin; this measurement says the opposite — sigma *overstates* real
per-vertex scatter by roughly 4x. One concrete reason, independently reproduced: each fused
vertex's sigma is the spread of a *single* depth residual, while each vertex typically averages
25–29 of them (`residual_count`, read from `sigma_mm.npz`) going into its final position —
dividing sigma by √(residual_count) gives r = +0.30 and a 95th-percentile ratio of 1.27, closer
to (though still well below) 3. **Not proposed as `k`** — nothing downstream stores or serves a
√(residual_count)-normalized sigma, only raw sigma — but it is the clearest available
explanation for why the usable k differs from the planning prior by so much, and is worth
carrying forward into whatever story next revisits this.

**Third real problem, found on the second review round (@TabeenRaoof): the scatter-only k=0.25
and the formulas I-07/I-09 actually use don't match.** D-077's first revision fit `k` on scatter
(offset removed) against raw sigma, and proposed 0.25 as *the* chosen `k`. But I-07's Fail row
(`deviation > tolerance + k·max(sigma, sigma_floor)`) and Pass row (`sigma ≤ tolerance / k`), and
I-09's Unverifiable row (`tolerance < k·sigma_floor`), all apply `k` to **total** deviation
(offset included) against `max(sigma, sigma_floor)` — never to scatter alone against raw sigma.
Checked directly, independently, on this run's own 1494 vertices: a `k` of 0.25 in I-07's Fail
condition is violated by **50% of all vertices, 100% on `s-04` and `g02_06`** (the two largest
offsets) — because `0.25 × sigma` (0.29–0.64 mm per specimen) is smaller than the offsets
themselves (up to 0.73 mm). I-09's Unverifiable threshold would fall to `0.25 × 0.86 = 0.215 mm`,
below every offset this study measured — undoing exactly what `sigma_floor` exists to cover.

**Two numbers, not one, answer two different questions:**

- **k ≈ 0.25** (measured: 0.243, scatter-only, 95% coverage, raw sigma) answers this story's own
  research question — does sigma predict per-vertex scatter — in isolation. Real but modest
  evidence: Pearson r = 0.24 (≈6% of variance), within-specimen correlations individually weak
  and mixed (roughly −0.3 to +0.5 across the 8 specimens).
- **k ≈ 0.70** (measured: 0.688, `consumable_k_estimate`, **total** error against
  `max(sigma, sigma_floor)`, 95% coverage) is the number I-07's Fail/Pass rows and I-09's
  Unverifiable row should actually consume, since that is the exact quantity their formulas use
  — the smallest change that keeps the proposal's §7.2 table and I-07's acceptance criteria as
  written (option 1 of three @TabeenRaoof offered; a formula redesign splitting offset and
  scatter into separate additive terms was also on the table, but changes I-07's own acceptance
  criteria and needs its own decision, not a line here). **I-09 still has a residual gap even at
  k = 0.70**: `0.70 × 0.86 = 0.60 mm`, still below `s-04`'s own 0.73 mm offset — flagged
  explicitly in `I-09.md`, not resolved here, since fixing it is either a higher `k`, a higher
  `sigma_floor`, or a design change to the Unverifiable row itself, each a real tradeoff for
  whoever claims I-09.

Both are provisional, not settled calibrations — the evidence behind either is a first
measurement (8 specimens, ~1500 vertices), worth re-running with more data, not a number to stop
questioning.

*Caveats, stated not hidden:* `error_mm` compares each vertex to **one** caliper reading per
specimen; real top-face vertices span genuine surface geometry a single-point reading can't
distinguish from reconstruction noise. Near-top-face vertex selection is a percentile cut on each
mesh's own observed-height distribution (53–363 vertices per specimen after R-08's decimation +
R-09's Observed-only filter), not `measure_prism`'s density-peak method — necessary on data this
sparse (confirmed empirically: the density-peak search raises "too few points" on these meshes),
but a different methodology than G-04's own. Only 8 specimens, ~1500 vertices total. The script's
own regenerated alignment/mesh/provenance/uncertainty outputs are written to this story's own
`fixtures/data/g07_reliability/<specimen_id>/`, not into the shared `fixtures/data/recon_runs/`
in place (an earlier revision did exactly that, risking silently deleting another story's own
cached R-07 outputs on a machine that keeps them there — caught on review, round two).

Recorded back in `stories/G/G-07.md`'s notes, and in `stories/I/I-07.md` and `stories/I/I-09.md`
(both now cite `k ≈ 0.70`, not the scatter-only 0.25, with I-09's own residual gap stated
explicitly), per this story's own acceptance criteria.
*Checked against D-028:* fetched all origin branches on 2026-11-17; D-076 (held on `main`) was
highest anywhere at the time of the first version of this decision, unchanged on this revision.

---

**D-078 · R-37: the board reference's measured in-plane σ_floor is 5.278 mm; D-073's
out-of-plane height floor remains 0.86 mm.** (2026-11-17, PR #364)

R-37 fixed the two edge-measurement defects that forced D-073 to leave in-plane features
unmeasured: `measure_prism` now measures each footprint edge corner-to-corner from adjacent
robust fitted-wall intersections, and `_fit_rigid_2d` uses a whole-outline pose search with a
scale-free edge-length-pattern tie-breaker for scalene polygons. Real-data review also exposed
and fixed two integration problems before this decision was accepted: sparse outlier bridges
could make the largest 2-D connected blob span most of the board, and direct-script execution
could import a stale `recon` package instead of the checked-out branch. The G-04 measurement
entry point now pins imports to the checkout and refuses mixed/stale code.

@dalwalyk reran the existing G-04 real-data chain on R-37 head `035baa2` twice using
`python scripts/measure_g04_board_error.py ...`, then once more through the module-import
entry style. **All three outputs were byte-identical.** All six G-02 specimens completed:

| Specimen | Rotation | Edge ratios (measured/CAD) |
|---|---:|---|
| g02_01 (square) | 34.16° | 1.103, 0.849, 0.848, 0.932 |
| g02_02 (rect) | −177.37° | 0.989, 0.955, 0.986, 0.951 |
| g02_03 (triangle) | 44.60° | 1.070, 1.015, 1.115 |
| g02_04 | 168.94° | 0.898, 0.931, 1.009, 0.955, 0.996 |
| g02_05 | 25.96° | 0.901, 0.960, 0.933, 0.927, 0.944, 0.928 |
| g02_06 | −174.68° | 0.966, 0.959, 0.954, 0.954 |

The corrected `in_plane_summary_r37` contains **11 unambiguous edge comparisons**, no excluded
specimens, signed mean error **−0.108 mm**, nearest-rank p95 absolute error
**σ_floor_mm = 5.278 mm**, and **max_error_mm = 5.278 mm**. The p95 implementation itself was
also corrected during review to the true nearest-rank index `ceil(0.95 * n) - 1`, with an
N=12 regression that distinguishes it from the previous formula.

The height result did not regress: the same run reports mean height error **−0.002 mm** and
`sigma_floor_mm = 0.856 mm`, consistent with D-073's rounded **0.86 mm** out-of-plane floor.
Therefore D-073 remains authoritative for board-reference heights, while **this decision
supersedes only D-073's statement that in-plane features have no measured floor yet.**

*Interpretation:* 5.278 mm is not a claim of high in-plane accuracy; it is the measured floor
the evidence supports. Per the project rule, a large measured floor is recorded rather than
tuned downward. Any downstream story that previously returned `insufficient_evidence` solely
because D-073 lacked an in-plane floor (notably R-16/I-07 consumers) must rerun its own
comparison against the fixed R-37 measurement path before changing a verdict; historical
pre-R-37 edge numbers are not retroactively treated as valid.
*Conditions:* same as G-04/D-073 — landscape phone stills, board reference, R-01 raw point cloud
rather than the cleaned mesh, G-06 measured board pitch, and the current board-anchored
alignment path including R-38's frame rejection.
*Evidence:* PR #364 comment by @dalwalyk, 2026-11-17; owner-local
`fixtures/data/g04_board_error/g04-board-error-evidence.json`.
*Checked against D-028:* D-077 is held by G-07/PR #367; an open-PR search found no D-078 use,
so D-078 was free.

---

**D-079 · One critical intake-floor failure makes the whole order Unverifiable; non-critical features do not trigger it at intake.** (2026-11-17, I-10)

I-09 flags features independently, but the frozen `VerdictResult` has one verdict for the whole
order/session. I-10 resolves that mismatch conservatively: if any critical `hole`/`edge` is
below its measured `k * sigma_floor` threshold, the order-level verdict is `Unverifiable` at
intake. The same outcome applies to a critical axis-ambiguous `face`/`overall` only when its
valid tolerance is below the larger of the two measured thresholds used by I-07's global v1
verdict path: `max(0.70 * 0.86, 0.70 * 5.278) = 3.6946 mm`. I-09 still reports that feature as
`refused` because intake does not know its axis; I-10 is not choosing an axis, only recognizing
that I-07 applies both vertex pools to every named feature and the current method path cannot
reach Pass for that requirement. Other refused, malformed or unrecognised features are not
relabelled. Every blocked critical feature is named in `reason_codes`; no geometry region
contributes because no photo or reconstruction exists yet.

A feature explicitly marked `critical: false` does **not** make the order Unverifiable at
intake, even if its own `intake_check` entry is `unverifiable`. I-07 currently still evaluates
any feature with a valid tolerance after capture, regardless of `critical`, so a non-critical
feature can still affect a later post-reconstruction Rescan/Fail. I-10 does not change that I-07
behavior; this sentence records the distinction instead of calling such features purely advisory.

*Why:* returning Pass or Fail while one critical requirement is outside the method's measured
capability would dress an incomplete inspection up as complete. Sending a requirement that the
current method path cannot Pass into repeated capture would instead produce endless Rescans. The
single overall enum has no honest partial-Pass state, so the whole critical inspection is routed
to a CMM before capture.

*D-004 still applies:* no CAD means no verdict. Creating a capture session is not blocked; if
one is created anyway, `getVerdict` returns the same intake Unverifiable result immediately and
reconstruction cannot upgrade it to Pass or Fail.

*Contract effect:* I-10 adds optional `Order.verdict` using the existing `VerdictResult` schema.
This is D-031-governed and needs both other members' approval plus the sprint-boundary merge
rule, unless a separate exception is recorded.

*Checked against D-028:* D-079 was unused on `main` and every open PR branch checked before
this implementation.

---
**D-080 · v1 expresses D-005's hard rule mesh-wide, not per-feature: a hidden defect on
Unobserved/Inferred geometry does not change a verdict a session's real, measured evidence
would otherwise Pass.** (2026-11-18, PR #384)

No code anywhere in v1 binds a named spec feature to actual CAD geometry (I-07's own "what a
region is in v1" note, `inspect/inspection/verdict.py`) -- `compute_verdict` judges every
feature against the same global per-vertex measurement; binding a feature to a specific region
is the Tier 3 extension, not built yet. So proposal 7.2's "a critical region is Unobserved"
Rescan row can only be expressed at the whole-session level in v1: either some Observed,
measured data exists (the verdict proceeds from it) or none does at all (Rescan,
`{name}_not_seen`). A defect that happens to land only on Unobserved or Inferred geometry is,
by design (D-062, I-06's `compute_deviation`), never measured there (`deviation_measured == 0`)
and so cannot numerically affect Pass/Fail -- that is the real guarantee D-005 gives in v1, and
`tests/test_hard_rule.py` (I-08) confirms it structurally: `compute_verdict`'s output is
byte-for-byte identical with and without such a hidden defect planted.
*Why:* this was implemented in I-07/PR #379 and not objected to across two reviewers' four
review rounds, but was never recorded as its own decision -- caught on I-08's own review
(@mbj1994, PR #384): a story file's working note is not a team decision, and I-08's acceptance
criterion 3 ("produces Rescan... the table's third row") was written against the literal
proposal table, before this mesh-wide reduction existed in code or was reviewed on its own
terms. This decision gives that reduction the standing I-08 asked for, and I-08.md's criterion 3
is restated to the invariant v1 can actually express, rather than left reading as unmet.
*Conditions:* v1 only -- once Tier 3 binds a named feature to actual CAD geometry (per-feature
region tracking), a defect hidden specifically within *that* feature's own Unobserved region
becomes expressible, and this decision's mesh-wide reduction no longer applies.
*Evidence:* PR #384 review (@mbj1994), 2026-11-18; `inspect/inspection/verdict.py`'s
`observed_measured`/`has_observed_data` logic (PR #379); `tests/test_hard_rule.py`'s
identical-output comparison (PR #384).
*Checked against D-028:* fetched all origin branches on 2026-11-18; D-079 (held by
`inspect/I-10-unverifiable-path-impl`) was highest anywhere, so D-080 was free.

---

**D-081 · A-09's report-narrative generator independently pins Gemini Flash-Lite, and builds
only the generator, not the contract wiring.** (2026-11-18)
`recon/report_narrative.py` pins `gemini-3.5-flash-lite` as its own `MODEL` constant, following
A-01/A-03/A-13's own precedent (D-055, D-067, D-068): a stable Developer API snapshot, never
`-latest`, named independently rather than importing another story's constant, even though all
four currently agree on the same snapshot. On an invalid, blocked, timed-out or failed reply --
or a reply containing an invented tolerance/accuracy/sigma figure, checked by the generator
itself rather than trusted from the prompt alone -- it falls back to a deterministic templated
paragraph built from the same `VerdictResult` fields, distinguished from a real model narrative
only by `NarrativeResult.source`/`reason`. This story is split into two pull requests: this one
builds the generator and its tests only; a second, separate pull request will add the actual
`contracts/openapi.yaml` field, the `recon.service` wiring, and the frontend render, raised as
its own explicit D-031 request.
*Why:* `VerdictResult`'s only `x-proofshape-extends-at` marker (D-032) is scoped to the tolerance
table/`k`/`σ_floor`, not narrative text, so serving this narrative at all is a genuine contract
change needing both other members' approval at a sprint boundary (D-031) -- not something to fold
unilaterally into the story that also builds the generator. Splitting lets the generator (which
touches no frozen file) merge now under the ordinary one-approval rule, while the contract
change is raised properly and on its own. A narrative is never simply withheld on failure (unlike
A-01/A-03's checked/unchecked results) because the report's slot must always show something; the
in-code figure check exists because a system-instruction request is not proof the model complied,
and a quiet wrong number in a report is worse than a loud refusal (AGENTS.md's "no silent
failures").
*Conditions:* A-09's own acceptance criteria ("lands exactly in C-15's reserved slot") are not met
by this pull request alone -- the story's `State` stays `Claimed` until the second pull request
lands the wiring.
*Checked against D-028:* fetched all origin branches on 2026-11-18; D-080 (held by `main` and
several other branches) was highest anywhere, so D-081 was free.

---

**D-082 · A-09 v1 serves the deterministic template narrative only; the LLM path is kept as
tested groundwork, not served.** (2026-11-18)
Four rounds of review on PR #387 grew `recon/report_narrative.py`'s safety checks against a
model's free-text explanation: a per-verdict word ban (round 1), figure-check holes closed
(round 1), a direction-phrase gap closed (round 2), a full redesign to a deterministic-
verdict-first structure with a verdict-independent outcome ban (round 3), then a structural
groundedness requirement plus sanitizing buyer-controlled region names/reason codes in the
*deterministic* path too (round 4). Round 5, both `@TabeenRaoof` and `@mbj1994` independently:
ordinary words with no figure and no banned term ("looks perfect", "is unacceptable", "is OK",
"is within limits") still passed a grounded, vocabulary-banned explanation, and negated/prefixed
forms ("**un**acceptable", "**non**conforming") structurally cannot be caught by a word-boundary
ban at all. Both concluded independently that no lexical filter over free prose can guarantee
AGENTS.md's hard rule ("a model's guess must never approve or condemn a component") for an
open-ended explanation sentence. `generate_narrative` (the actual entry point a later PR wires
into `recon.service`) therefore calls only `template_narrative` -- no model, no key, no network
call, and no parameter through which one could be supplied. `generate_llm_narrative`,
`GeminiNarrator`, and every guard built across all four rounds remain in the module, fully
exercised by `tests/test_report_narrative.py` (81 tests), as groundwork for a follow-up story.
*Why:* proposal §7.5 already says "Templated text; an LLM narrative is a Tier 3 add-on" -- v1
serving the templated half only is not a retreat from the proposal, it is what the proposal
itself describes as the floor. Three options were on the table (`@TabeenRaoof`, PR #387): (A)
template-only for v1, keeping the generator as groundwork; (B) a follow-up story that constrains
the model to *selecting* evidence (which regions/reason codes, in what order) from a fixed set,
with Python rendering every word a reader sees, so no model output can state an outcome by
construction; (C) keep free prose and record the residual risk as accepted. (C) was rejected --
AGENTS.md says not to weaken the hard rule "for convenience," and shipping a narrative that
cannot be guaranteed safe is exactly that. (A) now, with (B) as a real follow-up if there is
time, keeps the generative component's groundwork rather than discarding it, while not serving
anything the hard rule cannot back.
*Conditions:* this governs only what `generate_narrative`/v1 serves. If a later story implements
(B) and it is reviewed and found to close the gap by construction, this decision's "template
only" scope is what that story's own review should revisit, not silently expand past.
*Checked against D-028:* fetched all origin branches on 2026-11-18; D-081 (held by this same
branch) was highest anywhere, so D-082 was free.

---

**D-083 · The sheet and card reference tiers are cut; the board is the only reference this
project ships with.** (2026-11-18)
This is bigger than G-10 (its measurement story) not getting done. Proposal §6.1, under "Core
pipeline (Tier 1)," commits to three reference tiers, auto-detected: the ChArUco board, a blank
A4/Letter sheet classified by aspect ratio, and a credit card by its ISO/IEC 7810 dimensions.
The Tier 2 feature list separately names a "blank-sheet fallback reference with wider error
bars," M5 (Fri Nov 13, already past) names "sheet and card tiers" as a feature-complete item,
and the risk table's stated mitigation for "board detection flaky in the field" is exactly
"sheet and card fallbacks." None of that was built, and no story anywhere was ever scoped to
build it (G-10 only measures σ_floor for tiers that already detect — it was never the detection
work itself). Concretely, today: **the board is the only reference tier that exists.** If a
session's board can't be detected, there is no fallback — that session simply has no
dimensional claims (D-003's honest-refusal path), not a session on a sheet or card with wider
error bars as the proposal describes.

Both are markerless by design (glossary: "a blank sheet," "a credit card" — unlike the board's
printed ChArUco pattern), so `recon/board_pose.py`'s `make_board()` and every scale-fixing path
built on it (R-02/R-04) cannot see either one; there is no generic known-rectangle detector
anywhere in `recon/`. `recon/service.py:603` confirms this in the live system:
`reference_tier_used` is hardcoded to `"charuco_board"`, never detected or selected — no
buyer-facing path can reach a sheet or card tier today, even though the contract
(`contracts/openapi.yaml`) reserves `blank_sheet`/`credit_card` as enum values for forward
compatibility. The sprint plan scheduled the detection capability as its own S5 block ("Sheet
and card tiers," 12 days, ending 2026-11-14); it was never built. `stories/README.md`'s working
agreement 4 says anything open past the M5 boundary gets decided, "carried or cut," "never
silently rolled forward."

*Why:* the detection work (contour-based rectangle detection against a known physical size,
classified by aspect ratio for the sheet) is real, new scope, not in any existing story's
estimate. It is past its own M5 deadline, and nothing in the backlog depends on it — no
`Blocked` story names G-10. Building it now would be new Tier-1 feature work this close to Dec
2, for a fallback nothing currently reachable needs. **This cut sits outside the sprint plan's
own §10 cut order** (visual hole filling → … → LLM report narrative never mentions it), so it
is not a cut the plan already anticipated — it must be declared in the final report and the
defense, not discovered there. A session with an undetectable board failing outright, with no
sheet/card fallback, is a real capability gap against the proposal, not a cosmetic one.

*Conditions:* this governs the sheet and card reference tiers only, not the board reference
(G-04, Done) or anything else in the ground-truth lane. If a future need for multi-tier
reference support arises, it needs a new detection story first (scoped separately from G-10's
measurement), and that story should re-open this decision rather than silently reviving G-10 as
written.

*Checked against D-028:* fetched all origin branches on 2026-11-18; D-082 (held by `main`) was
highest anywhere, so D-083 was free.

---

**D-084 · A-02: an `unchecked` A-01 result blocks a Pass, the same as a failed VLM semantic
check — a named trade-off against live-demo availability, not an overlooked one.** (2026-11-19)
`recon/vlm_veto.py`'s `apply_vlm_veto` reads A-01's already-recorded `<session>/vlm_checks.json`
and combines it with `inspection.verdict.compute_verdict`'s own result, in `recon/service.py`'s
`get_verdict`, right before the existing `verdict_result_with_narrative(...)` return. It treats
every one of A-01's sampled frames (`recon.vlm_check.sampled_indices` — frame 0, every fifth
index, the final frame) the same way: a `checked` frame with `screen_photo`, `hands_occluding`,
`lighting_adequate is False`, or `same_part is False` (non-reference frames only) downgrades the
verdict to at least `Rescan`, named by its own `vlm_*_frame_<index>` reason code; an `unchecked`
frame (any reason — `missing_api_key`, `api_timeout`, a blocked or malformed reply, …) does
exactly the same, named `vlm_unchecked_frame_<index>_<reason>`. The combination reuses
`compute_verdict`'s own `{"Pass": 0, "Rescan": 1, "Fail": 2}` rank, via `max(...)`: a veto can
raise a `Pass` to `Rescan` but never raises a `Rescan` to `Fail`, and never touches an already-
`Fail` result — AGENTS.md's hard rule is that a model's guess must never approve or condemn a
component, so a VLM semantic flag can only ever ask for another look.
*Why:* proposal §6.5's own wording is "no session reaches Pass until every sampled frame **has
passed**" — an unchecked frame has not passed, so the literal reading blocks it too, not only an
explicit `screen_photo`/`hands_occluding` failure. `recon/README.md` and this story's own file
both refused to let this be invented silently. The alternative — treating `unchecked` leniently,
as if it were a clean check — was rejected because it would let an outage silently mask exactly
the kind of defect (wrong part, a screen photo) this story exists to catch; this project's
recent precedent (A-09/D-082) is to prefer the safer outcome when a check cannot be run, not the
more convenient one.
*The cost is measured, not hypothetical (review, @TabeenRaoof, PR #396):* of 11 completed real
phone sessions on the demo host (R-36/R-39's own runs), **9 have every sampled frame
`unchecked: missing_api_key`**, including `sess_8fdecd4b3a02` — R-36's own `s-04` demo-host run
(42 s, edges 0.95–1.04, the clean result R-36 recorded). Under this decision, that session's
verdict is `Rescan`, not `Pass`, through the real `getVerdict` path, unless it is re-run with a
working `GEMINI_API_KEY` configured. `queue_full` (`MAX_PENDING = 16`, shared across every
session's checks including A-14's), `api_timeout`, and free-tier `api_error` (e.g. a 429) can
all produce the same outcome without any outage at all. This decision does not soften the
policy in light of that cost — proposal §6.5 is unambiguous — but two consequences follow
directly and need the team's action, not silent discovery at the demo: (1) the R-36 runbook
(#371) needs a stated key requirement and a pre-demo check that at least one sampled frame comes
back `checked`, not just that reconstruction succeeds; (2) X-03's "clean part → Pass" exercise,
run through the real `getVerdict` path, now needs a live Gemini call against golden frames, so
the team needs to agree that sending those frames to Gemini for that check is acceptable, or
X-03 cannot demonstrate a `Pass` through the real service at all.
*A `Fail` stands even under a `screen_photo`/wrong-part flag — a real choice, not the only
hard-rule-compliant one (review, @TabeenRaoof, PR #396):* the flag casts some doubt on whether
the measured geometry is even this supplier's real part, and *overriding* `Fail` to `Rescan`
specifically for those two flags would also be hard-rule-compliant (it approves nothing either).
This decision keeps `Fail` standing, so the module's one rule — a veto only ever raises rank,
never lowers it — stays uniform across every flag rather than special-casing two of them, and
because a geometric `Fail` already requires an Observed, measured deviation past tolerance
(`inspection.verdict`'s own rule): the VLM's doubt is about the photographed session, not a claim
that the measurement itself is fabricated. Recorded as an open option, not a closed one, if the
team weighs it differently.
*Scope, stated rather than silently narrowed:* this covers only A-01's *sampled* frames — an
unsampled bad frame (R-36/#354: a screen photo on frame 6 of a 15-frame session, outside the
sampled set `[0, 5, 10, 14]`) is still missed, a known limitation of sampled rather than
all-frame supervision (`recon/README.md`), not something this decision changes. **Confirmed on
review (@TabeenRaoof, PR #396), from the sessions' own already-recorded `vlm_checks.json`** (on
their Mac, outside this repo): `sess_fb1b028da4cd`'s sampled frame 5 (`screen_photo: true`)
correctly produces `vlm_screen_photo_frame_5` under this policy; `sess_1a215dae88d7`'s screen
photo on unsampled frame 6 is, as expected, missed entirely.
*Resolved: a vetoed frame does not need to be kept out of the reconstruction, on the evidence
measured by `@TabeenRaoof` (re-run on `f40dddb`, recorded in #403).* `run_session` keeps
scheduling VLM checks and starting reconstruction without waiting for them, **unchanged, on
measured evidence rather than left open**: re-running both sessions' raw frames on current
`main` (R-38/D-075 included, Gemini key unset) found R-38's outlier rejection drops
`sess_1a215dae88d7`'s unsampled frame 6 from the fused mesh but keeps `sess_fb1b028da4cd`'s
sampled frame 5. (R-36's own figures were right as given — `sess_1a215dae88d7` reads 1.345,
`sess_fb1b028da4cd` 1.286, clean `sess_8fdecd4b3a02` 0.961 — an uncertainty about which figure
belonged to which session was this story's own, not R-36's.) **On `sess_1a215dae88d7` only, the
screen frame wasn't the cause — and only up to a point** (correction, @TabeenRaoof, PR #403
review): dropping frame 6 barely moved the *old* tool's reading (1.345 → 1.352), and the
*current* `cad_size_check.py` (changed by R-37, after these numbers were first recorded) reads
the saved output and the fresh re-run as 0.916/0.917 either way — level with clean — but reading
1.756 with the frame **removed from the input entirely**, a failed measurement with 6.9×/8.2×
impossible long edges. **On `sess_fb1b028da4cd`, whether the screen frame was the cause can't be
isolated at all**: R-38 never rejects its frame 5, so there is no before/after-rejection
comparison, and the *old* tool fails outright if frame 5 is removed from the input by hand.
Height stayed reliable throughout (0.947–0.952) in every variant, and neither session shows a
measured benefit to keeping the frame out. **This justifies not adding the wait, on two sessions
of one part from one phone — it does not prove a screen frame can never matter**, stated as the
actual strength of the evidence rather than oversold. A real, separate problem surfaced during
this measurement and is not this decision's to fix: the edge-ratio reading itself shifted by
0.1–0.4 between tool versions and by up to 0.8 when a frame was removed, and gave impossible
long-edge readings (4.8–8.2×) on some runs — a `cad_size_check.py` reliability bug, which
`@TabeenRaoof` is filing as its own issue separately (see `stories/A/A-02.md`).
*Also recorded, a judgment call open to correction on review:* the contract's `vlm_veto`
`ErrorDetail.code` (reserved since A-11 freed it from its malformed-upload borrow, D-056) is
*not* used by this story. `docs/manual.md` lists it under "not produced yet," and the closest
precedent in this codebase — I-10's Unverifiable-at-intake, also "the session is rejected" in
plain language — is delivered as an ordinary `200 VerdictResult` value, never a distinct HTTP
error; `recon/README.md` itself describes A-02's effect as turning a session's verdict into
"Rescan," a value, not an error code. This story follows that precedent: the veto's outcome is
`verdict: "Rescan"` in the normal response, with descriptive `reason_codes` (already an
unconstrained string array — no contract change needed). `vlm_veto` the error code stays
reserved and unused, exactly as before this story. `@TabeenRaoof` agreed with this reading on
review.
*Conditions:* a missing `vlm_checks.json` (should not occur — `VlmSupervisor.join` writes it
unconditionally) is treated as its own veto (`vlm_checks_missing`), never as a clean session,
rather than 500ing the endpoint (review, @TabeenRaoof, PR #396).
*Checked against D-028:* fetched all origin branches on 2026-11-19; D-083 (held by
`main`, merged) was highest anywhere, so D-084 was free.

---

**D-085 · G-11's lost slicer files are an accepted, permanent gap in its print record; the
story closes without them.** (2026-11-19)
G-11's first criterion asks for its glossy, dark and thin parts printed "on G-01's recorded
printer and settings". The three parts exist and were photographed, measured and run through the
pipeline. But their sliced `.3mf` files weren't kept (owner, 2026-11-18), so the printer, the
process settings and the glossy part's silk filament preset can't be read from a file, as they
can for G-01 and G-05. Drive's `print-files/g-11` holds only two model-only `.3mf` files, which
are copies of the committed STLs. @mbj1994's review on #392 asked for either the missing evidence
or an explicit decision that the gap is accepted.

*Why accept it rather than reprint:* a reprint would carry a print record for a new part, not for
the parts that were photographed and run. Every G-11 result (Drive photos, the hash-locked
manifest, the caliper file, the reconstruction and VLM runs) would then have to be redone to
describe the new part. What the print record is for is still shown another way. The caliper
readings put the glossy and dark parts within 0.03 mm of the grey `g02_04` control's height
(+0.02 and −0.03 mm). Their edges read 25.87 and 25.89 mm, against the control's five at
25.88–26.02 mm: the dark part's is inside that range, and the glossy part's is 0.01 mm below it.
Each result is judged against the printed part's measured size rather than an assumed one. That
comparison is one print per finish, not a claim about the finishes in general. What stays
unknown is which settings produced those sizes. G-11 doesn't claim them.

*Conditions:* this covers G-11's three parts only. It doesn't relax G-01's printer-and-settings
requirement for any other story. G-02's own lost sliced files are recorded in G-02, which is
already Done, and aren't decided here. Any future print for a ground-truth story keeps its sliced
`.3mf` on Drive's `print-files/`.

*Checked against D-028:* fetched all origin branches on 2026-11-19; D-084 (held by
`generative-ai/A-02-vlm-veto`) was highest anywhere, so D-085 was free.

---

**D-086 · I-14 uses the CAD's actual outer top-view outline, with no added xy margin, as the deviation-eligibility boundary.** (2026-11-19; amended on review 2026-11-20; amended 2026-11-28: 2 mm, G-13)
I-06 originally measured every Observed vertex inside a CAD-local **axis-aligned bounding box plus
10 mm**. The real-session review shows two separate problems with that rule. First, the broad
ring admits reconstruction flare: on the 2026-11-20 rerun, the proposed narrow-box gate excluded
497/1,331 measured vertices on `g05_00` (37%), 468/1,602 on s-04 (29%), and 490/2,247 on
s-05 (22%). Those excluded vertices were mostly positive extra material, with median/p95 signed
deviation +2.25/+7.44 mm on `g05_00`, +1.50/+6.67 mm on s-04 and +0.68/+4.05 mm on s-05.
Their median contributing-frame counts were 7, 10 and 10 respectively. This is consistent with
reconstruction smear rather than the physical print: G-05's calipered wall dimensions are within
0.09 mm of nominal in the recorded means.

Second, **a bounding box is not the CAD outline**. Under the 0.1 mm box experiment, 41 of
`g05_00`'s 43 remaining vertices above 4.2 mm were inside the box but over empty CAD space in
the designed 16 × 11 mm corner notch, and s-04 still had measured vertices outside its triangular
outline. I-14 therefore gates against the CAD's actual **outer silhouette in CAD-local xy**.
Concave outer features such as the G-05 notch are excluded. Interior through-holes are deliberately
*not* cut out of this eligibility region: a reconstructed bridge, shifted wall or other hole
geometry must remain measurable for X-03.

The added margin is **0 mm**. The earlier 0.1 mm proposal is withdrawn. Its 0.09 mm source measured
the *printed part*, not reconstruction scatter, and the first rerun showed that a narrow gate drops
outward wall noise while retaining inward noise. **That truncation bias remains under the final
0 mm rule, slightly stronger; withdrawing 0.1 mm does not remove it.** On the final-rule rerun,
mid-height wall medians moved `g05_00` +0.89 → **−0.78 mm**, s-04 −0.08 →
**−0.78 mm**, and s-05 −1.34 → **−2.12 mm**. Those retained inward wall readings drive the
non-critical Fail values −4.48 mm on s-04 and −4.80 mm on s-05. Registration RMSE is already
around 1.3–2.0 mm and prior G-11 wall-point spread is 4–5 mm, so no positive margin in the tested
range cleanly separates ordinary wall scatter from the multi-millimetre flare; widening the margin
would admit the flare again. The team accepts this as an explicit measurement limitation, not as
evidence that the retained wall values are unbiased.

**Consequence accepted for review:** an outward local side-wall oversize beyond the CAD's outer
outline is unmeasured (`_DEVIATION_MEASURED = 0`) and therefore cannot itself Fail under I-06.
There is currently **no separate check that replaces that local deviation claim**; R-42 is a global
scale-agreement check and does not detect one proud wall. This is a known conservative limitation,
not silently delegated to R-16/R-42. The team must agree to this trade-off by approving this
decision before I-14 merges. Geometry outside the outline is grey/not checked, never Pass evidence
(D-005/D-062).

The final 0 mm outer-outline rerun on `c677991` measured `g05_00` 668/1,331 vertices,
s-04 955/1,602 and s-05 1,711/2,247, with **zero measured vertices outside the outline**.
Top-face |deviation| p95 was essentially unchanged on those valid controls (2.50 → 2.54 mm,
0.78 → 0.74 mm and 1.54 → 1.57 mm respectively). Under the critical 3.7 spec,
`g05_00` moved Fail 12.85 → Rescan (`hole_in_plane_high_sigma`), s-04 Fail 10.25 → Rescan,
and s-05 remained Rescan. Under the non-critical 0.5 spec, `g05_00` still Fails +5.58 mm,
mostly from fusion bridging the through-hole top, while s-04 and s-05 Fail −4.48/−4.80 mm from
the retained inward wall bias described above.

The 2026-11-20 rerun also invalidated `g05_02` as ground-truth evidence for I-14/X-03: its saved
capture has the printed plate top-face-down, producing a mirror image that no rigid rotation can
match. Its apparent top-face p95 signal therefore comes from a wrong pose. The session may be kept
as a debugging record, but it is excluded from acceptance evidence until the part is photographed
right-side up again.

*Implementation:* the outer outline is derived from the watertight CAD's orthographic +z silhouette.
Outer loops are retained; oppositely wound interior loops (through-holes) are ignored for
eligibility. If the same projected xy segment appears at different feature heights with opposite
windings, it is an internal step/pocket/boss/cavity boundary and is suppressed rather than treated
as an outline error. This is regression-tested over every committed reference CAD. The model
vertices are transformed into CAD-local coordinates before this test, so part yaw cannot inflate
the eligible region.
*Why not the other forks:* a near-board height band adds a second shape threshold and still trusts
higher flare; fixing fusion/segmentation is the larger source-level change and does not fit this
story's pre-freeze scope.
*Checked against D-028:* D-086 is still unmerged and belongs to this PR, so this review amends it
rather than allocating a second D-number.

**Amendment (2026-11-28, G-13):** the outline margin is raised from **0 mm to 2 mm**. G-13's
measurement on 10 calipered parts (PR #464) showed that the 0 mm rule leaves outward wall error
unmeasurable — every part's wall deviation median is negative, confirming the one-sided
truncation bias noted above. At 2 mm: (1) verdicts on all 10 good parts are unchanged at every
tolerance; (2) outward wall error of up to 2 mm becomes Fail-capable; (3) g05_02 against the
control CAD Fails up to 2.0 mm instead of 1.0 mm. The vertices the margin adds lie outside the
CAD outline by construction and their deviation is positive; readings beyond +2 mm remain
unmeasured. D-086's concern that flare within 2 mm of the outline may look like wall scatter is
not settled by this record (the stray test cannot fire at these margins); what the record does
show is that no good part's verdict changes. The D-073 and D-078 floors are unchanged: the
pooled 95% floors (4.6 mm in-plane at 2 mm margin, 0.1 mm out-of-plane) are below the current
constants, and the three per-part shortfalls are registration-error-driven, not scatter. The
approvals of #465 record both members' agreement.

**D-087 · After the defense: no branch protection on `main`, and the course-only files leave the repository.** (2026-12-14)
The team agreed on 2026-12-14, as @TabeenRaoof reported, to remove `main`'s branch protection:
no required approval, status check, up-to-date branch or resolved conversation, and the rule no
longer binds admins. The author merges their own pull request. This amends D-013's protection
and ends D-031's both-approvals rule for the contract; D-038's state change still ships inside
the pull request that finishes a story. Changes still land through pull requests, because CI
runs only on them. D-014's "gated by construction" no longer holds: a push to `main` that
touches `capture/` publishes the hosted app, whose gates stay off. Merged branches are now
deleted automatically.
The same day the team agreed to remove what the product doesn't need to build, run, test or
explain it: `submissions/` (the proposal, the slide decks, the midterm reports and the expo
poster), the scripts and tests that only built them, the sprint plan and its HTML copy, the story
template, the superseded proposal draft and the two Dec 5 expo approvals. The README's hero
image moves to `docs/assets/`. The final report, the final deck, the demo runbook, the expo
poster and the proposal are attached to the GitHub release `final-submission` instead; #492,
which would have committed the final deliverables, closes unmerged. The stories, the decisions
and the progress log stay, because the README and the manual cite them as the source of every
figure. `docs/c21-expo-runbook.md` stays until the AWS deployment is deleted.
*Why:* the course work is finished. The rules coordinated three people through graded sprints;
what remains is a handful of close-outs. The removed files were course deliverables, not part of
the product, and they made up most of the repository's size. Removing them from `main` doesn't
remove them from the git history.


---

## Open — not yet decided

**O-001 · Does the reconstruction backbone count toward the generative-AI requirement?**
Worth 28 hours. With it the share is 33.0%; without it, 24.9%. Ask the instructor before
restructuring anything further.

**O-002 · The final presentation date is inherited and unconfirmed. — Retired 2026-12-20 (actual date unverified).**
December 7 to 18 came from an earlier draft where it was explicitly provisional and anchored to
a different course's calendar. It has since hardened into the milestone table, the sprint plan
and the horizontal axis of both Gantt charts without ever being verified against SFBU's academic
calendar. Confirm it before the schedule is treated as fixed.
*Update 2026-11-20 (P-36):* the final presentation is most likely on **Fri 2026-12-11**, R7's
slot, as given by @TabeenRaoof on 2026-11-20. That is still the team's working assumption, not a
confirmed date, so this stays open. The same report says there is no presentation on Nov 27
(R6), so the final presentation is the only one left.
*Retirement (2026-12-20, P-39, proposed close-out in #499):* #492 and the `final-submission` release name Dec 11 as the scheduled date. @mbj1994 confirms the team delivered the final demo. The owner did not separately confirm the actual date. The course is over (D-087), so this scheduling question no longer gates work; retire it without claiming the exact date was verified.

**O-003 · Exact biweekly review dates. — Closed 2026-10-20.**
~~Planned for every second Friday from 11 September; re-anchor if the real dates differ.~~
The delivered class-review record establishes Progress Review 1 on 18 September 2026 and
Progress Review 2 on 2 October 2026. The sprint plan is therefore re-anchored to every second
Friday from 18 September: 18 Sep, 2 Oct, 16 Oct, 30 Oct, 13 Nov, 27 Nov, 11 Dec. No separate
written instructor-confirmation message is stored in the repo, Gmail or calendar; the delivered
class-review artifacts are the evidence used for this closure, and the plan says so explicitly.
*Note 2026-11-20 (P-36):* 27 Nov (R6) is not held; see O-002.

**O-004 · Whether a formal user study is expected this semester.** An informal one is planned;
a formal one with IRB approval is future work.

**O-005 · How a browser reaches the Lightning deployment.** (2026-10-15, from D-049)
The first story that connects `capture/` to Lightning again has to settle three things D-048
assumed. First, whether `--token-auth` refuses the token-less CORS preflight that any
`Authorization` header triggers; one `curl -i -X OPTIONS` with an `Origin` and
`Access-Control-Request-Headers: authorization` against a running deployment answers it. Second,
whether a token visible in the client bundle is acceptable at all. Third, the order code as the
access control: the deployed `app = create_app()` sets no `known_order_codes`, so today any
non-empty code starts a paid GPU run.

*Proposed AWS-specific answers (2026-11-27, revised 2026-11-28; D-072 dated amendment,
pending both other members' approval):*
- **Preflight:** on Nov 25 the owner observed HTTP 200 for a token-less OPTIONS from
  `https://proofshape.github.io` requesting POST and authorization/content-type, with
  wildcard allowed origin, allowed headers/methods; an authenticated GET also returned 200
  and an unauthenticated request returned 401. HTTPS ingress forwarded OPTIONS without
  bearer authentication while requiring it on normal API requests. Repeat on the current
  image/address via restricted staff testing with all public flags off (D-072 stage A).
  Confirm actual browser behavior only in the bounded stage B hosted acceptance window,
  after A passes. These observations do not answer the old Lightning proxy question.
- **Token:** accept a scoped, window-specific public JS transport token only if both
  reviewers agree and ingress enforces the absolute expiry and revocation specified in
  D-072. CORS is not security; the wildcard policy is intentional per D-048. Never ship
  the buyer or Gemini key; staff creates known orders privately. Reject missing, expired
  and revoked tokens before forwarding protected requests. Revoke at ingress before
  rebuilding fail-closed; verify old cached bundles cannot start paid work.
- **Order and usage:** #335 (R-34) merged. Owner observed unknown-order rejection and
  known-order session 201 on AWS Nov 25. Repeat rejection, known-order creation and
  unauthorized buyer-route rejection on the current deployed revision. The known-order
  gate does not bound repeat sessions or resource use. D-072 stage A requires tested
  server/ingress session, upload, concurrent reconstruction and Gemini usage bounds plus
  verified automatic EC2 stop before publication; document actual numeric budgets and
  rejection evidence. No reliance on one worker or supervision alone.

O-005 remains closed to public wiring until agreement/merge and stage A evidence. Stage B
is the first supervised hosted test, not expo authorization. Successful stage B and verified
stage C rollback are required before a separately authorized expo window. If any gate fails,
keep Pages fail-closed and use M2/recording. Lightning-specific behavior remains unverified.

*Outcome (2026-11-28):* both members' explicit agreements and #466 merge are recorded in D-072 above. The AWS policy answers are agreed, not a live preflight result. O-005 remains gated on stage A evidence; the Lightning-specific behavior remains unverified.

**O-006 · The expo date ~~is unconfirmed: most likely Fri 2026-12-05~~. — Closed 2026-11-22.**
(2026-11-11)
Recorded as the team's working assumption, given by @TabeenRaoof on 2026-11-11, because nothing in
the repository named a date. It falls the day after M7's code freeze (Dec 3–4), so what is shown
at the expo is what is on `main` at the freeze. D-065 times C-23's revisit against it. Confirm it,
and update this entry and D-065, once the date is known.
*Closed 2026-11-22 (P-40):* the expo flyer, shared by @TabeenRaoof, gives **Saturday 2026-12-05,
10:00 AM to 3:00 PM**, at San Francisco Bay University, 161 Mission Falls Lane, Fremont. It's a
public event with over 40 teams from CS, EE, CE, Business and General Education. The working
assumption had the right date and the wrong weekday. It is still the day after M7's code freeze,
so the expo shows what is on `main` at the freeze. D-065's revisit point is marked to match.
