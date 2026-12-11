// ProofShape — final presentation demo runbook (P-39's written demo script), as a Word document.
//
//   node scripts/build_final_runbook.js [out.docx]   # defaults to submissions/2026-12-11-demo-runbook.docx
//
// Revised from @mbj1994's first draft (2026-12-07). Who speaks when matches the deck
// (build_final_deck.js); every number comes from final_facts.js, which the deck and the report
// share. The rehearsal record at the end is filled in by hand after the rehearsal (P-39).

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, LevelFormat, Footer, PageNumber, TabStopType, BorderStyle, VerticalAlign, PageBreak,
} = require("docx");
const F = require("./final_facts");

const OUT = process.argv[2] || path.join(__dirname, "..", "submissions", "2026-12-11-demo-runbook.docx");
const INK = "182C38", NAVY = "142C40", MUTED = "52687B", TEAL = "087D78", TINT = "EEF3F6", RULE = "D6E2E9",
  AMBER = "B06A1E", PALE_AMBER = "FBF0E0", PALE_TEAL = "E3F3F0";
const BODY_FONT = "Arial", HEAD_FONT = "Georgia";
const W_IN = 7.0; // 0.75 in margins on Letter
const DXA = (inches) => Math.round(inches * 1440);
const A = F.ACCURACY;

function runs(text, base = {}) {
  const out = [];
  for (const part of String(text).split(/(\*\*[^*]+\*\*)/g)) {
    if (!part) continue;
    if (part.startsWith("**")) out.push(new TextRun({ text: part.slice(2, -2), bold: true, ...base }));
    else out.push(new TextRun({ text: part, ...base }));
  }
  return out;
}
const border = { style: BorderStyle.SINGLE, size: 4, color: RULE };
const allBorders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border };

function cell(text, w, o = {}) {
  return new TableCell({
    width: { size: DXA(w), type: WidthType.DXA },
    shading: o.header ? { fill: NAVY, type: ShadingType.CLEAR, color: "auto" } : o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: "auto" } : o.shade ? { fill: TINT, type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
    verticalAlign: VerticalAlign.TOP,
    children: String(text).split("\n").map((line, i) => new Paragraph({
      spacing: { after: 0, line: 252 },
      children: runs(line, { size: o.size || 18, bold: o.header || (o.bold && i === 0), color: o.header ? "FFFFFF" : (o.color || INK) }),
    })),
  });
}
function table(widths, header, rows, o = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  if (Math.abs(total - W_IN) > 0.01) throw new Error(`widths sum to ${total}`);
  return [
    new Table({
      width: { size: DXA(W_IN), type: WidthType.DXA }, columnWidths: widths.map(DXA), borders: allBorders,
      rows: [
        new TableRow({ tableHeader: true, cantSplit: true, children: header.map((h, i) => cell(h, widths[i], { header: true })) }),
        ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { shade: ri % 2 === 1, bold: i === 0 && o.firstBold !== false, size: o.size })) })),
      ],
    }),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
  ];
}
const H1 = (t, eyebrow) => [
  new Paragraph({ spacing: { before: 280, after: 0 }, keepNext: true, children: [new TextRun({ text: eyebrow.toUpperCase(), bold: true, size: 16, color: TEAL, characterSpacing: 40 })] }),
  new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] }),
];
const P = (t, o = {}) => new Paragraph({ spacing: { after: 110 }, children: runs(t, o) });
const PH = (t) => new Paragraph({ keepNext: true, spacing: { before: 80, after: 60 }, children: runs(`**${t}**`) });
const BUL = (items) => items.map((t) => new Paragraph({ numbering: { reference: "box", level: 0 }, spacing: { after: 60 }, children: runs(t) }));
function callout(label, text, tone = "amber") {
  const fill = tone === "amber" ? PALE_AMBER : PALE_TEAL, edge = tone === "amber" ? AMBER : TEAL;
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  return [
    new Table({
      width: { size: DXA(W_IN), type: WidthType.DXA }, columnWidths: [DXA(W_IN)],
      borders: { top: none, bottom: none, right: none, insideHorizontal: none, insideVertical: none, left: { style: BorderStyle.SINGLE, size: 24, color: edge } },
      rows: [new TableRow({ cantSplit: true, children: [new TableCell({
        width: { size: DXA(W_IN), type: WidthType.DXA }, shading: { fill, type: ShadingType.CLEAR, color: "auto" },
        margins: { top: 100, bottom: 100, left: 180, right: 180 },
        children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: `${label}  `, bold: true, color: edge, size: 19 }), ...runs(text, { size: 19 })] })],
      })] })],
    }),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
  ];
}

const body = [
  // title block
  new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: `PROOFSHAPE  ·  ${F.COURSE.course.toUpperCase()}  ·  ${F.COURSE.term.toUpperCase()}`, bold: true, size: 17, color: TEAL, characterSpacing: 40 })] }),
  new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: "Final presentation: demo runbook", bold: true, size: 44, font: HEAD_FONT, color: NAVY })] }),
  new Paragraph({
    spacing: { after: 200 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: TEAL, space: 6 } },
    children: [new TextRun({ text: `${F.COURSE.presentationDate} · who speaks when, the live demo step by step, what to do when it fails, and the questions to expect.`, size: 20, color: MUTED })],
  }),

  ...H1("Who speaks when", "1 · Running order"),
  P("Fifteen slides, then the live demo, then questions. That format was reported by @mbj1994 and isn’t recorded in the repository, and the allotted time isn’t known, so rehearse once and write the real times in the record at the end. The targets below add up to about 12 minutes of slides and 4 of demo."),
  ...table([1.35, 0.8, 3.65, 1.2], ["Speaker", "Slides", "Covers", "Target"], [
    ["Tabeen Raoof", "1–5", "Opening, the problem, the workflow, ground truth (board and parts), supplier capture", "about 4 min"],
    ["Yashi Dalwala", "6–10", "Reconstruction, provenance and the viewer, AI components, the four verdicts, measured results", "about 4 min"],
    ["Mamadou Jallow", "11–15", "Buyer intake, the report, real-phone tests, what doesn’t work yet, contributions", "about 4 min"],
    ["All three", "Demo", "Real order → guided capture → model and report (section 3)", "about 4 min"],
    ["All three", "Q&A", "Each answers for their own stories; section 5 has short answers", "as allowed"],
  ]),
  P("The speaker notes in the deck are the talk track for each slide. Hand-offs: Tabeen → Yashi after slide 5, Yashi → Mamadou after slide 10, Mamadou → demo after slide 15."),

  ...H1("Before entering the room", "2 · Pre-flight"),
  PH("Tabeen: host and physical setup"),
  ...BUL([
    "The M2 Max runs the service from main as of the code freeze, started per R-36’s demo-host runbook (recon/README.md, #371).",
    "**Go / no-go (R-36, agreed on #371):** in the room, before the presentation, run one session end to end on the network you’ll present on: the room’s Wi-Fi, or the iPhone’s Personal Hotspot with the Mac joined to it. It passes when the report opens on the phone; note the network and the time from Finish to model. **No check, or a failed check: no live demo.** Show the saved report instead.",
    "The saved report is ready: the offline copy of sess_5216bb4622da’s report (Pass, Nov 30), a single HTML file on the M2 Max. Open it once with Wi-Fi off and check that the verdict and the 3D model show.",
    "The printed board is the 100%-scale sheet; the part on the table matches the CAD that will be uploaded; a charger is plugged in.",
    "No AWS. No window is authorized for Dec 11; C-21 and D-072 need a separate, explicit authorization for any paid run.",
  ]),
  PH("Mamadou: buyer page, capture and report"),
  ...BUL([
    "The buyer page opens on the presenting laptop, and the capture link opens on the demo iPhone with camera and motion permissions already granted.",
    `Prepare a real order in advance as a backup, with every critical tolerance at least ${A.inPlaneThresholdMm} mm. Don’t reuse expired demo orders or codes.`,
    "Don’t demo the 1.0 mm Unverifiable case live: at the freeze the buyer page doesn’t show the intake result (it appears in the report). Slide 11 explains the rule instead.",
    "The report link of the prepared order opens, and the Dec 3 report PDFs are on the laptop.",
  ]),
  PH("Yashi: interpretation"),
  ...BUL([
    "Know the part’s calipered dimensions and the tolerance in the order, and why it was chosen. Never pick a tolerance to force a Pass.",
    "Read section 5 below, and the limits slide (14), so every answer matches the deck and the report.",
  ]),
  PH("All three"),
  ...BUL([
    "The deck is on the presenting machine as .pptx and .pdf, with a copy on a USB drive; the speaker notes are visible on the presenter view.",
    "The fallback is the saved report (above) and the Dec 3 report PDFs. There is no recorded demo to play: X-05 is still Blocked, and R-36’s rule doesn’t rely on one.",
  ]),

  ...H1("Show the workflow, not a forced verdict", "3 · Live demo"),
  ...table([0.35, 1.0, 2.55, 3.1], ["#", "Who", "Do", "Say, and what to expect"], [
    ["1", "Tabeen", "Hold up the part, then place it in the middle of the printed board.", "“The board’s squares are a known 20 mm, so every photo carries real millimetres.”"],
    ["2", "Mamadou", `On the buyer page, upload the CAD, enter the real specification (every critical tolerance ≥ ${A.inPlaneThresholdMm} mm) and create the order. Show the order code, the capture link and the board sheet.`, `“The service checked these tolerances when the order was created. A critical edge of 1.0 mm would have made it Unverifiable: that is below 0.70 × 5.278 = ${A.inPlaneThresholdMm} mm, and today it shows in the report, not on this page. Above the threshold the order proceeds. That is not a promise of a Pass.” Don’t show keys or tokens on screen.`],
    ["3", "Tabeen", "Open the capture link on the iPhone. Walk around the board following the arrow until the orbit is complete.", "Point out the on-target indicator, and a rejected photo if one happens: “Blurred or duplicate photos are refused on the phone.” Only accepted photos move the counter."],
    ["4", "Tabeen", "Let the assistant finish the session, or tap Finish.", `Reconstruction takes about half a minute to a minute on the M2 Max (${F.LATENCY.m2Range} in R-36’s runs). Talk through what the service is doing while it runs.`],
    ["5", "Yashi", "Orbit the model, then open the report.", "“Blue is what the cameras saw; grey never counts. Observed fraction is coverage, not accuracy.” Read out the verdict, whatever it is, and its reasons."],
  ], { size: 17 }),
  ...callout("Rules.", "Interpret the verdict the system gives: Pass, Fail, Rescan or Unverifiable are all the product working. Never restart to get a better verdict, never change a tolerance to force a Pass, and never imply the 4 mm hole shift was detected: it was not separated from its control."),

  ...H1("If something fails", "4 · Fallback"),
  P("Say what happened, in plain words, then move to the saved report. Don’t troubleshoot in front of the audience, and label anything saved as saved, with its date."),
  ...table([2.0, 2.6, 2.4], ["What happens", "Do", "Say"], [
    ["The go/no-go check failed, or the service or network is down", "No live demo. Open the saved report (sess_5216bb4622da, Nov 30).", "“The live service isn’t available here; this is the saved report from a real session on November 30.”"],
    ["Camera or motion permission fails", "Check Safari’s settings for the site, once; otherwise open the saved report.", "“Permissions failed on this phone; here is the saved report from a real session.”"],
    ["The model isn’t back 2 minutes after Finish", "Switch to the saved report (R-36’s rule).", "“While it runs, here is a finished report from a real session.”"],
    ["The verdict is Rescan", "Open the report and read the reason code.", "“It asks for a rescan when the evidence is weak. That is the safe answer.”"],
    ["Gemini is unavailable", "Carry on: the deterministic policy guides and finishes. Type the tolerance table by hand.", "“The AI is optional at every step; the geometry still decides.”"],
  ], { size: 17 }),
  ...callout("Never.", "Start AWS without a new authorization, present a saved report as live, or disable an uncertainty check to get a favourable result."),

  ...H1("Short answers to likely questions", "5 · Q&A"),
  ...table([2.1, 4.9], ["Question", "Answer"], [
    ["Can it replace a CMM?", `No. It is coarse screening. Against calipers, heights read within ${A.height.p95Mm} mm (95th percentile, n = ${A.height.n}) but in-plane edges only within ${A.edge.p95Mm} mm (n = ${A.edge.n}), and the samples are small.`],
    ["Why is in-plane error so much larger?", "Edge lengths depend on locating the part’s walls and corners, which is noisier than the top face above the board: the edge fit varies between tool versions and photo sets (#405), and fusion loses some edge material (R-43). With 11 comparisons, the 95th percentile is simply the worst one."],
    ["What does Gemini decide?", "Nothing about dimensions. It checks sampled photos, guides capture and drafts the tolerance table for the buyer to confirm. A failed photo check can turn a Pass into Rescan, never into a Fail."],
    ["Why Unverifiable?", "A critical tolerance tighter than the method can check makes the order Unverifiable as soon as it is created, before any photo. At the freeze the buyer page doesn’t show that yet; it appears in the report, so showing it there and stopping the capture is the next step."],
    ["Did you detect the planted defect?", "No. The 4 mm hole shift got the same verdicts as its control in the served run and in the follow-up analysis. The ladder was cut to that one rung (D-069), so we report no detection rate."],
    ["What did the phone tests prove?", "That the hosted workflow runs end to end on iOS and Android. The three sessions were different parts and conditions, so they are not an accuracy comparison."],
    ["How do you stop unseen surface being measured?", "Every vertex carries a provenance label; only Observed vertices are measured; a contract test fails if an unobserved region is ever counted (D-005, I-08)."],
    ["Why VGGT?", "It reconstructs from a dozen phone photos in one pass. MASt3R and COLMAP are integrated behind a flag (R-11, R-12, D-009); VGGT is the one served, and the board fixes its scale."],
    ["How much is generative AI?", "Open question O-001: 33.0% of the planned work counting the reconstruction backbone, 24.9% without it. No instructor answer is recorded."],
    ["Does the agent beat the deterministic policy?", "Not measured. The agent is served and finished a live session without fallback (A-15), but the comparison and the usability run were not done."],
    ["Who did what?", "Slide 15 and report section 15: credit follows each merged story’s owner. Each member explains one thing they built and one thing they validated."],
  ], { size: 17 }),
  P("**Close:** “We built a working, evidence-aware prototype, and we learned where it cannot measure reliably. Next comes stronger physical validation and feature-specific inspection.”"),

  new Paragraph({ children: [new PageBreak()] }),
  ...H1("Rehearsal and presentation record", "6 · Record"),
  P("P-39 closes only once the rehearsal and the presentation are both recorded here, with real times."),
  ...table([2.2, 2.4, 2.4], ["", "Rehearsal", "Presentation"], [
    ["Date and time", "", ""],
    ["Room and host", "", ""],
    ["Slides 1–5 / 6–10 / 11–15", "", ""],
    ["Demo: live or fallback, and time", "", ""],
    ["What went wrong, and the fix", "", ""],
    ["Go/no-go check: network, result, Finish → model", "", ""],
  ], { size: 18 }),
];

const doc = new Document({
  creator: "ProofShape team",
  title: "ProofShape — final presentation demo runbook",
  styles: {
    default: { document: { run: { font: BODY_FONT, size: 19, color: INK }, paragraph: { spacing: { after: 100, line: 264 } } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD_FONT, size: 28, bold: true, color: NAVY }, paragraph: { spacing: { before: 20, after: 100 }, keepNext: true, outlineLevel: 0 } },
    ],
  },
  numbering: {
    config: [{ reference: "box", levels: [{ level: 0, format: LevelFormat.BULLET, text: "☐", alignment: AlignmentType.LEFT, style: { run: { color: TEAL }, paragraph: { indent: { left: 400, hanging: 300 } } } }] }],
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1000, bottom: 1000, left: DXA(0.75), right: DXA(0.75) } } },
    footers: {
      default: new Footer({ children: [new Paragraph({
        tabStops: [{ type: TabStopType.RIGHT, position: DXA(W_IN) }],
        children: [new TextRun({ text: "ProofShape · final presentation demo runbook", size: 15, color: MUTED }), new TextRun({ children: ["\t", PageNumber.CURRENT], size: 15, color: MUTED })],
      })] }),
    },
    children: body,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log("wrote", OUT, buf.length, "bytes");
});
