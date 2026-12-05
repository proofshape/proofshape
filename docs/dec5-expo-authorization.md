# Dec 5 expo — conditional authorization request (two windows)

Status: **PROPOSED, not yet authorized.** Supersedes the earlier one-window proposal. This is an operational record, not a new story or code change. The [C-21 runbook](c21-expo-runbook.md), D-072 and the merged [C-21 closeout](../stories/C/C-21.md) remain controlling.

## Proposed schedule (Saturday, Dec 5, 2026)

The owner reports the presentation program is 1–3 PM PST and requests a noon start for preparation. Request explicit approval for two separate, non-overlapping, supervised windows:

| Window | PST | UTC | Purpose |
| --- | --- | --- | --- |
| 1 | 12:00–2:00 PM | 20:00–22:00 Dec 5 | Private startup, warm-up and early live demos |
| Transition | 2:00–2:15 PM | 22:00–22:15 Dec 5 | Complete and verify rollback; use M2/recording |
| 2 | 2:15–4:15 PM maximum | 22:15 Dec 5–00:15 Dec 6 | Private restart and remaining live demos; **planned stop by 3 PM PST / 23:00 UTC Dec 5** |

The second two-hour envelope accommodates the existing helper; it is not permission to continue demonstrating after 3 PM. Begin Stage C sufficiently early for the planned stop, and arm independent automatic stop before each boot, no later than the agreed hard window deadline. If the helper cannot enforce an agreed deadline, or the first rollback is not verified before window 2, do not start; use the fallback. No overlapping windows, automatic restart or unapproved time changes. The proposed 15-minute transition is not a guarantee of restart speed; use the fallback until the new deployment passes all checks.

## Scope and cost

- Same existing T4 EC2 only, one worker, one active session, at most 12 creation attempts and four admitted sessions (including abandoned), 30 frames/session **per independently authorized window**. Across both, at most 24 attempts and eight admitted sessions; all existing request, storage, time and Gemini limits unchanged per window. No anonymous attendee access, staff-created non-sensitive CAD orders only, approved tester networks only, no new resources.
- Owner is willing to use the remaining AWS credits for this expo. Verify current credits, estimated combined EC2/storage and provider usage before each start. This is not unlimited paid-spend authorization or a guarantee of credit coverage; stop if funds or provider allowance are insufficient unless a separate explicit spending decision is recorded. No increase to Gemini limits and no disabling Gemini.
- Operator @mbj1994 runs the existing CloudShell helper and stays present. Current tester public IPv4s shared privately on the day, not committed or posted publicly.
- Owner reports M2 Max and backup recording available. Tabeen to confirm the usable current release, room network/hotspot, CAD/order and offline playback. No claim that R-36 or X-05 is Done.

## What the team is asked to approve

1. Two separate supervised windows as scheduled above, each under unchanged C-21/D-072 caps and scope; both teammates explicitly authorize both windows. Owner reconfirms before each start.
2. Conditional publication for each window only after private startup passes: previous schedule reconciled, independent auto-stop armed before EC2 start, current release digest, credits, allowlist, trusted TLS, CORS/preflight, fresh protected ledger/token, and stale token HTTP 401 before any new bundle (Dec 3 token for window 1; window 1 token for window 2). Confirm live Gemini agent and VLM, protected routes and all other mandatory D-072 startup gates.
3. Perform full Stage C between windows and after the final demo: close ingress, revoke token, drain/stop, disable all four Pages flags, remove URL/token settings, rebuild fail-closed, verify EC2 stopped, reconcile schedule and billing, record evidence and obtain second-member verification. No second window until prior window has ended and rollback is verified. No resetting a running window's ledger.
4. If a gate fails, keep Pages fail-closed and use M2/recording. No cap increases, unguarded normal-mode service, overlapping windows, budget-reset retries or unattended operation. If window 1 ends early due to failure, do not treat window 2 as a way to bypass unresolved failures.
5. End live demos by 3 PM PST, with manual shutdown by then and independent automatic-stop protection as a backstop; no additional window.

Review approval is conditional authorization, not proof that live tests passed. Merging this documentation does not activate AWS.

## Copy-ready approval reply

> I authorize both supervised Dec 5 AWS windows (noon–2 PM PST and 2:15–4:15 PM PST maximum, planned final stop by 3 PM), with a verified Stage C transition, unchanged per-window C-21/D-072 caps, fresh private startup checks including stale-token 401, and automatic stop before each boot. If a gate fails, use M2/recording. I will provide current tester network information privately before startup.

Tabeen: additionally confirm M2/room network or hotspot readiness, playable offline backup available to the team privately, and poster readiness. Dalwalyk: confirm availability for supervised testing. Do not post credentials, tokens or personal network addresses in this public repository.
