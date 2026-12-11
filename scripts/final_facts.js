// ProofShape final deliverables (P-38 report, P-39 deck and demo script): the shared facts.
//
// Every number that appears in more than one deliverable lives here, so the deck, the report and
// the demo runbook cannot drift apart (P-39: "every figure on a slide matches the final report").
// Each entry names the record it comes from. The evidence boundary is `main` at the M7 code
// freeze, 20097b9 (2026-12-04 16:58 PST, the last merge before the end of Dec 4, Pacific; P-38).
// Nothing that landed after it is used here.

const BOUNDARY = {
  commit: "20097b9",
  date: "December 4, 2026",
  label: "main at the M7 code freeze (20097b9, Dec 4, 2026)",
};

const TEAM = [
  { name: "Mamadou Jallow", short: "Mamadou", handle: "@mbj1994" },
  { name: "Yashi Dalwala", short: "Yashi", handle: "@dalwalyk" },
  { name: "Tabeen Raoof", short: "Tabeen", handle: "@TabeenRaoof" },
];

const COURSE = {
  university: "San Francisco Bay University",
  city: "Fremont, CA",
  code: "CS595",
  course: "CS595 Capstone",
  term: "Fall 2026",
  advisor: "Prof. Ahmed Banafa",
  presentationDate: "December 11, 2026",
  repo: "github.com/proofshape/proofshape",
  // The course's report template puts the class's day and time and the submission date on the
  // cover. Neither is recorded in this repository, so both stay empty until the team supplies
  // them; the cover then shows the course code alone and "December 2026".
  classMeeting: "",
  submissionDate: "",
};

// Board reference (manual §3, fixtures/charuco_board.pdf).
const BOARD = { cols: 8, rows: 6, squareMm: 20, markerMm: 15, widthMm: 160, heightMm: 120 };

// Accuracy against calipers, board reference tier (G-04 heights, R-37 edge lengths; D-073, D-078).
const ACCURACY = {
  height: { n: 5, p95Mm: 0.86, meanMm: "+0.03", story: "G-04" },
  edge: { n: 11, p95Mm: 5.278, p95Shown: "5.28", meanMm: "−0.108", story: "R-37" },
  k: 0.7, // G-07: measured 0.688, rounded to 0.70 for I-07 and I-09
  kMeasured: 0.688,
  // intake_check.py: 0.70 × 5.278 is applied to critical holes and edges, and (I-10) to critical
  // face/overall features, which I-09 refuses because their axis is unknown. 0.70 × 0.86 = 0.602
  // is computed but no feature kind is checked against it, so it is never quoted as a threshold.
  inPlaneThresholdMm: "3.6946",
  caliperedParts: 10, // G-13, P-41, P-42: the ten calipered parts
  marginMm: 2, // G-13: CAD-outline margin, 0 → 2 mm
};

// Latency. R-36: three iPhone sessions (42, 31 and 51 s; 23, 15 and 15 photos), M2 Max 32 GB on
// home Wi-Fi, a pre-check and not the room rehearsal. A-15: sess_49b1e8a66def. C-21/C-23: Dec 3.
const LATENCY = {
  m2Range: "31–51 s",
  m2What: "Finish → measured model, three iPhone sessions, M2 Max laptop as the server (R-36 home pre-check)",
  a15Total: "36 s",
  a15Stages: "32.2 s",
  a15Recon: "30.5 s",
  androidRecon: "67.63 s",
};

// Dec 3 hosted sessions on the AWS deployment (stories/C/C-21.md 2026-12-03 entry, C-23, #338
// comment 7375357583). Phone models and OS versions are as reported by each tester.
const DEVICES = [
  { device: "iPhone 18 Pro Max (Yashi)", os: "iOS · Safari", frames: 13, observed: "88.9%", edge: "0.29 mm", recon: "66.73 s", verdict: "Pass" },
  { device: "iPhone 16 (Tabeen)", os: "iOS 27.2.1 · Safari", frames: 13, observed: "94.1%", edge: "11.60 mm", recon: "21.75 s", verdict: "Fail" },
  { device: "Galaxy A15 5G (Mamadou)", os: "Android 17 · Chrome", frames: 13, observed: "83.9%", edge: "9.34 mm", recon: "67.63 s", verdict: "Fail" },
];

const A15 = { frames: 13, observed: "87.2%" };

// Planted defect (G-05, G-09; issue #407's served dry run; PR #421's analysis on the re-shot
// part, under I-14's flare exclusion with only the ambiguity flag set aside; G-13's sweep; D-069;
// X-03 Blocked).
const DEFECT = {
  shiftMm: 4,
  served: "The served dry run (#407) returned Rescan for both parts at every specification that passed intake.",
  analysis: "On the re-shot part (#421), both parts got the same verdicts: Rescan at a critical 3.7 mm, Fail at a non-critical 0.5 mm; both first Pass at 5.5 mm (G-13).",
  ladder: "D-069 cut the ladder to this one rung; the 8 mm top-face bump added on 11-21 (G-12) was not printed by the freeze.",
};

// Robustness set (G-11).
const ROBUSTNESS = [
  ["Glossy part", "Height read −0.54 mm, within the 0.86 mm floor"],
  ["Dark part", "Read 1.65 mm short"],
  ["Thin tray (1.2 mm CAD walls, 1.10 mm calipered)", "Walls thinner than the fusion grid; registration failed (cause not found) → Rescan"],
  ["Photo of a screen", "Caught by the VLM check (a single still against frame 0)"],
  ["Wrong part", "Caught by the VLM check (a single still against frame 0)"],
];

module.exports = { BOUNDARY, TEAM, COURSE, BOARD, ACCURACY, LATENCY, DEVICES, A15, DEFECT, ROBUSTNESS };
