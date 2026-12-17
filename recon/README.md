# recon

The reconstruction engine (backend lane) — board detection, per-frame camera pose, VGGT
reconstruction (MASt3R and COLMAP behind a config flag), TSDF fusion, provenance, and the
FastAPI endpoint that `capture/` talks to.

This directory is registered as the `recon` Python package: from the repository root,
`pip install -e .` installs it in editable mode.


## R-14 · reconstruction HTTP service

`recon.service` implements the frozen F-03 `/v1` operations and stores each session below
`PROOFSHAPE_DATA_DIR` (default `proofshape-data/sessions`). Frame uploads use multipart form data;
the `gyro` part is a JSON blob exactly as D-041 specifies.

Run the API locally with:

```bash
uvicorn recon.service:app --host 0.0.0.0 --port 8000
```

The backend reconstructs on `cuda` unless `PROOFSHAPE_RECON_DEVICE` says otherwise. On the M2 Max
set `PROOFSHAPE_RECON_DEVICE=mps` (D-010, D-049); C-13's phone check runs this way, see
`capture/README.md`.

`finishSession` hands the saved frames to the existing R-02 → selected reconstruction backend →
R-04 → R-07 → R-08 → R-09 → R-10 chain in a FastAPI background task. The resulting GLB is served from the
URL returned by `getReconstruction`. R-25 makes R-09 require a signed camera-facing surface
normal as well as trusted depth agreement, records how many otherwise-eligible observations the
depth gate rejected, and makes `observed_fraction` an area-weighted share from R-10's final
post-downgrade labels — the same labels encoded in the served GLB. Order codes are checked
against R-34's order store (`PROOFSHAPE_ORDERS_DIR`, default `proofshape-data/orders`), so a
session can only start for an order created through `createOrder`. Tests can still inject the set
of known codes.

The frozen `ReconstructionResult` schema has no structured failure object for `status: failed`.
R-14 therefore keeps the R-02/R-04 `ErrorDetail` code and message in the persisted session record
and returns a contract-valid failed result with the same code/message in `warnings`; changing the
wire schema would require the D-031 contract-change process. Optional metadata such as
`observed_fraction` and `scale_agreement` is omitted when the pipeline has no measured value
rather than fabricated.

## R-36 · demo day on the M2 Max (runbook)

D-072 runs the demo's reconstruction service on @TabeenRaoof's M2 Max (32 GB). The phone reaches
it through the capture app's HTTPS dev server on the local network (D-049). It is the path for
the integration runs (X-03, X-04), the backup recording (X-05, which is Blocked: no recording is
recorded in the repository yet) and the final presentation (most likely Fri Dec 11; O-002 has no
written course notice). Every step below was run at home on 2026-11-15 and 2026-11-16 (the figures
are in `stories/R/R-36.md`). The rehearsal in the defense room or on its network was not run. The
team waived it, and the go/no-go rule below applies instead (R-36, 2026-12-10).

**Type each command block as shown.** zsh doesn't treat `#` as a comment at an interactive prompt,
so the explanations are kept in the text, not in the commands.

### What to bring
- The M2 Max and its charger.
- The iPhone, using Safari.
- A printed reference sheet: the G-06-calipered board.
- The part, and its CAD file on the Mac (s-04's is
  `fixtures/reference_cad/s04_triangular_prism_60-26-65x30mm.stl`).
- A Gemini API key, if the live VLM tip is part of the demo.
- A network where the phone can reach the Mac. Campus Wi-Fi often blocks devices from seeing each
  other. The fallback is the iPhone's Personal Hotspot, with the Mac joined to it.

### One-time setup, from a clean checkout
`scripts/bootstrap_dev_env.sh` makes `.venv` and installs `requirements.txt`. Use Python 3.11:
the pinned open3d 0.18 has no wheel for 3.12 or later (#200). torch and torchvision go in before
VGGT, which is the only line in `requirements-gpu.txt`. VGGT fails without torchvision (R-17). The versions below are the ones the M2 Max ran on
2026-11-16. `npm ci` installs the capture app.

```bash
bash scripts/bootstrap_dev_env.sh
.venv/bin/python -m pip install torch==2.14.1 torchvision==0.29.1
.venv/bin/python -m pip install -r requirements-gpu.txt
(cd capture && npm ci)
```

Check that Metal is visible (this prints `True`), then fetch the VGGT weights once. They take
4.7 GB under `~/.cache/huggingface` and are never committed. `HF_HUB_DISABLE_XET=1` makes the
download use plain HTTP: R-17's first download failed after 80 minutes on a Hugging Face Xet CDN
error.

```bash
.venv/bin/python -c "import torch; print(torch.backends.mps.is_available())"
HF_HUB_DISABLE_XET=1 PYTHONPATH=.:inspect .venv/bin/python -c "from vggt.models.vggt import VGGT; VGGT.from_pretrained('facebook/VGGT-1B')"
```

The warm-up run below uses golden s-04's frames. Fetch them with
`bash fixtures/download_golden_capture.sh`, or unzip the s-04 folder from Drive into
`fixtures/data/golden_capture/s-04`.

Make a buyer key and keep it in a file outside the repository, readable only by you. Make a new
one if it's ever shown on a projector or pasted anywhere.

```bash
openssl rand -hex 16 > ~/.proofshape_buyer_key
chmod 600 ~/.proofshape_buyer_key
```

### Before the session
1. **Restart the Mac and close every other app.** A 30-frame run peaks around 17 GB. The first
   run on a Mac that had been up for days, with swap almost full, took 113.5 s instead of
   31–51 s.
2. **Join the network** the phone will use: the room's Wi-Fi, or the iPhone's Personal Hotspot.
3. **Terminal 1, the service**, from the repository root. The Gemini line is optional: it asks for
   the key without echoing it. Without the key, frames are recorded as `unchecked` and no tip is
   shown. The service sets `OMP_NUM_THREADS=1` itself on macOS (R-31).

   ```bash
   export PROOFSHAPE_BUYER_KEY=$(cat ~/.proofshape_buyer_key)
   read -rs 'GEMINI_API_KEY?Gemini API key: '; export GEMINI_API_KEY
   PROOFSHAPE_RECON_DEVICE=mps PYTHONPATH=.:inspect .venv/bin/uvicorn recon.service:app --host 127.0.0.1 --port 8000 --workers 1
   ```

4. **Terminal 2, the warm-up run**, from the repository root. It sends golden s-04 through the
   same HTTP flow the phone uses, creating its own order. The script requires
   `PROOFSHAPE_ENDPOINT_TOKEN` to be set, but the local service ignores its value. On 2026-11-15,
   30 frames took 47–50 s here. Leave this terminal open for the fallback below.

   ```bash
   export PROOFSHAPE_BUYER_KEY=$(cat ~/.proofshape_buyer_key)
   export PROOFSHAPE_ENDPOINT_TOKEN=local
   PYTHONPATH=.:inspect .venv/bin/python scripts/smoke_r14.py fixtures/data/golden_capture/s-04 --base-url http://127.0.0.1:8000
   ```

5. **Terminal 3, the phone path**, in `capture/`. It prints `https://<LAN-IP>:5173/`, the Mac's
   address on the current network.

   ```bash
   cd capture
   PROOFSHAPE_RECON_PROXY=http://127.0.0.1:8000 npm run dev:device
   ```

6. **Create the order.** The service refuses any code that isn't in its order store, and
   `PO-48213-A` works only against the contract stub.
   - Open `https://<LAN-IP>:5173/buyer.html` on the Mac.
   - Paste the buyer key (`pbcopy < ~/.proofshape_buyer_key` puts it on the clipboard without
     showing it).
   - Choose **the CAD of the part being scanned**, and create the order.
   - The page shows the order code and a capture link ending in `?order=PO-…`.

   A CAD for a different part is accepted, and silently measures the wrong shape: one home run
   had the hexagon's CAD on an s-04 order.

   **Fallback,** if the page misbehaves: create the order from terminal 2, then open
   `https://<LAN-IP>:5173/?order=<order_code>` with the code it returns. The spec below is one
   critical edge feature at 5 mm, the one G-15 used, above the 3.69 mm intake floor. Change the
   `cad=` path to the CAD of the part being scanned. An empty spec (`{}`) creates an order that
   never gets a verdict, only `verdict_not_available`.

   ```bash
   printf '%s' '{"assumptions":[],"features":[{"name":"Outer edges","kind":"edge","critical":true,"tolerance_mm":5}]}' > /tmp/proofshape-spec.json
   curl -s -H "X-ProofShape-Buyer-Key: $PROOFSHAPE_BUYER_KEY" -F 'spec=@/tmp/proofshape-spec.json;type=application/json' -F 'cad=@fixtures/reference_cad/s04_triangular_prism_60-26-65x30mm.stl' http://127.0.0.1:8000/v1/orders
   ```

7. **On the iPhone,** open the capture link in Safari. The dev server's certificate is
   self-signed, so Safari warns that the connection isn't private. Choose *Show Details*, then
   *visit this website*, and confirm. Do this again if Safari asks after the dev server restarts.
   Then allow the camera and motion access.
8. **Capture around the part until coverage reads 13/13.** The service then finishes the session
   by itself (A-15), so expect about 13 frames: the Dec 3 hosted sessions each stopped at 13.
   **Finish session** is the fallback if it doesn't. Write down the accepted frame count. Stay in
   the same Safari tab. Switching to another app is fine: if iOS reloads the page, it offers the
   session back (C-24). At home, before automatic finish, 15–23 frames gave a model 31–51 s after
   Finish, and the report link opens from the result.

### Go / no-go on the day (agreed on #371, 2026-12-10)
- **Check before going live.** In the room, before the presentation, run one session end to end
  on the network you'll present on: the room's Wi-Fi, or the iPhone's Personal Hotspot with the
  Mac joined to it. It passes when the report opens on the phone. Note the network and the time
  from Finish to model.
- **No check, or a failed check: no live demo.** Show the saved report instead.
- **If the live run fails during the talk,** or the model isn't back 2 minutes after Finish,
  switch to the saved report. Don't troubleshoot in front of the audience.
- **The saved report** is the offline copy of `sess_5216bb4622da`'s report (Pass, 2026-11-30),
  a single HTML file on the M2 Max. Open it once with Wi-Fi off before the talk, and check that
  the verdict and the 3D model show.

### If something goes wrong
- **The phone shows "The service isn't reachable right now — wait a moment and try again."** The
  service is down, and Vite's proxy answers for it with an empty 500 (#351, C-24). Run terminal
  1's last command again, wait for "Application startup complete", then capture again on the
  phone. The same session continues, and frames already accepted are kept. That was tested after
  91 s and 138 s outages (R-36), and again on 2026-11-18 (C-24).
- **The page reloaded mid-session.** It says "An unfinished session is saved in this tab". Tap
  **Continue session**, allow the camera and motion again if asked, and carry on: coverage comes
  back, and the next frame goes into the same session. If Finish had already gone through, tap
  **Show result** instead. (#352, C-24.)
- **The session is gone anyway**, for example the link was opened in a new tab, or the phone says
  "This session can't take more frames". Open the capture link again and start a new session. An
  order can be used for more than one session.
- **The phone can't load the page at all.** The network keeps devices apart. Move both onto the
  iPhone's Personal Hotspot, then restart terminal 3, because the LAN address changes.
- **The first run is very slow.** Memory: see step 1, and the ceiling below.

### Memory ceiling
The demo needs the 32 GB M2 Max. On the 18 GB fallback Mac, a session fits only about 14 phone
frames (measured on #146). The app doesn't cap frames, so the supplier has to stop there by hand.
VGGT reloads for every session (14–26 s at home), and the service drops to about 0.2 GB between
sessions.

### Shutting down
1. Ctrl-C terminal 3 first: it's the one on the LAN.
2. Ctrl-C terminal 1.
3. In each terminal still open, run `unset GEMINI_API_KEY PROOFSHAPE_BUYER_KEY`.
4. Turn Personal Hotspot off if it was used.
5. Sessions and orders stay in `proofshape-data/` (gitignored). Delete them if they shouldn't be
   kept.

## R-15 · container and deploy (runbook)

The repository-root `Dockerfile` packages the R-14 service on the CUDA PyTorch build the Lightning
Studio was validated on. It contains the VGGT backend only (D-009's default): MASt3R and COLMAP are
not installed in the image, so setting `PROOFSHAPE_RECON_BACKEND` to either fails the session.
`scripts/container_entrypoint.sh` downloads the VGGT-1B weights into `HF_HOME` at start-up, so the
weights are never baked into the public image. It then serves on port 8000 with exactly one uvicorn
worker. The reasons for one worker and one replica, plus the rest of the deploy policy, are in
D-042.

Every merge to `main` that touches the image publishes `ghcr.io/proofshape/proofshape-recon:main`
(`.github/workflows/recon-image.yml`). That starts no GPU. Starting the service is a separate
manual step.

### One-time setup (a repository admin, once)

1. **Lightning credentials.** From the Lightning account that owns the team's teamspace, get the
   user id and an API key, then:
   ```bash
   gh secret set LIGHTNING_USER_ID
   gh secret set LIGHTNING_API_KEY
   gh variable set LIGHTNING_TEAMSPACE --body "<owner>/<teamspace>"
   ```
2. **Endpoint token.** Generate it, store it as a secret, and put the same value in the team's
   password manager. GitHub never shows a secret again, so the password manager is how members
   get it for testing.
   ```bash
   python3 -c "import secrets; print(secrets.token_urlsafe(32))"
   gh secret set PROOFSHAPE_ENDPOINT_TOKEN
   ```
3. **Gemini Developer API key (A-01).** Confirm the API tier and owning Google
   project/billing account (D-055), then `gh secret set GEMINI_API_KEY`. The deployment
   script requires this for `start`, passes it on both create/update calls and redacts it
   from logs. `stop` needs no Gemini key. The service itself can start without a key,
   recording sampled checks as `unchecked` rather than inventing success.
4. **Make the image public**, once, after the first `recon-image` run on `main`. Go to GitHub →
   `proofshape` organisation → Packages → `proofshape-recon` → Package settings → Change
   visibility → Public. Lightning pulls it without registry credentials. Check that it worked
   while logged out:
   ```bash
   docker logout ghcr.io && docker buildx imagetools inspect ghcr.io/proofshape/proofshape-recon:main
   ```
   If "Change visibility" shows **"Setting is disabled by organization administrators"**, that's
   a separate org-level policy, not the package's own settings — an organisation **owner** needs
   to go to `https://github.com/organizations/proofshape/settings/packages` first and allow
   `Public` under "Package creation," then return to the package page and change its visibility.
5. **Lightning teamspace credits.** A Lightning account can hold credits without any being
   usable: if the org's total credits are sitting **unallocated** rather than assigned to the
   teamspace the deployment runs in, the T4 itself still starts and runs, but the public endpoint
   never answers — TCP connects, every TLS handshake resets instantly, and this can persist for
   an extended period with no error anywhere in the deployment's own logs (confirmed on the first
   real deploy, 2026-10-06/07). Check `Settings → Activity` in the Lightning web UI: if
   "Credits across teamspaces" is 0 while "Unallocated credits" is nonzero, allocate some to the
   teamspace (`Settings → Teamspaces → <name>`) before assuming anything is broken.

### Each time you need the service

```bash
gh workflow run deploy-recon.yml --ref main -f action=start
gh run watch "$(gh run list --workflow deploy-recon.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
```

The run ends with `R-15 DEPLOY: READY at https://…`, also shown in the run's summary, along with
the image digest and commit it deployed. Expect this to take a while: a fresh replica downloads
the model weights before it first reports ready, and `start` then makes one more
`lightning deployment update` telling the service its own real public URL (Lightning's proxy
doesn't forward a usable `Host`, see Notes in `stories/R-15.md`) and waits for that restart too.
Then check it, with the token from the password manager:

```bash
export URL=https://…                         # from the run summary
export PROOFSHAPE_ENDPOINT_TOKEN=…            # from the password manager, never typed on a command line you share

# TLS and auth: -v shows the TLS handshake; without the token this must be refused (401/403) ...
curl -v -o /dev/null -w '%{http_code}\n' -X POST "$URL/v1/sessions" \
  -H 'Content-Type: application/json' -d '{"order_code": "R15-CHECK"}'
# ... and with it, 201 Created.
curl -s -w '\n%{http_code}\n' -X POST "$URL/v1/sessions" \
  -H "Authorization: Bearer $PROOFSHAPE_ENDPOINT_TOKEN" \
  -H 'Content-Type: application/json' -d '{"order_code": "R15-CHECK"}'

# End to end: real golden frames in, GLB out, over HTTPS. gdown isn't in any requirements file
# yet; if Drive rate-limits it, download the s-04 folder as a zip in a browser instead.
python3 -m pip install gdown
bash fixtures/download_golden_capture.sh
python scripts/smoke_r14.py fixtures/data/golden_capture/s-04 --base-url "$URL"
```

The smoke check passes only if the GLB link the service returns is also `https://`. That catches
the TLS-terminating proxy downgrading it.

**Stop it when you're done. Nothing else will.** It bills the T4 for as long as it exists. It is
created with a four-hour `--max-runtime`, but that did **not** take it down in practice. The first
deploy was still there 28.5 hours later, and the teamspace's credits ran out in that window
(2026-10-06/07, see `stories/R-15.md`). Run this as soon as you've finished checking:

```bash
gh workflow run deploy-recon.yml --ref main -f action=stop
```

If a start fails, read the replica's logs with `lightning deployment logs proofshape-recon
--teamspace <owner>/<teamspace>` (needs `pip install lightning-sdk` and `lightning login`).

### Build and run it locally

```bash
docker build --platform linux/amd64 -t proofshape-recon:local .
docker run --rm -p 8000:8000 -e PROOFSHAPE_PREFETCH_MODEL=0 proofshape-recon:local
```

Without an NVIDIA GPU this proves only that the service answers (`POST /v1/sessions` → 201):
reconstruction itself fails with an explicit "cannot see a GPU" message. Day-to-day development
stays native, per D-012.

### Known limits

- Sessions live on the container's disk. Stopping or restarting the deployment loses them.
- One replica, one worker (D-042). Two sessions finishing at once would reconstruct concurrently
  on the one T4. That case is untested, so run one session at a time.
- VGGT only, as above.

## R-01 · run VGGT on a golden capture

On the shared Lightning GPU Studio (D-036):

```bash
bash scripts/bootstrap_dev_env.sh
pip install -r requirements-gpu.txt           # VGGT, pinned upstream commit
export HF_HOME=<Teamspace Drive folder>/hf    # keep model weights out of git and Studio-local disk
bash fixtures/download_golden_capture.sh
python -m recon.vggt_runner fixtures/data/golden_capture/s-04
```

Writes `poses.npz`, `depth.npz`, `points.ply` and `run.json` (per-stage timings) to
`fixtures/data/recon_runs/s-04/`. Poses are in VGGT's own arbitrary scale, not metric, and the
intrinsics are in VGGT's resized-image pixels (`processed_image_size_hw` in `run.json`), not the
full-resolution photo pixels R-02 uses.


## R-11 · MASt3R behind the config flag

R-11 keeps VGGT as the D-009 default and adds MASt3R as an alternative selected by one
configuration value. Both backends take the same capture folder and write the same four files:
`poses.npz`, `depth.npz`, `points.ply` and `run.json`.

On the shared Lightning T4:

```bash
bash scripts/bootstrap_mast3r.sh
export PROOFSHAPE_RECON_BACKEND=mast3r
python -m recon.reconstruction_runner \
  fixtures/data/golden_capture/s-04 \
  --out-dir fixtures/data/recon_runs/s-04-mast3r
```

Or select it explicitly with `--backend mast3r`. With no flag or environment variable,
`recon.reconstruction_runner` still chooses VGGT.

MASt3R is pinned to upstream commit
`f5209afc300cec36239a7ac992263f36847bbba0`. The adapter intentionally reads stored JPEG
pixels without applying EXIF orientation, matching R-01/R-02. MASt3R's camera-to-world poses
are inverted into R-01's camera-from-world convention, and the PLY is rebuilt from the saved
depth, intrinsics and poses so all four artifacts describe the same geometry.

The MASt3R code is CC BY-NC-SA 4.0 and its checkpoint documentation also asks users to review
the training-data licences. Treat this as an academic backend unless those restrictions are
cleared for another use. Its output is not accepted as metric inspection evidence by itself;
R-04 still establishes board-frame scale.

## R-12 · COLMAP behind the config flag

R-12 adds COLMAP as a third reconstruction backend while keeping VGGT as the D-009 default.
It takes the same capture folder and writes the same four-file contract:
`poses.npz`, `depth.npz`, `points.ply` and `run.json`.

On the shared Lightning T4 / CUDA 12.8 environment:

```bash
python -m pip install -r requirements-colmap.txt

python -m recon.reconstruction_runner \
  fixtures/data/golden_capture/s-04 \
  --backend colmap \
  --device cuda \
  --out-dir fixtures/data/recon_runs/s-04-colmap
```

R-02 must already have produced the board-pose file for the capture. For `s-04` that is
`fixtures/data/board_poses/s-04/board_poses.npz`.

COLMAP may import phone GPS metadata during feature extraction. R-12 deliberately clears those
priors and replaces them with R-02 board-derived Cartesian camera-position priors, so GPS and
board coordinate systems are never mixed.

The dense path uses COLMAP image undistortion, PatchMatch stereo and geometric stereo fusion.
If COLMAP cannot register every input frame needed by the common ProofShape output contract,
R-12 records an explicit refusal instead of fabricating missing geometry.

COLMAP geometric depth does not provide VGGT-style learned confidence. For the shared file
contract, `depth_conf` is therefore a binary validity mask: `1.0` means finite positive
geometric depth and `0.0` means invalid or missing depth. It is not a probability, learned
confidence score, or measured uncertainty; that meaning is also recorded in `run.json`.

The board positions are reconstruction priors, not an object-accuracy measurement. COLMAP
output is not accepted as metric inspection evidence by itself; R-04 remains the authoritative
metric-alignment stage.

## R-02 · board detection and per-frame camera pose

Runs anywhere — laptop, Studio or CI; no GPU or PyTorch needed:

```bash
bash scripts/bootstrap_dev_env.sh
bash fixtures/download_golden_capture.sh
python -m recon.board_pose fixtures/data/golden_capture/s-04
```

Writes `board_poses.npz` (camera-from-board extrinsics in **millimetres**, NaN where a frame has
no pose; intrinsics; every detected ChArUco corner for R-03) and `board_poses.json` (per-frame
status, failure reason and reprojection error) to `fixtures/data/board_poses/s-04/`. Frames are
read in their stored sensor orientation, ignoring EXIF rotation, to match R-01's VGGT loader.
Until R-03 lands, intrinsics come from the EXIF 35 mm-equivalent focal length; that's
approximate, and the source is recorded on every frame.

## R-03 · camera intrinsics from the board

R-03 consumes R-02's saved ChArUco corner observations; it does not detect the board again:

~~~bash
python -m recon.camera_intrinsics fixtures/data/board_poses/s-04
~~~

By default it writes `intrinsics.npz` and `intrinsics.json` under
`fixtures/data/camera_intrinsics/s-04/`. The primary path calibrates one session-level camera
matrix and distortion vector from the board views and reports overall plus per-view reprojection
RMS in pixels.

If board calibration cannot be solved, the command explicitly falls back to R-01's VGGT
intrinsics from `fixtures/data/recon_runs/<sample>/`. VGGT's K is in resized-image pixels, so
R-03 rescales x and y independently to R-02's original stored-sensor pixel frame before taking
the session median. The output always records `source` and, for fallback, `fallback_reason`;
there is no silent substitution. Reprojection error is a calibration self-consistency measure,
not a metric-accuracy claim.

## R-04 · metric alignment

Align R-01's arbitrary-scale camera centres to R-02's metric board-frame camera centres:

```bash
python -m recon.metric_alignment \
  fixtures/data/recon_runs/s-04 fixtures/data/board_poses/s-04
```

The command pairs poses by frame name, solves a 3D similarity transform, and writes
`metric_alignment.json` beside the reconstruction output. The report includes the scale,
rotation, translation in millimetres, and per-frame camera-centre residuals. Residuals are not
an object-accuracy or tolerance result; known-size validation requires an independent measured
reference.

## R-05 · scale agreement check

`recon.scale_agreement.check_scale_agreement` compares the three independent scale sources from
D-007 -- the nominal printed board pitch, an optional caliper reading, and an optional CAD
registration residual (I-03's `free_scale_residual`, model ÷ CAD − 1) -- and flags the session
if any two disagree by more than about 2%. Each is converted to the same quantity before
comparing, true printed pitch ÷ nominal pitch, since they start out as different kinds of
quantities; see D-039 for the full reasoning. Board pitch alone is never accepted -- at least one
of the other two sources must also be supplied.

The conversions are:
- board pitch: 1.0;
- caliper: `caliper_reading_mm / board_pitch_mm`;
- CAD: `1 / (1 + r)`.

The CAD one is a reciprocal because a page printed small makes the model come out large (#181,
R-41, D-039's 2026-11-19 amendment). R-42 calls the check after CAD registration, using
the nominal ChArUco pitch and the selected candidate's Observed-only free-scale residual.
It persists and serves the existing optional `scale_agreement` result (source names and
flag only). Without CAD, a usable residual, or metric ChArUco scale, no board/CAD comparison
is invented; a check error is logged and the result omitted without failing reconstruction
or suppressing deviation measurement. The caliper source remains out of scope: the frozen
contract has no typed caliper request field. This diagnostic is not a new Pass/Fail rule.
During the existing gap between reconstruction completion and CAD measurement completion,
the field can be absent; reload the report after measurement to see the final result.

Real-data reliability is unresolved: the Nov 26 post-merge review flagged seven of ten
correct metric ChArUco parts on the saved-model calculation. See
[R-42's results](../stories/R/R-42.md#real-data-limitation-2026-11-26-post-merge) and
[issue #456](https://github.com/proofshape/proofshape/issues/456). A flag is not proof of substitution or scale error, and a non-flag
does not prove accuracy. The current diagnostic remains live pending a team-agreed
interim serving policy; no threshold change is made here.

## R-13 · per-stage latency table

Every backend's `run_on_capture` (`vggt_runner`, `mast3r_runner`, and `colmap_runner` once R-12
lands) returns a `timings` dict already embedded in `run.json`; `recon.timing.format_timing_table`
renders it as one table -- stage, seconds, share of total -- shared by every runner's own CLI
and by the unified `recon.reconstruction_runner` entry point, so none of them has to format it
separately. Frame discovery (`find_capture_frames`) is its own timed stage now, listed first.
This fed the M2 gate in the sprint plan (removed, D-087) ("the latency table decides interactive vs
batch") -- there's no numeric target anywhere for that gate, so this table is what a human reads
to judge "nearly free," not a pass/fail check this code makes itself.

Still open: COLMAP isn't on `main` yet (R-12), so the table above has only been produced for
VGGT and MASt3R so far; recording all three on the same capture needs R-12 merged and one real
run on the shared Lightning GPU.

## C-08 · next-view scoring

`recon.next_view` answers "which camera position would see the most surface that isn't properly
observed yet?" It generates candidate views on a hemisphere over the part: 25-40 cm, at most 60°
from vertical (proposal §6.2), every value an overridable constant. It scores each candidate by
how many under-observed vertices it would see unoccluded, using Open3D raycasting on the CPU, and
ranks them best first. "Under-observed" means R-09's `Unobserved` label after R-10's sigma
downgrade, so the CLI reads R-10's output directly:

```bash
python -m recon.next_view <run>/uncertainty           # writes <run>/uncertainty/next_view/next_view.json
python -m recon.next_view <run>/uncertainty --out-dir /tmp/nv --max-angle-from-vertical-deg 45
```

The hemisphere is centred on the part's footprint, not on the board's corner origin. Ties on the
count are broken by how square-on the view is. Open3D is a pinned `requirements.txt` dependency
for this (D-047). The reasoning for each of these choices is in `stories/C/C-08.md`. The scorer
isn't wired into C-07's arrow yet; that's a separate step no story owns.

`--disagreement-dir <run>/completion/disagreement` adds A-05's map (below): every candidate also
gets the disagreement weight it would see and a `disagreement_rank`, and the report adds
`best_by_disagreement`. The list's own order stays C-08's.

## A-01 · sampled VLM observations

Install the pinned `requirements.txt`. For local use, copy `.env.example` to `.env.local`,
fill `GEMINI_API_KEY` in a private editor, then load it into the **server's** environment:

```bash
set -a
. ./.env.local
set +a
uvicorn recon.service:app --host 0.0.0.0 --port 8000
```

Never put the key in `capture/`, a browser environment, command output, a screenshot or git.
Without a key the service starts and records `missing_api_key`; deployment `start` refuses
an absent key before touching Lightning. Existing environment credentials do not choose
another Google backend: this code explicitly uses the Developer API.

Samples are frame 0, indices divisible by 5, and the final accepted frame exactly once.
A-14 deliberately keeps that A-01 rule: the repository has no measured 25-30-frame free-tier
rate/latency run that would justify increasing the session to one Gemini call per accepted frame.
That means this is **sampled supervision, not all-frame supervision**. An unsampled bad frame can
be missed; R-36/#354 observed exactly that when a screen photograph landed on frame 6 of a
15-frame session (the checked set is 0, 5, 10, 14). A-02's future veto therefore covers exactly
the sampled frames unless a later measured change widens the rule.

Frame 0 is the reference and is inspected as the reference itself: its prompt must not ask the
supplier to provide or compare against frame 0. For later frames the prompt states that the camera
intentionally orbits a stationary part, so a changed viewpoint or apparent image orientation is
not by itself a change to the physical part. A wrong reference still cannot be detected merely by
comparing later frames against it. Each worker writes `<session>/vlm/frame_NNNN.json`;
`run_session` writes `<session>/vlm_checks.json` after the pipeline, including failure paths.
API/parse failures are `unchecked`, never guessed observations. Empty `token_usage` means usage
was not reported, not a zero-cost call. Queue and time bounds are in D-055.

Since contract v1.1 (A-11, D-056), each upload's 202 response carries the newest *checked*
result as `vlm_feedback` (`vlm_check.latest_checked`, read from disk, never waiting on the
model); model, token and `unchecked` details stay server-side. These observations do not
veto reconstruction, set a verdict or alter measured geometry. A-02 will define policy. If A-02 makes `unchecked` block a Pass, an outage or missing key will
turn affected sessions into Rescan; that choice is not made here.

### Real API and deployment check — pending

This check sends photographs to Google and may incur charges under the chosen API tier.
Before running, confirm the API tier and account/project. Use an approved golden capture,
a real photograph of a screen, and a real photograph of a different part; keep them out
of git. Run from the installed repository root after loading `.env.local`:

```bash
python scripts/check_vlm.py fixtures/data/golden_capture/s-04 \
  --screen-photo /absolute/private/screen.jpg \
  --wrong-part /absolute/private/different-part.jpg \
  --api-tier paid --billing-account '<confirmed-project-or-account>' \
  --output /absolute/private/a01-vlm-evidence.json
```

Select the actual `free` or `paid` tier; for a free project identify that project and state
that no billing account is linked. The script records sample indices, replies, actual model
versions, API requests started and returned token counts for three runs: golden frames,
reference+screen photo and reference+wrong part. Exit 0 means complete valid replies, **not**
that the semantic check was correct. Read the report: screen_photo must be true for the
screen photograph and same_part false for the wrong part. Record any negative result;
do not claim a measured accuracy/cost/latency from this small check. Share only a redacted
summary in the story notes, not private account identifiers or images.

For deployment, run the existing main-only start/stop runbook after this PR merges. The
pinned Lightning SDK 2026.10.1 source was inspected: both create and update declare
`--env` with `multiple=True`. The live check must still confirm both GEMINI_API_KEY and
PROOFSHAPE_PUBLIC_BASE_URL survive the second update, with logs containing neither key
nor endpoint token. Never deploy this branch, and stop the billed GPU after the check.

## R-25 · provenance occlusion and final coverage

A vertex can only be Observed by a frame when its mesh normal faces that camera and its trusted
pixel depth agrees within the configurable provenance tolerance (default 5 mm; an unmeasured
assumption, not a calibrated accuracy claim). Residuals rejected by that depth gate are counted
per vertex and carried into `uncertainty.json`; sigma still uses only accepted residuals, so the
truncation is explicit rather than hidden. Final `observed_fraction` is weighted by triangle area
after R-10's sigma downgrade and therefore describes the GLB the service actually returns.

## A-04 · shape completion stage (service side)

After R-10, `run_reconstruction_pipeline` runs a completion stage (`recon/completion.py`), timed as
`stage_timings_s["completion"]`. It only reads upstream artifacts and writes inside
`artifacts/completion/`, so the served GLB and every upstream file are byte-identical with it on or
off. Completed surface is **Inferred**: it steers capture guidance (A-05) and never touches a
verdict (D-005, D-006). `recon/provenance.py` defines `LABEL_INFERRED` and `INFERRED_COLOR`, but no
served file carries them yet.

**What it does.**
1. **Isolates the part** from the served mesh's Observed vertices. The cleaned mesh still carries a
   thin board skin connected to the part (A-10), so the stage:
   - starts from a *core* above fusion's own cut (`tsdf_fusion.json`'s `board_surface`) plus
     `skin_allowance_mm`;
   - keeps that core's largest spatial cluster;
   - adds back lower wall vertices inside a cone under the core (`min_wall_angle_deg`).
2. **Samples a partial cloud** (`input/partial_zup.ply`) and turns it z-up for the model.
3. **Picks a photo** (`input/view.png`): the posed frame that observed the most kept vertices,
   cropped in stored sensor pixels, then turned upright by its EXIF orientation.
4. **Writes `request.json`** in the contract format (`recon/completion_contract.py`, D-058).

**Environment.**

| Variable | Default | Effect |
|---|---|---|
| `PROOFSHAPE_COMPLETION` | unset (stage on) | Only the literal `0` turns the stage off: no folder, no timing key, no warning |
| `PROOFSHAPE_COMPLETION_RUNNER` | unset | Command for the out-of-process runner (shell-split; the stage appends `--request <path>`) |

**Outcomes** (`completion.json`, always written last):

| Situation | Status | Warning to the supplier |
|---|---|---|
| No runner set up (every session on the M2 Max today) | `unavailable`, inputs prepared | none (D-058) |
| Runner finished, every sample valid | `complete` | none |
| Runner stopped early or some samples rejected | `partial` | one fixed `completion_partial` string |
| Runner failed, timed out with nothing, or returned nothing usable | `failed` | one fixed `completion_failed` string |

The runner's own output goes only to `runner_log_tail.txt` (the last 64 KiB), never to a warning or
`session.json`. The runner inherits no `GEMINI_API_KEY` or endpoint token. Runs are one at a time;
a second concurrent session is skipped with a warning.

**The runner contract.** The stage and its runner share only the folder:
- `request.json` names the seeds and the budget;
- the runner writes one mesh per sample, `runner/sample_<k>_mesh_zup.ply`;
- it rewrites `runner/result.json` atomically after each sample;
- it must not start a sample that would end past the budget.

Pins, seeds and every file layout are checked strictly, and a mesh in the wrong units (LaS-Comp
works in a unit cube) is rejected. The real LaS-Comp runner is `scripts/lascomp_runner.py` (A-12),
in its own Python 3.10 environment built by `scripts/setup_completion_env.sh` on a CUDA host.
`tests/completion_stub_runner.py` is the CI stand-in.

**Running it elsewhere** (A-12's Colab check; its story notes have the full round trip):
```
python -m recon.completion prepare <session>/artifacts   # on the Mac: inputs + request, no runner
# on the CUDA host, once:  bash scripts/setup_completion_env.sh
# then, per folder:        ~/lascomp-venv/bin/python -I scripts/lascomp_runner.py \
#                            --lascomp-root ~/LaS-Comp --request <folder>/request.json
python -m recon.completion ingest <session>/artifacts    # back on the Mac: samples + completion.json
```

**Parameters.** Every number is a declared default in `CompletionParameters`, with its reason in the
docstring.
- `max_samples` (8), `budget_s` (2850) and `overrun_allowance_s` (90) were measured by A-12 on a
  Colab T4, s-04 and s-02 at LaS-Comp's default steps. They hold for a T4 only; another GPU needs
  its own measurement.
- The isolation defaults come from A-10's s-04 inspection and the golden set's fusion cuts. Re-check
  them once R-26 and R-27 change segmentation and cleanup.
- Once a runner is configured, the served model waits for the budget, which is longer than capture
  polls (10 min). Read D-058 before configuring one for suppliers.

## A-05 · disagreement map

Right after the completion stage, `run_reconstruction_pipeline` builds the disagreement map
(`recon/disagreement.py`), timed as `stage_timings_s["disagreement"]`. It reads only
`completion/` and the fusion record, and writes only `completion/disagreement/`. It is capture
guidance and nothing else (D-005, D-006, D-066): no verdict reads it, and nothing in `inspect/` may
import it (a test checks).

**What it measures.** A-12's seed-to-seed spread, per point:
- For each point of each accepted `sample_<k>.ply`, the distance to every other sample's mesh
  (`runner/sample_<j>_mesh_zup.ply`, point-to-triangle); its spread is the median over the others.
- A point within 2 mm of the partial is seen surface (A-12's split). The session's noise level is
  the median spread there.
- An unseen point counts by its spread *above* that noise level, times the area it stands for
  (mm·mm²). Points below fusion's board cut are never counted: no camera above the board sees the
  board-contact face, and no photo puts the cut band into the partial.
- Counted points are pooled into 2 mm voxels, so the scorer casts about as many rays as it does for
  the served mesh.

**How the scorer uses it.** The served mesh alone blocks a view, so guessed surface never hides
anything. A target just behind served *Unobserved* surface (within 2 mm) still counts, as the same
surface. When every sample's mesh is consistently wound, a target facing away from the camera
doesn't count. `recon.agent_tools.score_next_view` picks the map up beside the served GLB and adds
`best_by_disagreement`; `best` stays C-08's.

**Outcomes** (`disagreement.json`, never a warning):

| Situation | Status |
|---|---|
| Completion `unavailable` or `failed`, or fewer than 2 accepted samples (every host without a runner today) | `unavailable` |
| A map was built (it can hold no targets, if the samples agree) | `complete`, plus `targets.npz` |
| Unreadable inputs, or no seen points to set the noise level | `failed`, with the reason |

**A folder ingested later** (A-12's route) can be mapped in place, because an `unavailable` record is
the one thing the stage will replace:
```
python -m recon.completion ingest <session>/artifacts
python -m recon.disagreement <session>/artifacts/completion --fusion-dir <session>/artifacts/fusion
python -m recon.next_view <session>/artifacts/uncertainty --disagreement-dir <session>/artifacts/completion/disagreement
```
Without `--fusion-dir` (a completion folder copied on its own) the board cut falls back to a level
plane through the partial's lowest point, and the record says which was used.

**Not done.** The phone's arrow still follows C-07's fixed orbit. Nothing the scorer ranks reaches
the phone yet, with or without the map, because that needs a contract field (D-031).
