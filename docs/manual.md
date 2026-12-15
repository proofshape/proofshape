# ProofShape — operating manual

How to use ProofShape: what you need, how to set it up, how to capture a part, and how to read
what comes back. Written for the two people who actually touch the system — the **buyer** setting
up an order, and the **supplier** holding the phone — plus anyone on the team who needs the
physical procedure.

**This is a living draft.** Parts of the system are built and parts are not, and this manual says
which, section by section, rather than describing a product that does not exist. Every section
carries a status:

| Status | Meaning |
|---|---|
| **Works now** | You can do this today, on `main`, exactly as written. |
| **In review** | Built in an open pull request, which is named. Not on `main` yet, so not usable yet. It flips to **Works now** in the pull request that merges it. |
| **Planned** | Designed and specified, not built. The story that will build it is named. |
| **Undecided** | Genuinely open. Do not assume a behaviour here. |

**Where things stand (checked against `main` on 2026-10-17).** The supplier side mostly works: you
can print the board, open the capture app in a phone browser, shoot a guided orbit with on-phone
frame checks, finish the session, and look at a 3D model coloured by what the camera actually saw
(§5, §8.1). The reconstruction service that turns photos into that model is built and has been
deployed on a cloud GPU (§0). A phone can also run a whole session against the real service, with
the service running on a Mac and the capture dev server forwarding its requests (§0, C-13, D-049).
That path works, but in its first test, after the D-050 fix, only 2 of 7 finished phone sessions
produced a model (§5). Pointing the phone at the cloud deployment has never been tried (O-005).
Buyer CAD upload, tolerances and the real verdict backend are not built yet (§4, §8.2). The
report page itself is now built (C-15): it works against the contract mock today and will consume
I-07's real verdict once that backend exists (§8.3).

---

## 0 · Trying it today (team)

**Status: Works now**, with the limits stated in each line.

This section is for the team, not for a buyer or supplier. Setup details live in each part's own
README; this is only which one to reach for.

| You want | Do this | Where |
|---|---|---|
| The capture app on a real phone | `npm run dev:device` in `capture/`, then open the printed `https://<LAN-IP>:<port>` on a phone on the same Wi-Fi and accept the self-signed certificate once. It answers from a **mock service** with a canned model; enter the order code `PO-48213-A`. | [`capture/README.md`](../capture/README.md) |
| Real photos through the real reconstruction service | `uvicorn recon.service:app` on a machine with a CUDA GPU, then drive a capture folder through it with `scripts/smoke_r14.py`. | [`recon/README.md`](../recon/README.md), R-14 |
| The service on the shared cloud GPU | R-15's runbook: start, check TLS and the token, smoke-test, **stop**. Stopping is the only thing that ends billing. | [`recon/README.md`](../recon/README.md), R-15 |
| A real phone session against the real service | **Works now**, on a Mac (D-049). Terminal 1: `PROOFSHAPE_RECON_DEVICE=mps uvicorn recon.service:app --host 127.0.0.1 --port 8000 --workers 1`. Terminal 2, in `capture/`: `PROOFSHAPE_RECON_PROXY=http://127.0.0.1:8000 npm run dev:device`. Then open `https://<LAN-IP>:5173/?order=<code>` on the phone. The cloud deployment is not used for this and has never served a phone (O-005; hosting the app is C-21). | [`capture/README.md`](../capture/README.md), C-13 |

---

## 1 · What ProofShape does, and what it does not

**Status: Works now (as a statement of scope).**

ProofShape turns a smartphone into a **coarse 3D inspection tool** for manufactured parts. A
supplier places a part on a printed reference sheet, photographs it with on-screen guidance, and
gets back a metric 3D model in the browser. If the buyer uploaded a CAD file, the system aligns
the model to it and returns a **Pass / Fail / Rescan / Unverifiable** report with a deviation
heatmap, so gross defects are caught before the part ships.

**Read this part carefully, because it is the whole basis on which the report can be trusted:**

- **This is coarse geometric inspection — several millimetres on hand-sized parts.** It
  complements CMM inspection. It does not replace it, and it never will (D-003).
- **No tolerance figure in this manual is a measured result.** The numbers that would let you
  decide whether ProofShape is precise enough for a given feature do not exist yet; they come from
  the calibration study (milestone M3), which has not run yet. Until then, treat every figure
  anywhere in this project as a planning estimate.
- **Geometry the camera did not properly see can never pass or fail a part.** It may only trigger
  a Rescan. This is the hard rule (D-005), and it is enforced structurally — every vertex of the
  model carries an Observed/Unobserved label (§8.1), and the data format itself forbids an
  unobserved region from contributing to a verdict, with a test that fails the build if a report
  ever violates it.
- **No CAD file, no verdict** (D-004). Without a design to compare against, ProofShape returns a
  measured model and nothing more. That is a legitimate output, just not an inspection.

---

## 2 · What you need

**Status: Works now.**

| Item | Notes |
|---|---|
| **Printed ChArUco reference sheet** | One sheet of A4 or US Letter. See §3 — printing it correctly matters more than it sounds. |
| **The part** | Rigid and opaque. Roughly hand-sized — comparable to, or a little larger than, the printed pattern. See §3.4 on parts larger than the board, and §10 on transparent parts. |
| **A smartphone** | With a working camera and gyroscope. No app install — capture runs in the browser over HTTPS. So far it has been checked on iPhones in Safari only. Android is untested and parked until C-23 runs (D-065), so use an iPhone in Safari. |
| **Digital calipers** *(recommended)* | For verifying the printed square size, and for the optional typed scale check (§7). Roughly $25. |
| **The CAD file** *(buyer, optional)* | STL/OBJ/GLB. Required only if you want a verdict rather than just a model. |
| **A flat, evenly lit surface** | Enough room to walk around the part, or to turn the sheet. |

---

## 3 · Printing the reference sheet

**Status: Works now.**

Photographs recover shape but never size. Something of known size has to be in frame, or no
dimensional claim can be made at all. That object is the reference sheet, and the ChArUco board is
the best of the three tiers (§6) because it does more than supply scale: its corners are each
individually identifiable, so a **partly covered board still works**, and it pins down camera
orientation on glossy, featureless parts where nothing else would match.

### 3.1 The file

`fixtures/charuco_board.pdf` in this repository is the board. Print that file — do not regenerate
one casually, because a board with different parameters will not be detected by code built against
these:

| Parameter | Value |
|---|---|
| Dictionary | `DICT_5X5_250` |
| Layout | 8 columns × 6 rows of squares |
| Square (checker) size | 20 mm |
| Marker size | 15 mm |
| Pattern size | 160 mm × 120 mm |
| calib.io "ChArUco Legacy" checkbox | **Off** (unchecked) |

Recorded as D-034. If it is ever lost, it regenerates from those parameters at
[calib.io's pattern generator](https://calib.io/pages/camera-calibration-pattern-generator) (free
for educational use). Leave calib.io's "ChArUco Legacy" box unchecked, as it was for the golden
capture print. Watch out: the board that setting produces is the one OpenCV constructs with
`setLegacyPattern(True)`, the opposite of what the names suggest (D-034's 2026-09-25
correction). With the wrong OpenCV flag, the markers are found but no corners are, so every frame
fails even though the dictionary and geometry look right. `recon/board_pose.py` sets the flag
correctly, and a test checks it against `fixtures/charuco_board.pdf`.

### 3.2 Printing it

**The single most important setting: print at 100% scale.**

1. Open the PDF and choose **Print**.
2. Paper size: **A4 or US Letter**. Either works.
3. Orientation: **Landscape** — the pattern is wider than it is tall.
4. Scaling: select **Scale: 100%**. **Do not** use "Scale to Fit," "Fit to Page," or "Shrink to
   Fit." On macOS the print dialog defaults to "Scale to Fit," which silently enlarges the pattern
   (about 135% on Letter) — the squares come out near 27 mm instead of 20 mm, and every
   measurement downstream is wrong by that factor while looking perfectly fine.
5. Print single-sided, one copy.

Do not trim the page. The **paper's own outline is part of the measurement** — it is one of the
three independent scale checks (§7), because the PDF says what the squares *should* be and the
sheet outline reveals what the printer actually did.

### 3.3 Verify it before you shoot anything

**Measure two or three squares with calipers.** They should read close to 20 mm.

This is not belt-and-braces. It is the reference number the scale-agreement check compares
against (D-007), and home and office printers do rescale pages silently. A board that is 3% off
produces a model that is 3% off, confidently and with no warning anywhere.

If the measurement is off by more than a hair, reprint — check the scaling setting first, then
the printer's own "fit to printable area" setting, which some drivers apply on top of whatever the
application asked for.

### 3.4 Margins, and parts larger than the board

The printed pattern (160 × 120 mm) sits inside a much larger sheet, with wide white margins. That
is deliberate, and the margins are doing three jobs:

1. Keeping the paper's outline clearly separated from the pattern, so the outline scale check
   works.
2. Keeping the per-order marks clear of the calibration pattern. C-17 now embeds this exact
   200 × 150 mm board page at 1:1 on a landscape A4 sheet and puts the order code, QR and +X arrow
   in a separate right-side panel (§4, D-074).
3. Giving a part that is larger than the pattern somewhere to sit without hanging off the sheet.

**If the part is larger than the pattern but still roughly sheet-sized, that is fine for pose.**
The board's corners are individually identifiable, so as long as enough of them stay visible in a
frame, that frame's camera pose can still be computed. A frame where the board can't be found
simply doesn't count, and a session with too few usable board views fails with a named reason
(§9) rather than silently producing a model. There is no on-phone check for board visibility yet;
the phone only checks blur, exposure and duplicates (§5).

**But keep as much of the board visible around the part as you can.** Segmentation measures the
real board surface from the board points *around* the part (R-21), and in the first real phone
sessions most failures happened exactly there (§9). A part that hides most of the pattern makes
that more likely.

**Don't shoot so close that only a few squares fill the frame.** C-18's own device check hit this
directly: a session shot close and steep enough that only 2 of 16 frames had enough of the board's
corners for the service to use (it needs at least 3), even though the board was in every frame.
Pull back enough that most of the sheet stays in shot around the part, rather than filling the
frame with a close-up of the part and a handful of squares.

**If the part is dramatically larger than the whole sheet, ProofShape is the wrong tool for it.**
The stated scope is hand-sized parts. Supporting genuinely large parts would need a physically
larger board (bigger paper, or larger squares at the cost of marker headroom), which is not a
decision the team has made. **Undecided.**

---

## 4 · Setting up an order — the buyer

**Status: Works now for order setup and the printable per-order sheet.** R-34 provides the
file-backed order store, C-16 provides the browser buyer page, and C-17 generates the printable
sheet in the browser. The remaining inspection workflow is still planned.

Open **`buyer.html`** in the capture app. On GitHub Pages the address is
**`https://proofshape.github.io/proofshape/buyer.html`**; that hosted page can create real orders
only when C-21 has configured a reachable reconstruction service. The buyer key is entered at
runtime, kept only in that browser tab's `sessionStorage`, and is never built into the public
bundle (D-070).

The buyer flow is:

1. **Choose the CAD, if this order has one.** STL, OBJ and GLB are accepted. No CAD is valid but
   means model-only: no inspection verdict (D-004).
2. **Describe what matters or fill the table manually.** The optional A-03 assistant can turn prose
   into the editable feature table. Its output is a proposal, never a hidden decision.
3. **Review the table and assumptions.** Every feature has a name, kind, positive tolerance in mm
   and critical flag. If the assistant could not find a numeric tolerance it leaves that cell
   blank; the buyer must fill it before the order can be created. After filling a blank, review
   the assumptions and remove any statement that is no longer true.
4. **Add the placement note and buyer reference, then create the order.** R-34 stores the CAD/spec
   and returns a server-generated `PO-` code.
5. **Use the result.** The page shows the order code, the CAD dimensions read by the service (or
   model-only when there is no CAD), a supplier capture link with `?order=<code>` already filled
   in, and **Print the sheet**. The button creates a landscape A4 PDF in the browser; it does not
   call the reconstruction service.

The page explicitly does **not** claim that any entered tolerance is achievable: I-09 has not yet
checked tolerances against the measured noise floor (D-003). Parser/network failures keep the
buyer's form intact and give a next step instead of exposing browser error text.

The real service checks every supplier code against the R-34 order store. The mock keeps its
existing `PO-48213-A` fixture and also supports the buyer order routes for local C-16 testing.

**C-17 printable sheet (D-074).** The output is landscape A4 (297 × 210 mm). The exact
`charuco_board.pdf` page is embedded unchanged at 1:1 at x=5 mm, y=30 mm; its browser copy is
refused if its SHA-256 differs from
`1b64d0328a7551da20fee6ccf5c6edacd5f48858be4004dffb093a60c9c9a354`. The right-side panel
starts at x=212 mm and carries the printed order code, a QR encoding **only the order code**, a
**Board +X** arrow pointing left-to-right along the board's square columns, and
**Print at Scale: 100%**. The capture app does not read that QR yet; it is printed binding/context,
not session-integrity enforcement.

Print this generated PDF exactly like the base board: **100% scale, never Fit to Page / Scale to
Fit**, then caliper two or three squares and confirm they are close to 20 mm before capturing
(manual §3.3).

**Paper-size note from C-17's physical check (2026-11-19):** the generated page is A4. A US Letter
printer can clip the right-side panel if the A4 page is sent straight to Letter at 100%. Do not
solve that with Fit to Page because that rescales the calibration board. If only Letter is
available, keep the PDF content at 1:1 and rotate/centre it on the Letter page so the full content
fits, or use A4 paper.

---

## 5 · Capturing a part — the supplier

**Status: Works now**, against the mock service, and against the real reconstruction service running
on a Mac (§0, C-13). Built by C-01 through C-13; auto-capture by C-27.

1. **Open the capture page** on the phone. No install. Enter the order code and tap **Start**.
   The phone then asks for camera permission and for motion/gyroscope permission, both from that
   one tap — iOS only grants them from a direct tap, over HTTPS (C-02, C-03, C-04). If you deny
   one and change your mind, iOS remembers the answer per site: clear the site's data in
   Settings → Safari → Advanced → Website Data, then reload.
2. **Place the part on the printed sheet**, near the middle of the pattern, with as much of the
   board still visible around it as the part allows (§3.4). Portrait is the easiest way to hold the
   phone, but the guidance also handles roll and upright landscape orientation (C-20).
3. **Shoot the guided orbit.** The camera preview stays live (C-05). Tap **Capture frame** for
   each shot. The guaranteed path is **batch mode** (D-002): a fixed orbit of **13 positions** —
   eight around the part at 45°, four higher at 70°, and one straight down (C-07). Your first
   accepted frame sets which way is "around"; after that, an arrow points toward the next
   uncovered position and a counter shows **Covered: n/13**.

   **Auto-capture (C-27), off by default.** The capture screen has a switch, "Take the photo
   automatically when on target". With it off, every photo is a tap, as above. With it on:
   - the first photo is still a tap, because it sets which way is "around";
   - after that, once the frame turns green (the phone is at the next position) and you hold the
     phone still for about 0.6 s, the photo is taken for you. A short flash shows it was taken,
     and its messages start with "Auto:". The shutter keeps working, and a tap restarts the
     wait;
   - if a photo fails to upload (no network, or the service rejects it), the switch turns
     itself off and says so. Tap to retry, or turn it back on; if the session has ended, start a
     new one. A photo the phone's own checks reject (step 4) is tried again after at least 1.5 s,
     while you hold on target;
   - the straight-down position is the slowest to fire. It only turns green once the phone is
     nearly flat, often while you are still tilting, and the photo waits until you stop. Point
     straight down over the part and hold still.
4. **Each frame is checked on the phone before it is uploaded** (C-06, C-09): blur, exposure
   (clipped highlights or shadows) and duplicates (the phone barely moved *and* the picture barely
   changed). A rejected frame shows the reason and its code (§9), nothing is uploaded, and the
   counter does not move. An accepted frame is uploaded with its gyro reading, and its orbit
   position only counts as covered once the service accepts it.

   **A tip may appear under the capture status** (A-11), such as "Tip (from frame 5): your hand
   is covering the left edge of the part". It comes from the vision-language model's check
   (see "VLM capture observations" below), which runs in the background on frames 0, 5, 10 and
   so on. A tip is about the frame it names, not the photo you just took, and it shows up on the
   first upload after that check finishes. So in a 13-position orbit expect up to three tips,
   each a few frames late; the last frame's check finishes after you've stopped uploading, so
   it is never shown. A tip stays until a newer one replaces it. It is advice only: it never
   rejects a frame or blocks capture. With no Gemini key on the server, no tips appear.
5. **Finish capture.** The service finishes the session automatically when the full guided
   orbit is covered, whether Gemini or A-08's deterministic fallback supplied the guidance. The
   phone then turns the camera off and starts reconstruction polling. Manual **Finish** remains a
   recovery path before automatic finish. The real service needs at least 3 accepted frames; the
   full orbit is what the guidance is for.

**Known limits of capture today:**
- **Frames are captured at the preview's size, 480 × 640 on the iPhones tried so far**, because
  the app asks the browser for no particular resolution (`capture/src/camera.ts`). That is well
  below what the camera can do; reconstruction works at that size, but detail is lost.
- **Frames carry no EXIF focal length**, because they are taken from the live preview rather than
  as photos. The real service makes up for it by calibrating the camera from the board itself,
  using the corners it has already found (D-050). If that calibration fails, the session fails
  with `metric_alignment_failed` and a message saying so (§9).
- **Most phone sessions don't produce a model yet.** In C-13's first test against the real service,
  after D-050, only 2 of 7 finished sessions did. Four failed in fusion's board-surface fit
  ("Fusion failed:", §9) and one in the board calibration. Each failure named its reason. Why
  phone frames fail there when the golden photos don't is not known yet.
- **Next-view scoring** — ranking where one more photo would see the most unobserved surface —
  exists on `main` (C-08, `recon/next_view.py`), but only as a command-line tool run on a
  finished model. Nothing calls it yet: not the service, and not the arrow, which follows the
  fixed orbit. Given A-05's disagreement map, it also ranks where a photo would settle the most
  guessing by the shape-completion model. That map is built on the server whenever completion
  samples exist, which no supplier's session has yet (D-058, D-066).

**Served capture guidance and generative AI:**
- **The LLM agent core, real service route and phone conversation view are wired together**
   (A-06, A-07, A-13, C-22, A-15, with A-08's deterministic fallback). Coverage code, not the
   model, decides whether the session continues or may finish: the model cannot finish while
   orbit slots remain uncovered. The model may choose whether to consult VLM before coverage is
   read and how to phrase supplier-facing guidance; it never computes geometry or decides
   Pass/Fail. If there is no Gemini key, or the model errors, times out, or loops, the same turn
   falls back to A-08's deterministic policy.

   A-15 runs one turn after each accepted frame upload, stores the latest result on the session,
   and serves it from read-only `GET /v1/sessions/{id}/agent-message`; polling that GET never
   repeats a model call or a side effect. The latest message appears as a caption along the
   bottom of the camera preview, just above the shutter, so it can be read while framing (C-28).
   On a short preview (a phone held in landscape) it moves to a column at the bottom left, beside
   the shutter; it never covers the arrow or the shutter, and it steps aside while "Orbit
   complete" shows. C-22's panel below the viewfinder keeps the full list of messages.
   If A-07 finishes after coverage is complete, the phone treats the session as finished and
   starts reconstruction polling exactly as it does after the supplier taps Finish. Transport
   failure remains optional guidance failure: capture arrows and the manual Finish path still
   work. The agent-message route is part of contract v1.9 (A-15 / D-031).
- **A vision-language model checks sampled frames** (A-01/A-11; A-02 will own the verdict veto):
  frame 0, indices divisible by 5, and the final accepted frame. It is **not an all-frame check**.
  R-36 demonstrated the limit directly: in a 15-frame session, a screen photograph on frame 6
  was not checked because the sampled set was 0, 5, 10 and 14. A-14 keeps that rule because no
  measured 25-30-frame free-tier rate/latency run exists in the repository to justify multiplying
  the API work. So an unsampled bad frame can still enter reconstruction today; A-02's future veto
  will cover only the sampled frames unless a later measured change widens the rule.

---

## 6 · Reference tiers

**Status: Planned** (tiers 2 and 3, and tier detection). Tier 1, the ChArUco board (§3), **works
now** and is the only tier the service handles.

Whichever reference is in frame is auto-detected, and the report records which one was used.

| Tier | Reference | What it gives | Error bars |
|---|---|---|---|
| **1** | **ChArUco board** (§3) | Metric camera pose for *every* frame, scale, part orientation, order binding | Narrowest |
| **2** | **Blank A4 / Letter sheet** | Scale from the sheet outline | Wider |
| **3** | **Credit card**, face down | Scale from a small rectangle | Widest |
| — | **Nothing detected** | A model with **no dimensional claims**, and the report says so | — |

**What happens today without a board:** the session fails with `board_not_detected` (§9) rather
than returning a model with no dimensional claims. When a result *is* non-metric, the result screen
already says "No dimensional claims" (C-10).

**Plain grid paper is rejected on purpose.** Printer scaling plus self-similar cells produce a
confidently wrong scale with no warning — worse than no scale at all.

---

## 7 · Scale integrity

**Status: Implemented, but not validated as a reliable scale diagnostic** (R-42).
The service checks board pitch against the selected CAD registration residual after registration.
There is no typed caliper entry in the app yet. When no independent residual is available, the
report has no scale check; this does not mean the sources agree. The printed-pitch measurement
— §3.3 — **works now**. If CAD measurement is still running when the report opens, reload
after it finishes to see the final scale result.

Scale has **three independent sources that must agree** (D-007):

1. **The printed board pitch** — what the PDF specifies, checked against what the printer actually
   produced.
2. **An optional caliper reading** of one square, typed in by the supplier. This is **untrusted
   input** and is never the only source.
3. **The CAD registration residual** — the scale error when the model is fitted to the design.

Any two disagreeing by more than about 2% flags the session. That 2% is a rule the team set, not a
measured value.

**Measured limitation (Nov 26):** [Tabeen's post-merge review](https://github.com/proofshape/proofshape/pull/454#pullrequestreview-6083636630) applied the service calculation to ten
correct metric ChArUco parts from saved reconstructions. Seven of ten were flagged, with
CAD free-scale residuals from -10.44% to +12.34%. A flag is a diagnostic disagreement,
not proof of a wrong part or printing error; no flag is not proof of accurate scale.
Do not rely on this warning to establish substitution, approve a part, or claim dimensional
accuracy. See [R-42's measured results](../stories/R/R-42.md#real-data-limitation-2026-11-26-post-merge)
and [issue #456](https://github.com/proofshape/proofshape/issues/456) for the unresolved residual reliability and interim serving decision.
The threshold and current served behavior are unchanged pending team agreement.

**A known scale error today, measured, not yet fixed.** Using the board itself as a ruler inside
the reconstruction showed every golden object coming out **4–9% small** (R-22). The cause is in how
the model is aligned to the board, and the fix is R-23. Until it lands, **do not read dimensions
off a model**, even a metric one.

---

## 8 · Reading the result

### 8.1 The model

**Status: Works now** (C-10, C-11, C-12), against the mock service, and with a real reconstruction
from the service running on a Mac (C-13).

When reconstruction finishes, the page shows a short summary — the reference tier used, whether the
result is metric, the **observed fraction**, and any warnings — and then the model, in a 3D viewer
you can orbit with one finger and zoom with two. A **Download GLB** link is always there, so the
raw model stays retrievable even if the viewer can't render it. If the result is not metric, the
summary says "No dimensional claims".

**The viewer's orbit has no keyboard alternative today** (C-18). It's mouse/touch only; there's no
tab stop or arrow-key control on the 3D canvas. The rest of the capture page's controls — the
order-code field, Start, Capture frame, Finish, the model's "Colour by" selector and Download
GLB — are native inputs, buttons, a select and a link, and work with Tab and Enter (Space too, on
the buttons).

The model is coloured by **what was actually seen**:

| Colour | Label | Meaning |
|---|---|---|
| **Blue** | **Observed** | Seen in at least two frames whose viewpoints are at least 2° apart, through pixels the reconstruction model is confident about (R-24, D-045), with the mesh surface facing each camera, and not hidden behind other surface in those frames: its position agrees with the depth each frame actually measured (R-09/R-25). The spread of that depth across the frames (σ) must also be 3 mm or less, or it is downgraded to Unobserved (R-10). This is the only geometry that can produce a Pass or a Fail. |
| **Slate grey** | **Unobserved** | Not properly seen. Can only ever trigger a Rescan. |
| **Orange** | **Inferred** | Reserved: surface filled in by generative shape completion. The service-side stage exists (A-04), but completion samples stay on the server for the disagreement map (A-05: where the samples disagree, used only to suggest the next photo) and are never part of the model you see. The model itself runs only on a CUDA host, through A-12's runner (measured on a Colab T4), and no host that serves suppliers has one configured yet, so on the M2 Max nothing is produced (D-058). Inferred surface is excluded from every deviation calculation and **never** contributes to a verdict. |
| **Magenta** | **Unknown** | A colour the viewer did not expect. Should never appear; if it does, the viewer also shows a warning. |

If the model carries no provenance colours at all (C-19), it's shown in a single flat colour and
the viewer warns that observed and unobserved surface can't be told apart in it.

The 2° and 3 mm limits are the code's current defaults, chosen by the team, not measured values —
the calibration study will set real ones. The provenance depth-agreement gate also defaults to
5 mm and is likewise an unmeasured assumption. If a residual is outside that gate it is excluded
from sigma, but R-25 records the rejected count so this truncation is visible in the uncertainty
evidence instead of silently disappearing.

A warning beginning `completion_failed` or `completion_partial` means the server's shape-completion
step (A-04) didn't finish. The model, its colours and its observed fraction are exactly the same
either way, so there's nothing to redo. On the M2 Max this warning never appears, because
completion isn't set up there (D-058).

**Most of today's models should read mostly blue.** Fusion used to leave wall-like artifact
surfaces around the part spanning the whole board area (R-18, R-20); R-33 found and fixed the
cause (marching cubes could fabricate a face from a single unobserved corner's stored `0.0`) and
confirmed on a fresh rerun of all five golden objects that the walls are gone, 0.2–2.6% of served
faces by face count against 34–79% before the fix (same measure, criterion 1's own "after R-30"
row): observed fraction on the golden objects now runs about 75–92%, not 10–40%. A little slate grey
at the true observed/unobserved
boundary is still expected and is the hard rule working, not a defect.

### 8.2 The four verdicts

**Status: Works now for CAD-backed orders** (I-07 verdict logic, I-09 intake pre-check, I-10
Unverifiable path). R-34 stores the buyer's CAD and spec, and the service can return a real
post-reconstruction verdict for a finished session.

I-10 also makes **Unverifiable available before any capture begins**. When an order has CAD and
I-09 finds that any **critical** feature's tolerance is below the measured method floor,
`createOrder` and `getOrder` include an order-level `verdict: "Unverifiable"` with
`declared_at: "intake"`. Its reason codes name the blocked critical feature(s), and its
`regions` list is empty because no geometry has been captured yet. If a session is created for
that order anyway, `getVerdict` returns the same intake verdict immediately, before
reconstruction; reconstruction cannot turn that method-capability result into Pass or Fail.

D-079 settles mixed specs conservatively: **one Unverifiable critical feature makes the whole
order Unverifiable**. A feature explicitly marked non-critical can still be flagged in
`intake_check`, but it does not block the overall order. D-004 still applies: an order without
CAD has no verdict, even if its spec's intake check contains an Unverifiable flag.

There are exactly four verdict values. No fifth value can be added without a recorded decision,
because the hard rule's guarantees are stated in terms of this closed set.

| Verdict | What it means | What to do |
|---|---|---|
| **Pass** | Every critical region was properly observed, and no observed deviation exceeded the tolerance. | Ship it. |
| **Fail** | An **observed** deviation exceeded the tolerance by a margin larger than the measurement's own uncertainty at that location. | The part is out of spec at a place the camera genuinely saw. |
| **Rescan** | The measurement is not trustworthy *yet* — a critical region was unobserved or too uncertain, the alignment was ambiguous, or the only deviation found lies in a region that was never properly seen. | Shoot it again, covering the named region. Not a judgement on the part. |
| **Unverifiable** | Declared **at intake, before any photograph** — the tolerance asked for is below what this method can resolve for the required reference tier. | Route to a CMM. ProofShape cannot answer this question, and says so up front rather than wasting your time. |

**The distinction that matters most: Fail and Rescan are not the same.** A Fail is a statement
about the part. A Rescan is a statement about the measurement. ProofShape will never convert an
unobserved region into either a Pass or a Fail — if it could not see it, it says so.

### 8.3 The report

**Status: Works now** (C-14 heatmap rendering, C-15 report page, I-06/I-07 real
deviation/verdict backend). For CAD-backed orders, the report can render the real verdict returned
by the service. For an I-10 intake-time Unverifiable result, the report explains the named feature
whose tolerance is below the measured method floor and directs the buyer to a CMM. Orders without
CAD still use the model-only path described in §8.2.

After a reconstruction completes, choose **Open condition report**. You can also open
`report.html?session=<id>` directly for a known session. The page shows the contract verdict and
"What to do" text, every reason code, the critical-region table, orientation status, the reference
used, metric/no-dimensional-claims status, observed fraction, scale-agreement status and the
session id. If the order has no CAD, it says **"No CAD on this order: model only"** rather than
treating that as a report error.

The C-14 deviation heatmap opens by default. Only surface that is both Observed and measured is
coloured by deviation; everything else stays grey (D-005). A region that is not Observed shows
"—" for deviation, never zero. **I-14/D-086 also leaves Observed surface more than 2 mm outside
the CAD's actual outer top-view outline unmeasured.** Concave outer notches are outside that
boundary (though a narrow band up to 2 mm inside concave notches is measured);
interior holes remain eligible so hole defects can still be measured. The 2 mm margin
(amended from 0 mm by G-13) makes outward wall error of up to 2 mm Fail-capable; readings
beyond +2 mm remain unmeasured. The grey outside-outline surface is explicitly **not checked**
and cannot contribute to Pass or Fail.

Choose **Print / Save as PDF** to use the browser's print dialog. Before printing, the page
snapshots the WebGL heatmap and copies its active legend so the exported page keeps both the image
and the signed-mm scale. The one-page mobile print layout still needs the whole-system mobile
check at X-04.

The narrative section shows a short, plain-language summary of the verdict: which regions
counted toward it, their measured deviation, the reason codes, and whether orientation is
ambiguous. It is built deterministically from the verdict's own fields, in code — **not** by a
model. A-09 originally planned an LLM-written narrative, but D-082 found no way to make one safe
against the hard rule (a model's prose could end up stating an outcome the deterministic verdict
disagreed with) across five rounds of review, so v1 serves the templated half only; the LLM path
is kept as tested groundwork for a future story.

---

## 9 · When something goes wrong

**Status:** each row says whether you can actually get that code today. The codes themselves are
**frozen** in `contracts/openapi.yaml`, so these are the real names you will see.

**On the phone, before anything uploads (works now):**

| Code | What happened | What to do |
|---|---|---|
| `frame_rejected_blur` | Motion blur or soft focus. | Hold steadier; pause before each shot. |
| `frame_rejected_exposure` | Too many pixels are pure black or pure white. | Diffuse the light; avoid direct glare on glossy parts. |
| `frame_rejected_duplicate` | You barely moved and the picture barely changed. | Move to the next orbit position. |

**From the service, when you start, upload or finish (works now):**

| Code | What happened | What to do |
|---|---|---|
| `order_code_unknown` | The order code was not recognised. The mock service accepts only `PO-48213-A`; the real service now requires the code to exist in the R-34 order store (§4). Until v1.1 a malformed request body also came back with this code (R-29); it now gets `malformed_request` (D-056). | Check the code or have the buyer create the order first. |
| `buyer_auth_required` | `createOrder` was called without the configured buyer key, with the wrong key, or while the server has no buyer key configured (D-070). | Use the buyer-side key; never put it in the public capture bundle. |
| `cad_unreadable` | The uploaded CAD was empty, unsupported, or rejected by the existing CAD loader. | Export a valid STL, OBJ or GLB and try again. |
| `too_few_frames` | Not enough accepted frames to reconstruct. The real service needs at least 3. | Keep going around the part. |
| `session_not_found` | The service has no session with that id, for example because it was restarted without its saved sessions. | Start a new session. |
| `session_already_finished` | The session has already been finished, so it takes no more frames and can't be finished again. | The first Finish still stands, and its reconstruction runs. To add frames, start a new session. |
| `malformed_request` | The request itself was broken: a session request whose body can't be read, or an upload with an empty photo, a missing part or an unreadable gyro reading (D-056). It is not about the order code or what the photo shows. | Retry; if it repeats, tell the team, since it points at an app bug. |

**Not a contract code — the phone couldn't reach the service (works now, C-18 and C-24):**

| What you see | What happened | What to do |
|---|---|---|
| "No connection to the service — check your network and try again." | Starting, uploading, finishing or polling a session all go over the network; this covers any of them failing before a response came back at all (Wi-Fi dropped, the dev server stopped). The browser's own wording for this ("Load failed" on Safari, "Failed to fetch" on Chrome) is deliberately replaced, since it names no next step. | Check the connection and try again. |
| "The service isn't reachable right now — wait a moment and try again." | The phone reached the server in front of the service, but not the service itself: for example, the reconstruction service on the demo Mac was stopped or restarting, and the capture dev server answered for it with an empty error (C-24, #351). It used to show raw text ending "response body was not valid JSON (status 500)". | Wait, then capture again. The session carries on where it stopped. |
| Either message after an upload ends with "Frames already accepted are kept." | The upload failed for one of the two reasons above, not because of the photo. The frames the service already accepted are saved on its side. | Retry from the same spot once the connection or the service is back. |

**After the page reloads mid-session (works now, C-24):** iOS can reload Safari's page when you
come back from another app. The capture page keeps the session in that tab and offers it back:

| What you see | What to do |
|---|---|
| "An unfinished session is saved in this tab: … Continue it, or start a new one." | Tap **Continue session**. The camera and motion prompts may appear again. The coverage count comes back, and the next frame goes into the same session. **Start new** drops it instead. |
| "Session … was finished. Its reconstruction may still be running." | Tap **Show result**: it picks up the reconstruction where the page left off. |
| After continuing, "This session can't take more frames — start a new session." | The service no longer has that session, or it was already finished. Start a new session with the same order code. |

Opening the capture link in a new tab starts fresh: the saved session belongs to the tab it was
started in. Keep to one tab during a capture.

**From the reconstruction, after you finish (works now):**

| Code | What happened | What to do |
|---|---|---|
| `board_not_detected` | No reference board found in enough frames. | Get more of the sheet in shot; check lighting and glare. |
| `board_partially_occluded` | Too little of the board visible to compute poses. | Move the part toward the centre of the pattern, or shoot from a higher angle. |
| `insufficient_baseline` | Fewer than 3 frames could be posed from the board. | Move further between shots and follow the orbit. |
| `metric_alignment_failed` | The model could not be locked to the board's metric frame. **If the message starts "Fusion failed:"**, the board surface around the part could not be measured: too few board points near it, or the fitted board tilted more than 2° (R-21). It caused 4 of the 5 failed phone sessions in C-13's test, and why phone frames hit it more than the golden photos is not yet known. **If it says the frames carry no EXIF focal length and calibrating from the board failed**, the camera could not be calibrated from the board (D-050), most often because too few frames showed enough of it. The rest of the message gives the exact reason. | Lay the sheet flat, keep as much board visible around the part as possible (§3.4), and shoot the full orbit. |
| `internal_error` | The service itself crashed while reconstructing, or was restarted while your session was still reconstructing (D-056). It is not a problem with your photos. The page shows it as "Reconstruction failed." followed by `internal_error:` and a short message; the details are in the service's log, not on the phone. | Start a new session and reshoot; tell the team, since the log says what went wrong. |
| `no_cad_uploaded` | A verdict was requested for a stored order that has no CAD. | Expected — no CAD, no verdict (D-004). The reconstruction can still exist. |
| `verdict_not_available` | The order has a CAD, but the I-07 verdict logic is not available yet. R-34 deliberately does not invent a result. | Keep the reconstruction; wait for the inspection/verdict stage rather than treating this as Pass or Fail. |

**Not produced yet** (frozen in the contract, nothing raises them):

| Code | Will mean | What to do |
|---|---|---|
| `scale_disagreement` | The independent scale sources disagreed (§7). | Check the printed square size with calipers. Suspect a rescaled printout first. |
| `no_reference_detected` | No reference of any tier in frame (§6). | You get a model with no dimensional claims. Add a reference sheet and reshoot. |
| `vlm_veto` | The vision-language model's semantic check rejected the session: wrong part, hands in shot, a photo of a screen (A-02, not built). Until v1.1 the service borrowed this code for malformed uploads; that is now `malformed_request` (D-056). | Reshoot with the problem the message names fixed. |

**Every failure names its reason.** If something fails without one, that is a bug — report it
rather than reshooting blindly.

---

## 10 · What ProofShape will not tell you

**Status: Works now (as a statement of limits).**

- **Anything about surface it did not see.** Not a Pass, not a Fail — only a Rescan.
- **Anything a generative model guessed.** Completed surface is labelled Inferred, drawn
  distinctly, and excluded from every deviation calculation. The model's guess directs the camera;
  it never judges the component.
- **Metrology-grade measurements.** Several millimetres on hand-sized parts, complementing a CMM,
  never replacing one.
- **Any dimensional claim at all, without a reference in frame.**
- **Tolerances below its own noise floor.** Those are declared Unverifiable at intake, on purpose.

**And, today specifically:**

- **Trustworthy dimensions.** Models currently come out 4–9% small (§7, R-22) until R-23 lands.
- **A clean surface.** Models still carry fusion artifacts around the part (§8.1). They are labelled
  Unobserved, so they cannot affect a verdict, but they are there.
- **Transparent parts.** A clear glass object was not reconstructed, and the board showed through
  it (C-13's phone sessions). This is a known weakness of image-based reconstruction, not
  a bug to fix.

---

## Where else to look

| You want | Read |
|---|---|
| How to run the app or the service | [`capture/README.md`](../capture/README.md), [`recon/README.md`](../recon/README.md) |
| What a term means | [`docs/glossary.md`](glossary.md) |
| Why something works this way | [`docs/decisions.md`](decisions.md) |
| The proposal, the final report and the final deck | [the `final-submission` release](https://github.com/proofshape/proofshape/releases/tag/final-submission) |
| The exact API shapes | [`contracts/openapi.yaml`](../contracts/openapi.yaml) |
| What is built so far | [`stories/README.md`](../stories/README.md), [`docs/progress-log.md`](progress-log.md) |

---

## Maintaining this manual

Flip a section from **Planned** or **In review** to **Works now** in the same pull request that
makes it true — not afterwards. A manual that describes more than the system does is worse than no
manual, because it is the one document a reader has no way to check against reality.

When no single implementation story owns a manual catch-up, reconciliation or record correction,
that maintenance is **P-lane planning work under D-052**. The P story owns bringing the manual back
in step with `main`; it does not silently rewrite history or attribute late maintenance time to the
story that originally shipped the behavior.

When a section's behaviour is set by a decision, cite the decision number rather than restating its
reasoning — the reasoning belongs in `docs/decisions.md` and drifts if copied.

**Never write a measured figure here that has not been measured.** Accuracy, tolerance, noise
floor, latency: if the number does not exist yet, say it does not exist yet and name the milestone
that will produce it.

*Last checked against `main` on 2026-10-17. The catch-up pass that started on 2026-10-16 found
nothing here updated since 2026-09-25, while most of the capture app and the reconstruction
engine had landed. C-13's lines were flipped from In review to Works now in the pull request that
merged it (#146).*


## VLM capture observations (A-01)

With GEMINI_API_KEY configured on the server, sampled accepted photographs are sent to
Google's Gemini Developer API (`gemini-3.5-flash-lite`), including the first photograph
as the reference for later samples. The operator must confirm the API tier and account
before enabling it; see D-055 and recon/README.md. The key never reaches the phone app.
The free tier is acceptable only for team-owned, non-confidential test parts: under
[Google's API terms](https://ai.google.dev/gemini-api/terms), unpaid inputs/outputs may be
used for product improvement and human review. Real supplier photographs require the paid
tier, whose prompts/images/responses Google does not use for product improvement.
Without a key, or on errors/timeouts, evidence explicitly says `unchecked` with its reason.
These checks describe the same part, hands blocking it, screen photographs, lighting and
a coaching hint. They do not decide Pass/Fail, alter geometry or reject the upload.
Since A-11 (contract v1.1, D-056), each upload's response carries the newest completed
check (its hint and the four checks, never the model name, token counts or `unchecked`
reasons), and the capture page shows the hint as a tip (§5). An incorrect part in the first reference
frame can still look consistent in later frames; CAD registration must catch that case.
