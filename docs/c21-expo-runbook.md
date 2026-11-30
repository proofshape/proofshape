# C-21 AWS expo: proposed bounded deployment checklist

**Review required; not permission to start EC2 or enable Pages.** This is the
implementation handoff for #469, #338 and #470 under D-072 and #467. The M2
defense, I4 and backup recording stay unchanged. No additional paid resource
is authorized.

**Nov 29 revision in progress:** owner has withdrawn zero-paid Gemini as the
intended expo mode. The zero-paid settings and acceptance below are historical
proposal/test evidence only, not an authorized deployment recipe. A bounded
Gemini-enabled implementation, new numeric budgets and both approvals are
required before Stage A. The ledger now reserves agent and VLM calls/tokens
separately; provider integration and ceiling verification are not yet complete.

## Proposed scope and limits (both teammates and owner must agree)

Use a single existing T4 EC2 instance and the immutable main-built GHCR digest,
one worker, one active session, staff-created non-sensitive orders only.
Use a fresh, explicitly provisioned ledger for each separately approved window;
never recreate it on restart or replenish it during an active window.

Proposed **maximum** for a two-hour supervised Stage B window, within the
four-hour automatic-stop cap:

| Control | Proposed value |
|---|---|
| Window | 120 min, absolute UTC start and end |
| Capture expiry | 15 min, never beyond window end |
| Session creation attempts / admitted sessions | 12 / 4 (including abandoned) |
| Accepted frame budget | 30 per session |
| Per-frame payload (frame plus gyro) | 3 MiB |
| Upload bytes per session / window | 60 MiB / 240 MiB |
| Authenticated requests | 2,000 total; 10 per UTC second |
| Max concurrent application requests | 4 |
| Max body read | 15 s; frame limit + 16 KiB multipart overhead; session JSON 4 KiB |
| Model file size | 20 MiB; no range requests; request budget also caps downloads |
| Paid Gemini | 0 requests; manual Finish and deterministic capture guidance only; unchecked VLM blocks Pass (D-084) |
| Disk | proposed hard 20 GiB dedicated data filesystem, separate bounded 1 GiB temporary storage; verify capacity and real enforcement |
| TLS proxy | 10 requests/s global, burst 10, 8 concurrent connections, 3 MiB + 16 KiB body cap |

These values are proposals, not measured capacity or a cost guarantee. Stage A
must prove ordinary 20–30 frame capture fits; record actual cost/credit balance,
image digest, request and disk usage. If not, obtain agreement before changing
limits, or use the M2 fallback. Do not silently reset or extend a window.

## Zero-paid-provider inspection limitation (team agreement required)

Both the paid capture agent and VLM supervision are disabled for the proposed
expo window. Under D-084 the VLM supervisor still writes unchecked sampled-frame
evidence (missing_api_key); a geometrically eligible Pass therefore becomes
Rescan, with named vlm_unchecked_frame_<index>_missing_api_key reason codes.
A geometric Fail still stands and intake Unverifiable remains unchanged. The
existing VLM veto, observed-only rule, and M2 provider-enabled workflow are
unchanged. Do not advertise this expo path as demonstrating a clean-part Pass.
For a Pass demonstration, use the separately verified provider-enabled M2
path or recording. Team must explicitly accept this limitation for Stage B
and expo; otherwise do not authorize the zero-paid mode.

## Proposed Android and remote acceptance amendment

Under D-072 Stage B, after successful Stage A, request one supervised iPhone
session and one Android Chrome session on the same hosted release from different
networks, with up to two further staff verification sessions **within the same
aggregate limits**, sequential only. The operator remains present. No anonymous
visitors or general expo use in Stage B. Record device/browser/OS, deployment ID,
order/session identifiers, steps, actual duration, PASS/FAIL, guidance/permissions,
rotation, GLB download and inspection/report navigation. Record the agreed manual
fallback explicitly. C-23's device result may be used once its claim is merged.
**Acceptance:** demonstrate capture, reconstruction and GLB, and for a clean
CAD case verify the report is Rescan with unchecked-frame reason codes (D-084),
not Pass. Record the outcome and make the limitation visible to testers.
Retry a manual Finish after a deliberately lost first response: the phone must
resume reconstruction polling on session_already_finished without a second job.
If a behavior fix is needed, land it before Dec 2, re-run the relevant checks
and reauthorize; no behavior changes Dec 3–4. Stage C remains mandatory even
on failure. The D-072 amendment must be agreed before applying these steps.

For #456 propose suppressing the unreliable CAD free-scale warning **only in
expo mode**, not changing registration, verdict, threshold or M2 behavior.
Do not describe absent warnings as evidence of accuracy or substitution.
Team agreement is required before relying on this interim policy.

## A — private verification (Pages flags OFF)

1. Confirm #469 final-head approvals, D-031 contract review, green CI, merged
   release digest, #456 policy and the numeric budget agreed. Confirm owner
   approval, credits, actual costs, current EC2 address and TLS. Arm a scoped
   automatic stop (no later than four hours after start, earlier for this
   window); demonstrate actual stop and record AWS event/state evidence in
   a separate private bounded test. Re-arm on restart; do not auto-restart.
2. While the service is private, create only approved demo orders. Stop the
   provisioning service before starting expo mode; no concurrent normal-mode
   service or unguarded route. Never share buyer/provider credentials. Use
   fresh window-scoped paths; do not expose previous sessions or files.
3. Create a JSON limits file with **every** field from ExpoLimits. For the
   proposed values: starts_at/ends_at are approved UTC epoch seconds,
   capture_ttl_s=900, attempts=12, sessions=4, frames_per_session=30,
   bytes_per_frame=3145728, bytes_per_session=62914560,
   bytes_per_window=251658240, requests_per_window=2000,
   requests_per_second=10, model_bytes=20971520.
   Provision with the same image's Python, using
   ExpoLedger.initialize(Path(ledger_path), ExpoLimits(**json.loads(...))).
   Use an existing persistent protected directory; file must not already
   exist. The service never calls initialize. Set the three environment
   variables PROOFSHAPE_EXPO_LIMITS_FILE, PROOFSHAPE_EXPO_LEDGER and
   PROOFSHAPE_EXPO_TOKEN_FILE. Mount the config and token directory read-only
   in the container (rotate or remove token atomically on the host);
   generate a random 32–128 character URL-safe token outside git and secrets
   logs. Token is a publicly readable transport capability once in Pages,
   not personal authentication. The ledger directory is writable and
   persistent. Its end time enforces expiry; removal revokes subsequent
   requests, not work already in flight.
4. **Storage and resource isolation are mandatory host controls, not yet
   proven by CI.** Use a dedicated hard-sized filesystem for sessions,
   artifacts, orders and the ledger, verify mount capacity and writability
   by UID 1000, and bound proxy spool and container temporary files. No
   unbounded writes to the root disk. Prefetch weights privately before the
   window, keep model cache separate/read-only and disable startup prefetch.
   Use a read-only container root with bounded writable temporary mounts;
   confirm reconstruction succeeds with this configuration. Verify the hard
   disk limit with an isolated disposable test, not by filling the live
   service disk. Keep sufficient headroom and stop on pressure. Do not
   create an extra paid volume without owner approval.
5. Bind container port 8000 only to host loopback, firewall/security group
   deny public 8000. Terminate TLS in the host reverse proxy, with hard
   body, connection and global rate limits before forwarding. Expose only
   the supplier route allowlist (see ExpoGateway), no buyer/admin paths,
   no docs, no public health/internal routes. The app independently checks
   token and expiry before route dispatch and parsing. Proxy must not log
   Authorization. Verify real HTTPS model URL and Pages-origin preflight.
6. Test missing/bad/revoked/expired token, private routes, old sessions,
   concurrent creation/Finish, malformed/oversized/slow bodies, frame and
   aggregate quotas, request rate and total, model size and range rejection,
   paid provider disabled, D-084 clean-CAD Rescan with unchecked-frame reasons,
   lost Finish response recovery, restart persistence and normal reconstruction.
   For destructive/exhaustion tests use a separate private test ledger and
   separately approved window; never reset the production window.
   If interrupted with an occupied reservation, fail closed: do not edit
   SQLite or release based only on time. Stop the service and verify all
   GPU/background work has drained, revoke the old window, record failure,
   and use a newly authorized window only after the previous one ends.
   Never bypass the guard by running normal mode publicly.
7. Record exact tested settings, IDs, timings, responses and evidence.
   If any requirement fails, do not publish; use M2/recording.

## B — authorized hosted acceptance only

After A and both teammates' agreement, enable the existing four Pages flags,
actual HTTPS base URL and window transport token. Deploy and test from the
authorized phones in the agreed sequence. Record evidence as above. No
public buyer operations. Do not treat a curl test as a browser acceptance
test.

## C — rollback after each window

Close the TLS ingress and revoke the token first; wait for in-flight work
to drain within the approved stop deadline, or stop the instance. Disable
all four Pages flags, remove stale URL/token settings, rebuild fail-closed,
verify cached credentials are rejected and Pages cannot initiate paid work.
Verify EC2 stopped with timestamp and event evidence, check billing. Record
deployment and rollback IDs, and obtain second-member verification before
separately authorizing expo access. No new paid instance or permanent public
endpoint is implied.
