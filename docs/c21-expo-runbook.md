# C-21 AWS expo: agreed bounded deployment checklist

**Retired 2026-12-20 — historical reference only.** @mbj1994's capstone AWS deployment
was permanently decommissioned after D-087's wrap-up: the GPU instance was terminated,
its 80 GiB EBS volume was deleted, and its dedicated security group, SSH key pair and
scheduler IAM role/policy were removed. A follow-up AWS inventory in `us-west-2` confirmed
no remaining volume, Elastic IP, owned snapshot or scheduled shutdown for the deployment.
This is not a billing statement or authorization to create a new GPU host. The original
runbook below is preserved for evidence and potential future development; do not follow
its startup instructions for the retired deployment. GitHub Pages and shared repository
configuration are unchanged by this retirement; future hosting needs team agreement.

**Deployment verification required; not permission to start EC2 or enable Pages.** This is the
implementation handoff for #469, #338 and #470 under D-072 and #467. The M2
defense, I4 and backup recording stay unchanged. No additional paid resource
is authorized.

**Nov 29 revision:** Gemini-enabled guidance and VLM supervision are required
for the intended expo mode. The prior zero-paid proposal is withdrawn.
Public startup rejects a missing provider key or missing/insufficient budgets.
#469 is merged; both teammates explicitly agreed to the limits, #456 policy
and Stage B scope. See the dated D-072 outcome. Private Stage A evidence
and owner authorization for each actual window remain mandatory.

## Agreed scope and hard maximums

Use a single existing T4 EC2 instance and the immutable main-built GHCR digest,
one worker, one active session, staff-created non-sensitive orders only.
Use a fresh, explicitly provisioned ledger for each separately approved window;
never recreate it on restart or replenish it during an active window.

Agreed **maximum** for a two-hour supervised Stage B window, within the
four-hour automatic-stop cap:

| Control | Agreed maximum |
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
| Gemini agent | 120 calls/session, 480/window; 2,000,000 reserved/settled tokens/session, 3,000,000/window |
| Gemini VLM | 8 calls/session, 32/window; 3,000,000 reserved/settled tokens/session, 4,000,000/window |
| Gemini request reservation | 1,114,112 tokens before each call; settle once on credible provider usage; no call refund; no SDK retries |
| Disk | proposed hard 20 GiB dedicated data filesystem, separate bounded 1 GiB temporary storage; verify capacity and real enforcement |
| TLS proxy | 10 requests/s global, burst 10, 8 concurrent connections, 3 MiB + 16 KiB body cap |

These agreed caps are not measured capacity or a cost guarantee. Stage A
must prove ordinary 20–30 frame capture fits; record actual cost/credit balance,
image digest, request and disk usage. If not, obtain agreement before changing
limits, or use the M2 fallback. Do not silently reset or extend a window.

## Gemini-enabled guidance and inspection

Keep both the existing Gemini agent and sampled-frame VLM live, with the same
automatic coverage gate and one shared ledger-protected Finish transition.
The Gemini key remains server-side. Buyer spec provisioning stays private and
must not run a parallel unmetered service during a public window. The normal
M2 path is unchanged. The report narrative remains the existing deterministic
template.

Each provider attempt reserves the model's published input + output ceilings
(1,048,576 + 65,536 = 1,114,112 tokens, including thinking) for
gemini-3.5-flash-lite. See
https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite .
Only a successful response with credible usage metadata settles the unused
portion, exactly once; missing metadata, transport failure or timeout retains
the full reservation. Counts are never refunded. Separate agent and VLM
allowances prevent guidance from exhausting the VLM allocation. An exhausted
lane refuses additional provider attempts; deterministic agent fallback remains
available and unchecked VLM evidence continues to block Pass under D-084.
This is an emergency fallback, not the planned expo experience. A VLM refusal
before dispatch records expo_budget_refused, distinct from a provider error.
Rate or connection throttling returns expo_busy (retryable in the existing
bounded final-turn poll); exhausted total budgets return expo_limit, and
expired/revoked access stays terminal.

Tabeen noted that one unsettled agent request can strand the remaining
session allowance, and two can strand the window; the VLM lane can similarly
lose concurrency or availability. Do not increase the proposed maximums
without agreement. Stage A must run a full 30-frame session at normal pace,
record actual call rate and provider usage, including free-tier 429s, and
demonstrate normal guidance and checked VLM evidence. If the allowance cannot
absorb errors, seek explicit approval of revised limits or a demonstrably
smaller per-call ceiling before public use; do not silently disable Gemini.

The proposed totals are not measured usage. At the published standard paid
rate of USD 2.50 per million output tokens (using the higher rate for every
reserved/settled token as a conservative envelope), the 7 million combined
window ceiling corresponds to USD 17.50 before taxes and any other activity;
actual billing, free-tier limits, privacy terms and available credit must be
verified against the owner's Gemini account before activation. See
https://ai.google.dev/gemini-api/docs/pricing/ .
No tools, grounding, caching or additional provider routes are authorized.
Verify the exact live model, request metadata and token ceilings in private
Stage A, including whether normal capture fits comfortably in the proposed
budgets. Failed checks do not authorize a manual-only expo substitute.
A geometrically eligible clean CAD case may Pass only after the required
sampled VLM checks have passed; a geometric Fail and intake Unverifiable
remain unchanged. Never weaken D-084 to make a demonstration Pass.

## Agreed Android and remote acceptance amendment

Under D-072 Stage B, after successful Stage A, request one supervised iPhone
session and one Android Chrome session on the same hosted release from different
networks, with up to two further staff verification sessions **within the same
aggregate limits**, sequential only. The operator remains present. No anonymous
visitors or general expo use in Stage B. Record device/browser/OS, deployment ID,
order/session identifiers, steps, actual duration, PASS/FAIL, guidance/permissions,
rotation, GLB download and inspection/report navigation. C-23's claim is merged.
**Acceptance:** demonstrate live Gemini guidance, checked sampled VLM evidence,
automatic Finish when coverage is complete, reconstruction and GLB. Record
the clean-CAD verdict and reasons honestly; show budget exhaustion/provider
failure separately in private Stage A and verify D-084 still blocks a Pass on
unchecked evidence. Retry a manual Finish after a deliberately lost first
response: the phone must resume reconstruction polling on
session_already_finished without a second job.
If a behavior fix is needed, land it before Dec 2, re-run the relevant checks
and reauthorize; no behavior changes Dec 3–4. Stage C remains mandatory even
on failure. The D-072 amendment applies once the policy follow-up is merged.

For #456 omit the unreliable CAD free-scale warning **only in expo mode**,
not changing registration, verdict, threshold or M2 behavior. The report
shows the diagnostic as not checked. Do not describe absent warnings as
evidence of accuracy or substitution. Both teammates explicitly agreed on
#469; the dated D-072 outcome records this narrow exception. Verify omission
and ordinary-mode retention in tests and the live report. #456 remains open
for the reliability fix.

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
   agreed values: starts_at/ends_at are approved UTC epoch seconds,
   capture_ttl_s=900, attempts=12, sessions=4, frames_per_session=30,
   bytes_per_frame=3145728, bytes_per_session=62914560,
   bytes_per_window=251658240, requests_per_window=2000,
   requests_per_second=10, model_bytes=20971520,
   gemini_agent_calls_per_session=120, gemini_agent_calls_per_window=480,
   gemini_agent_tokens_per_session=2000000, gemini_agent_tokens_per_window=3000000,
   gemini_vlm_calls_per_session=8, gemini_vlm_calls_per_window=32,
   gemini_vlm_tokens_per_session=3000000, gemini_vlm_tokens_per_window=4000000.
   Set GEMINI_API_KEY privately on the service; never expose it to Pages or
   put it in git, screenshots or logs. Public expo rejects missing key or
   insufficient provider budgets.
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
   real Gemini agent guidance, checked VLM results, usage settlement and
   separate lane exhaustion, provider timeout retaining reservations,
   D-084 Rescan for unchecked evidence, automatic and manual Finish races,
   lost Finish response recovery, restart persistence and normal reconstruction.
   Do not release the active slot while an agent or VLM call is still running.
   For destructive/exhaustion tests use a separate private test ledger and
   separately approved window; never reset the production window.
   If interrupted with an occupied reservation, fail closed: do not edit
   SQLite or release based only on time. Stop the service and verify all
   GPU/background work has drained, revoke the old window, record failure,
   and use a newly authorized window only after the previous one ends.
   An occupied reservation after restart can therefore end the current demo
   window early. Revoke ingress, run Stage C, record the stranded budget and
   switch to the M2/recording; never clear the ledger or create a fresh full
   allowance. A replacement using only remaining budget would require a
   separately agreed, tested recovery protocol and is not implemented.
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
