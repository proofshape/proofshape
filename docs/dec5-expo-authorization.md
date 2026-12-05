# Dec 5 expo — conditional authorization request

Status: **PROPOSED, not yet authorized.** This is a one-window operational record, not a new story or a code change. The [C-21 runbook](c21-expo-runbook.md), D-072 and the merged [C-21 closeout](../stories/C/C-21.md) remain controlling. Review approval alone does not certify live checks.

## Proposed window

- Saturday Dec 5, 2026, **10:00 AM–12:00 PM PST (18:00–20:00 UTC)**, including private startup; proposed for team confirmation, not a booked time. Stop earlier if the demo finishes. If a different time is agreed, record the exact start/end in review comments before starting. No overnight activation or extension without separate agreement.
- Existing T4 EC2 only, one worker, one active session, at most 12 creation attempts and four admitted sessions (including abandoned), 30 frames/session. All existing request, storage, time and Gemini limits unchanged. Staff-created non-sensitive CAD orders, supervised authorized testers only; no anonymous attendee access or new paid resources.
- Operator @mbj1994 runs the existing CloudShell helper, verifies actual credits and provider allowance, and stays present. Tester current public IPv4s to be shared privately on the day, not committed or posted publicly.
- Owner reports M2 Max and backup recording available. Tabeen to confirm the usable current release, room network/hotspot, CAD/order and offline playback. No claim that R-36 or X-05 is Done.

## What the team is asked to approve

1. One supervised window as above, with unchanged C-21/D-072 caps and scope.
2. Conditional publication only after private startup passes: prior schedule reconciled, automatic stop armed before EC2 start, current image digest, credits, current network allowlist, trusted TLS, CORS/preflight, fresh protected ledger/token, and Dec 3 token rejected with HTTP 401 before any new bundle. Confirm live Gemini agent and VLM, protected routes and other mandatory D-072 startup gates.
3. If a gate fails, keep Pages fail-closed and switch to M2/recording. No cap increases, unguarded normal-mode service, or retry with reset budget.
4. At the deadline or earlier on completion, perform Stage C: close ingress, revoke token, drain/stop, disable four Pages flags, remove URL/token settings, rebuild fail-closed, verify EC2 stopped and billing/rollback evidence, obtain second-member verification.

Both teammates should explicitly confirm the scope and exact time in their PR review; owner must also confirm before using the helper's approval flag. A review is conditional authorization, not evidence that startup tests passed. Merging this documentation does not activate AWS.

## Approval reply

> I authorize one supervised Dec 5 AWS window, 10 AM–12 PM PST (18:00–20:00 UTC), under the unchanged C-21/D-072 limits and mandatory private startup and Stage C checks. If any gate fails, use the M2/recording instead. I will provide current tester IP/network details privately before startup. [Or propose an exact alternative two-hour window.]

Tabeen: please additionally confirm M2/room network or hotspot readiness, offline recording playable/location available to the team privately, and poster readiness. Dalwalyk: please confirm supervised testing availability. Do not post credentials, tokens or personal network addresses in this public repository.
