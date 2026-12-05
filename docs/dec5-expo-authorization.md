# Dec 5 expo — conditional authorization request (two windows)

Status: **PROPOSED, not yet authorized.** Supersedes the earlier afternoon and one-window proposals. This is an operational record, not a new story or code change. The [C-21 runbook](c21-expo-runbook.md), D-072 and the merged [C-21 closeout](../stories/C/C-21.md) remain controlling.

## Proposed schedule (Saturday, Dec 5, 2026)

The expo runs 10 AM–3 PM PST (P-40). The owner requests AWS testing from 9:45 AM to 2 PM PST. Request explicit approval for two separate, non-overlapping, supervised windows; use M2/recording before hosted readiness, during transition and from 2–3 PM.

| Window | PST | UTC | Purpose |
| --- | --- | --- | --- |
| 1 | 9:45–11:45 AM | 17:45–19:45 Dec 5 | Private startup, warm-up and early live demos |
| Transition | 11:45 AM–12:00 PM | 19:45–20:00 Dec 5 | Complete and verify rollback; use M2/recording |
| 2 | 12:00–2:00 PM maximum | 20:00–22:00 Dec 5 | Private restart and hosted demos; **hard stop by 2 PM PST / 22:00 UTC** |
| Fallback only | 2:00–3:00 PM | 22:00–23:00 Dec 5 | M2/recording for the last expo hour |

Both windows have fixed absolute deadlines, not two hours measured from a delayed start. No AWS operation after 2 PM. Begin Stage C sufficiently early for the planned stop, and arm independent automatic stop before each boot, no later than the agreed hard window deadline. If the helper cannot enforce an agreed deadline, or the first rollback is not verified before window 2, do not start; use the fallback. No overlapping windows, automatic restart or unapproved time changes. The proposed 15-minute transition is not a guarantee of restart speed; use the fallback until the new deployment passes all checks.

## Scope and cost

- Same existing T4 EC2 only, one worker, one active session, at most 12 creation attempts and four admitted sessions (including abandoned), 30 frames/session **per independently authorized window**. Across both, at most 24 attempts and eight admitted sessions; all existing request, storage, time and Gemini limits unchanged per window. No anonymous attendee access, staff-created non-sensitive CAD orders only, approved tester networks only, no new resources.
- Owner is willing to use the remaining AWS credits for this expo. Verify current credits, estimated combined EC2/storage and provider usage before each start. This is not unlimited paid-spend authorization or a guarantee of credit coverage; stop if funds or provider allowance are insufficient unless a separate explicit spending decision is recorded. No increase to Gemini limits and no disabling Gemini.
- Operator @mbj1994 runs the existing CloudShell helper and stays present. Current tester public IPv4s shared privately on the day, not committed or posted publicly.
- Owner and Tabeen report M2 Max, room network/hotspot, playable offline recording and poster ready (Tabeen's prior review on #486); confirm usable current release and CAD/order on the day. Tabeen agreed to perform GitHub-side Stage C verification. No claim that R-36 or X-05 is Done.

## What the team is asked to approve

1. Two separate supervised windows as scheduled above, each under unchanged C-21/D-072 caps and scope; both teammates explicitly authorize both windows. Owner reconfirms before each start.
2. Conditional publication for each window only after private startup passes: previous schedule reconciled, independent auto-stop armed before EC2 start, current release digest, credits, allowlist, trusted TLS, CORS/preflight, fresh protected ledger/token, and stale token HTTP 401 before any new bundle (Dec 3 token for window 1; window 1 token for window 2). Confirm live Gemini agent and VLM, protected routes and all other mandatory D-072 startup gates.
3. Perform full Stage C between windows and after the final demo: close ingress, revoke token, drain/stop, disable all four Pages flags, remove URL/token settings, rebuild fail-closed, verify EC2 stopped, reconcile schedule and billing, record evidence and obtain second-member verification. No second window until prior window has ended and rollback is verified. No resetting a running window's ledger.
4. If a gate fails, keep Pages fail-closed and use M2/recording. No cap increases, unguarded normal-mode service, overlapping windows, budget-reset retries or unattended operation. If window 1 ends early due to failure, do not treat window 2 as a way to bypass unresolved failures.
5. End AWS live demos and shut down by 2 PM PST, with independent automatic-stop protection no later than 22:00 UTC. Use M2/recording for the final expo hour; no additional window.

Review approval is conditional authorization, not proof that live tests passed. Merging this documentation does not activate AWS.

## Copy-ready approval reply

> I authorize both supervised Dec 5 AWS windows (9:45–11:45 AM PST and noon–2 PM PST, hard final stop by 2 PM), with a verified Stage C transition, unchanged per-window C-21/D-072 caps, fresh private startup checks including stale-token 401, and automatic stop before each boot. If a gate fails, use M2/recording. I will provide current tester network information privately before startup.

Tabeen: please reconfirm availability for the revised timings and Stage C checks; your earlier confirmation of M2, network, recording and poster readiness is noted. Dalwalyk: confirm availability for supervised testing. Do not post credentials, tokens or personal network addresses in this public repository.
