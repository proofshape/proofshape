// ProofShape — CS595 final presentation (P-39). 15 slides, then the live demo.
//
//   node scripts/build_final_deck.js [out.pptx]   # defaults to submissions/2026-12-11-final-presentation.pptx
//
// Revised from @mbj1994's first draft (2026-12-07): same structure, speakers and palette, with
// the figures checked against the records, real images in place of schematics, a slide for what
// doesn't work (P-39's third bullet), and speaker notes that are the talk track.
// Shared numbers come from final_facts.js, which the report and the runbook also use.
// Colours are hex, never pptxgenjs scheme colours (they fall back to Office blue and gold).
// Fonts are Georgia and Arial, which every presenting machine has.

const path = require("path");
const pptxgen = require("pptxgenjs");
const F = require("./final_facts");

const OUT = process.argv[2] || path.join(__dirname, "..", "submissions", "2026-12-11-final-presentation.pptx");
const ASSETS = path.join(__dirname, "..", "submissions", "assets");
const img = (rel) => path.join(ASSETS, rel);

const C = {
  navy: "142C40", deep: "102537", ink: "182C38", slate: "52687B", teal: "087D78", mint: "5FAAA9",
  bg: "F5F8FA", line: "D6E2E9", tint: "EAF0F5", white: "FFFFFF", paleTeal: "DDF2EE",
  amber: "B06A1E", paleAmber: "FBEEDB", red: "A6403B", paleRed: "F8E4E2", blue: "3266B5",
  paleBlue: "E4ECF7", grey: "84919D", purple: "8E4C9E",
};
const HEAD = "Georgia";
const BODY = "Arial";
const NUM = "Arial"; // Georgia has old-style figures; numbers on show use lining Arial
const W = 13.333;
const X0 = 0.6;
const CW = W - 2 * X0; // content width

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.author = "ProofShape team";
pres.company = "San Francisco Bay University";
pres.title = "ProofShape — final presentation";

// ── helpers ──────────────────────────────────────────────────────────────────
const T = (slide, text, opts) =>
  slide.addText(text, { fontFace: BODY, color: C.ink, margin: 0, valign: "top", ...opts });

function rect(slide, x, y, w, h, fill, opts = {}) {
  slide.addShape(opts.round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, {
    x, y, w, h,
    fill: { color: fill },
    line: opts.line ? { color: opts.line, width: opts.lineW || 0.75 } : { type: "none" },
    rectRadius: opts.round ? opts.round : undefined,
  });
}

function card(slide, x, y, w, h, { fill = C.white, accent = null, line = C.line } = {}) {
  rect(slide, x, y, w, h, fill, { line });
  if (accent) rect(slide, x, y, 0.07, h, accent);
}

function chip(slide, x, y, text, fill, color, w = 1.25) {
  rect(slide, x, y, w, 0.3, fill, { round: 0.08 });
  T(slide, text, { x, y, w, h: 0.3, fontSize: 10, bold: true, color, align: "center", valign: "middle", charSpacing: 1 });
}

function frame(slide, s) {
  slide.background = { color: C.bg };
  rect(slide, 0, 0, W, 0.08, C.teal);
  T(slide, s.eyebrow.toUpperCase(), { x: X0, y: 0.32, w: CW, h: 0.26, fontSize: 11, bold: true, color: C.teal, charSpacing: 2 });
  T(slide, s.title, { x: X0, y: 0.6, w: CW, h: 0.72, fontFace: HEAD, fontSize: 30, bold: true, color: C.navy, valign: "middle" });
  if (s.sub) T(slide, s.sub, { x: X0, y: 1.34, w: CW, h: 0.38, fontSize: 15, color: C.slate });
  slide.addShape(pres.shapes.LINE, { x: X0, y: 6.86, w: CW, h: 0, line: { color: C.line, width: 0.75 } });
  T(slide, [
    { text: "BUILT BY  ", options: { bold: true, color: C.teal, charSpacing: 1 } },
    { text: s.builtBy, options: { color: C.slate } },
  ], { x: X0, y: 6.95, w: 10.2, h: 0.3, fontSize: 10, valign: "middle" });
  T(slide, [
    { text: s.presenter, options: { bold: true, color: C.navy } },
    { text: `   ${String(s.n).padStart(2, "0")} / 15`, options: { color: C.slate } },
  ], { x: 10.6, y: 6.95, w: W - X0 - 10.6, h: 0.3, fontSize: 10, align: "right", valign: "middle" });
  if (s.notes) slide.addNotes(s.notes);
}

function bullets(slide, items, x, y, w, h, size = 15, color = C.ink) {
  T(slide, items.map((t, i) => ({
    text: t,
    options: { bullet: { code: "25A0", indent: 18 }, breakLine: i < items.length - 1, paraSpaceAfter: 8 },
  })), { x, y, w, h, fontSize: size, color });
}

const TEAM = Object.fromEntries(F.TEAM.map((m) => [m.short, m.name]));

// ── 1 · title ────────────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  s.background = { color: C.deep };
  rect(s, 0, 0, 0.14, 7.5, C.teal);
  T(s, `${F.COURSE.university.toUpperCase()}  ·  ${F.COURSE.course.toUpperCase()}  ·  ${F.COURSE.term.toUpperCase()}`,
    { x: 0.75, y: 0.6, w: 7, h: 0.3, fontSize: 11, bold: true, color: C.mint, charSpacing: 2 });
  T(s, "ProofShape", { x: 0.75, y: 1.15, w: 7, h: 1.1, fontFace: HEAD, fontSize: 60, bold: true, color: C.white });
  T(s, "Smartphone-based 3D dimensional inspection", { x: 0.75, y: 2.3, w: 7, h: 0.55, fontFace: HEAD, fontSize: 24, color: "C7E6E4" });
  T(s, "A phone, a printed reference board and the buyer’s CAD give an evidence-backed Pass, Fail, Rescan or Unverifiable before a part ships.",
    { x: 0.75, y: 3.05, w: 6.6, h: 0.9, fontSize: 16, color: "B6CAD6", lineSpacingMultiple: 1.1 });
  s.addShape(pres.shapes.LINE, { x: 0.75, y: 4.2, w: 6.4, h: 0, line: { color: "3D5468", width: 1 } });
  T(s, F.TEAM.map((m) => m.name).join("   ·   "), { x: 0.75, y: 4.4, w: 7, h: 0.4, fontSize: 18, bold: true, color: C.white });
  T(s, `Advisor: ${F.COURSE.advisor}`, { x: 0.75, y: 4.9, w: 7, h: 0.3, fontSize: 14, color: "B6CAD6" });
  T(s, `Final presentation  ·  ${F.COURSE.presentationDate}`, { x: 0.75, y: 6.55, w: 7, h: 0.3, fontSize: 12, color: "84919D" });
  // hero: a real reconstruction
  rect(s, 7.95, 0.75, 4.75, 5.55, C.white);
  s.addImage({ path: img("expo/hero-scene.png"), x: 8.05, y: 0.85, w: 4.55, h: 4.22 });
  T(s, "A real reconstruction: part s-04 from 29 phone photos, scaled by the board. Blue = surface the cameras saw; grey = not seen.",
    { x: 8.15, y: 5.2, w: 4.35, h: 0.95, fontSize: 11, color: C.slate, lineSpacingMultiple: 1.05 });
  s.addNotes(
    "TABEEN (about 30 s). Good morning. We are ProofShape: Mamadou Jallow, Yashi Dalwala and Tabeen Raoof, advised by Prof. Banafa. " +
    "ProofShape lets a supplier photograph a part with a phone on a printed board, and tells the buyer whether it matches their CAD — Pass, Fail, Rescan or Unverifiable — with the evidence shown. " +
    "The picture on the right is a real reconstruction from our pipeline. It is a research prototype for coarse screening, not a replacement for precision metrology. " +
    "I'll cover the problem, the workflow and capture; Yashi covers reconstruction, inspection and results; Mamadou covers the buyer side, the report, device tests and what doesn't work yet."
  );
}

// ── 2 · problem ──────────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 2, eyebrow: "01 / Problem", title: "A photograph is not a measurement",
    sub: "Buyers get photos before shipment, but a photo cannot show whether a part is in spec.",
    presenter: TEAM.Tabeen, builtBy: "Project proposal P-01 (all three members)",
    notes:
      "TABEEN (about 50 s). A buyer ordering a custom part usually gets a photo before it ships. A photo has no scale and hides perspective, so a part that looks right can be millimetres off. " +
      "Finding that out after delivery means another shipment, rework or a second inspection. Our approach: use the supplier's phone, add a printed board of known size, reconstruct the part in millimetres and compare it with the buyer's CAD. " +
      "And be honest: when the evidence isn't good enough, say Rescan or Unverifiable instead of forcing a yes or no. We don't claim a cost saving; we haven't measured one.",
  });
  const cards = [
    ["THE PROBLEM", "Late discovery", "An out-of-spec part found after delivery costs another shipment, rework or a second inspection."],
    ["OUR APPROACH", "Use the phone", "Photograph the part on a printed board of known size; reconstruct it in millimetres; compare it with the buyer’s CAD."],
    ["THE GOAL", "Honest decisions", "Return Pass, Fail, Rescan or Unverifiable — and show the evidence behind it, including what the camera never saw."],
  ];
  const w = (CW - 0.5) / 3;
  cards.forEach(([k, h, b], i) => {
    const x = X0 + i * (w + 0.25);
    card(s, x, 2.0, w, 3.4, { accent: C.teal });
    T(s, k, { x: x + 0.35, y: 2.25, w: w - 0.6, h: 0.3, fontSize: 11, bold: true, color: C.teal, charSpacing: 1.5 });
    T(s, h, { x: x + 0.35, y: 2.6, w: w - 0.6, h: 0.55, fontFace: HEAD, fontSize: 24, bold: true, color: C.navy });
    T(s, b, { x: x + 0.35, y: 3.3, w: w - 0.6, h: 1.9, fontSize: 16, color: C.ink, lineSpacingMultiple: 1.1 });
  });
  rect(s, X0, 5.65, CW, 0.85, C.paleTeal);
  T(s, [
    { text: "Scope  ", options: { bold: true, color: C.teal } },
    { text: "rigid, hand-sized, opaque parts · coarse screening at a few millimetres · the buyer decides when to ask for precision metrology", options: { color: C.ink } },
  ], { x: X0 + 0.3, y: 5.65, w: CW - 0.6, h: 0.85, fontSize: 15, valign: "middle" });
}

// ── 3 · system ───────────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 3, eyebrow: "02 / System", title: "One workflow, from the buyer’s CAD to a verdict",
    sub: "The buyer and the supplier each use a web page; the service measures and decides.",
    presenter: TEAM.Tabeen,
    builtBy: "Tabeen F-03 interface contract · Mamadou R-14 endpoint, R-34 order store · Yashi I-06, I-07 deviation and verdict",
    notes:
      "TABEEN (about 50 s). Five steps. The buyer uploads the CAD and tolerances and gets an order code. The supplier opens the capture link on a phone, puts the part on the printed board and walks around it. " +
      "The service reconstructs a metric 3D mesh, lines it up with the CAD without changing its size, and measures only the surface the cameras actually saw. The buyer gets a report with the verdict and its reasons. " +
      "The hard rule underneath everything: only observed, eligible geometry may count toward a dimensional verdict. Everything else is shown, but never measured.",
  });
  const steps = [
    ["1", "Buyer", "Uploads CAD + tolerances; gets an order code and a board sheet", C.teal],
    ["2", "Supplier", "Phone on the capture link; part on the printed board", C.teal],
    ["3", "Reconstruct", "Photos → metric 3D mesh, scaled by the board", C.blue],
    ["4", "Inspect", "Align CAD at fixed scale; measure observed surface", C.blue],
    ["5", "Report", "Verdict, reasons, heatmap and evidence", C.amber],
  ];
  const w = 2.2, gap = (CW - 5 * w) / 4;
  steps.forEach(([n, h, b, col], i) => {
    const x = X0 + i * (w + gap);
    card(s, x, 2.0, w, 2.2);
    rect(s, x, 2.0, w, 0.08, col);
    T(s, n, { x: x + 0.25, y: 2.25, w: 0.5, h: 0.45, fontFace: NUM, fontSize: 24, bold: true, color: col });
    T(s, h, { x: x + 0.25, y: 2.72, w: w - 0.4, h: 0.4, fontFace: HEAD, fontSize: 18, bold: true, color: C.navy });
    T(s, b, { x: x + 0.25, y: 3.15, w: w - 0.4, h: 0.95, fontSize: 13, color: C.slate, lineSpacingMultiple: 1.05 });
    if (i < 4) T(s, "→", { x: x + w, y: 2.8, w: gap, h: 0.5, fontSize: 22, bold: true, color: C.mint, align: "center" });
  });
  T(s, "WEB PAGES (BUYER, SUPPLIER)", { x: X0, y: 4.3, w: 2 * w + gap, h: 0.25, fontSize: 10, bold: true, color: C.teal, align: "center", charSpacing: 1 });
  T(s, "RECONSTRUCTION + INSPECTION SERVICE", { x: X0 + 2 * (w + gap), y: 4.3, w: 2 * w + gap, h: 0.25, fontSize: 10, bold: true, color: C.blue, align: "center", charSpacing: 1 });
  T(s, "BUYER", { x: X0 + 4 * (w + gap), y: 4.3, w, h: 0.25, fontSize: 10, bold: true, color: C.amber, align: "center", charSpacing: 1 });
  rect(s, X0, 4.85, CW, 0.75, C.deep);
  T(s, "Hard rule: only observed, eligible geometry may count toward a dimensional verdict.",
    { x: X0 + 0.3, y: 4.85, w: CW - 0.6, h: 0.75, fontFace: HEAD, fontSize: 18, bold: true, color: C.white, align: "center", valign: "middle" });
  const props = [
    ["Metric", "Scale comes from the printed board, never from the model’s guess."],
    ["Honest", "Unseen surface is grey and never measured."],
    ["Bounded", "Rescan and Unverifiable are real outcomes, not errors."],
  ];
  const pw = (CW - 0.5) / 3;
  props.forEach(([h, b], i) => {
    const x = X0 + i * (pw + 0.25);
    T(s, [
      { text: h + "  ", options: { bold: true, color: C.teal } },
      { text: b, options: { color: C.ink } },
    ], { x, y: 5.85, w: pw, h: 0.75, fontSize: 14 });
  });
}

// ── 4 · validation setup ─────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 4, eyebrow: "03 / Ground truth", title: "Known physical dimensions anchor every claim",
    sub: "A printed board of known size, 3D-printed parts measured with calipers, and controls designed to fail.",
    presenter: TEAM.Tabeen,
    builtBy: "Tabeen G-01, G-05, G-06, G-08, G-09, G-11 · Yashi G-02, G-03 · Mamadou + Tabeen F-06 golden set",
    notes:
      "TABEEN (about 45 s). Every accuracy number we report is against something physical. The board is a ChArUco pattern — 8 by 6 squares of 20 mm with 15 mm markers — printed at 100% and checked with calipers. " +
      "We 3D-printed our own parts, measured each one with calipers, and photographed them as fixed image sets so every change to the pipeline is tested on the same photos. " +
      "We also built a control part and a copy with a hole shifted 4 mm, and a robustness set: glossy, dark, a thin-walled tray, a photo of a screen and a wrong part. The defect result is not a success, and Yashi will show it honestly.",
  });
  card(s, X0, 1.95, 5.75, 4.7);
  s.addImage({ path: img("2026-10-16/fig_photo_s05.jpg"), x: X0 + 0.15, y: 2.1, w: 5.45, h: 4.09 });
  T(s, "Part s-05 on the printed board — one of the golden capture photos.", { x: X0 + 0.15, y: 6.25, w: 5.45, h: 0.3, fontSize: 11, italic: true, color: C.slate });
  const facts = [
    [`${F.BOARD.cols} × ${F.BOARD.rows}`, `ChArUco board: ${F.BOARD.squareMm} mm squares, ${F.BOARD.markerMm} mm markers, printed at 100% and calipered`],
    [String(F.ACCURACY.caliperedParts), "calipered 3D-printed parts with fixed photo sets, so every pipeline change is re-measured on the same images"],
    [`${F.DEFECT.shiftMm} mm`, "planted defect: a control part and a copy with one hole shifted 4 mm"],
    ["5", "robustness controls: glossy, dark, a 1.1 mm thin-walled tray, a screen photo and a wrong part"],
  ];
  facts.forEach(([big, text], i) => {
    const y = 2.0 + i * 1.17;
    T(s, big, { x: 6.75, y, w: 1.75, h: 0.9, fontFace: NUM, fontSize: 32, bold: true, color: C.teal, valign: "middle" });
    T(s, text, { x: 8.55, y, w: 4.2, h: 0.9, fontSize: 15, color: C.ink, valign: "middle" });
    if (i < 3) s.addShape(pres.shapes.LINE, { x: 6.75, y: y + 1.04, w: 6.0, h: 0, line: { color: C.line, width: 0.75 } });
  });
}

// ── 5 · supplier capture ─────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 5, eyebrow: "04 / Supplier capture", title: "Guide the capture, reject weak photos",
    sub: "The phone checks every photo before it is uploaded, so reconstruction starts from usable input.",
    presenter: TEAM.Tabeen,
    builtBy: "Yashi C-05–C-07, C-09 · Tabeen C-08, C-24, C-26–C-29 · Mamadou C-20, C-22, C-25",
    notes:
      "TABEEN (about 50 s). The supplier needs no app — just the browser. The order code ties the session to the buyer's CAD. " +
      "Each photo passes a gate on the phone first: blur, exposure and near-duplicates are rejected with a plain message, so only usable photos are uploaded. " +
      "An arrow and an on-target indicator lead the supplier around a fixed orbit; the counter only moves when the server accepts a photo. Gemini adds short tips on sampled photos. " +
      "The capture assistant can finish the session when coverage is complete; the supplier can always tap Finish. Then I hand over to Yashi for reconstruction.",
  });
  const steps = [
    ["01", "Start", "The order code binds the session to the buyer’s CAD. Camera and motion permissions."],
    ["02", "Gate", "Blur, exposure and near-duplicate checks on the phone, before upload."],
    ["03", "Guide", "Arrow and on-target indicator around a fixed orbit; Gemini tips on sampled photos."],
    ["04", "Finish", "The assistant finishes when coverage is complete; manual Finish always works."],
  ];
  const w = 2.75, gap = (CW - 4 * w) / 3;
  steps.forEach(([n, h, b], i) => {
    const x = X0 + i * (w + gap);
    card(s, x, 2.0, w, 2.85);
    T(s, n, { x: x + 0.3, y: 2.2, w: 1, h: 0.6, fontFace: NUM, fontSize: 32, bold: true, color: C.teal });
    T(s, h, { x: x + 0.3, y: 2.85, w: w - 0.5, h: 0.45, fontFace: HEAD, fontSize: 20, bold: true, color: C.navy });
    T(s, b, { x: x + 0.3, y: 3.35, w: w - 0.5, h: 1.4, fontSize: 14, color: C.slate, lineSpacingMultiple: 1.08 });
    if (i < 3) T(s, "→", { x: x + w, y: 3.15, w: gap, h: 0.5, fontSize: 22, bold: true, color: C.mint, align: "center" });
  });
  rect(s, X0, 5.15, CW, 1.45, C.white, { line: C.line });
  const notes = [
    ["No app to install", "a web page in Safari or Chrome; tested on iPhone and Android"],
    ["Only accepted photos count", "a rejected photo gets a message, not a place in the orbit"],
    ["Guidance is not coverage", "a full orbit does not guarantee every surface was seen"],
  ];
  const nw = (CW - 0.9) / 3;
  notes.forEach(([h, b], i) => {
    const x = X0 + 0.3 + i * (nw + 0.15);
    T(s, h, { x, y: 5.3, w: nw, h: 0.35, fontSize: 15, bold: true, color: C.teal });
    T(s, b, { x, y: 5.68, w: nw, h: 0.8, fontSize: 13, color: C.ink });
  });
}

// ── 6 · reconstruction ───────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 6, eyebrow: "05 / Reconstruction", title: "From phone photos to a mesh in millimetres",
    sub: "A learned model predicts the geometry; the printed board fixes its scale.",
    presenter: TEAM.Yashi,
    builtBy: "Yashi R-01, R-04, R-06–R-10, R-30, R-38 · Tabeen R-02, R-20, R-22 · Mamadou R-03, R-11, R-12 · Mamadou + Tabeen R-23",
    notes:
      "YASHI (about 50 s). VGGT, a learned model, predicts depth and camera positions from the photos — but in arbitrary units. " +
      "We detect the board's corners in every photo, so we know where real millimetres are, and fit a scale, rotation and translation that puts the model in board coordinates. " +
      "Then we cut the part away from the board, fuse the depth maps into a volume (TSDF), extract and clean a mesh, and export it with evidence labels. " +
      "The picture is a real scene: camera positions around the part on the board. We tried MASt3R and COLMAP as alternatives; VGGT is what we serve. The later CAD alignment never changes this scale.",
  });
  const steps = [
    ["1", "Learned geometry", "VGGT predicts depth and camera poses from the accepted photos — in arbitrary units."],
    ["2", "Metric alignment", "Board corners in every photo give real millimetres: fit scale s, rotation R, translation t."],
    ["3", "Fuse and clean", "Cut the part from the board, fuse depth (TSDF), clean the mesh and export a GLB with evidence labels."],
  ];
  steps.forEach(([n, h, b], i) => {
    const y = 1.95 + i * 1.22;
    card(s, X0, y, 6.55, 1.08, { accent: C.blue });
    T(s, n, { x: X0 + 0.3, y: y + 0.18, w: 0.45, h: 0.6, fontFace: NUM, fontSize: 26, bold: true, color: C.blue });
    T(s, h, { x: X0 + 0.85, y: y + 0.12, w: 5.5, h: 0.36, fontFace: HEAD, fontSize: 17, bold: true, color: C.navy });
    T(s, b, { x: X0 + 0.85, y: y + 0.5, w: 5.5, h: 0.55, fontSize: 13, color: C.slate });
  });
  rect(s, X0, 5.65, 6.55, 0.95, C.paleTeal);
  T(s, [
    { text: "X", options: { italic: true } }, { text: "metric", options: { fontSize: 13, subscript: true } },
    { text: " = s R ", options: {} }, { text: "X", options: { italic: true } }, { text: " + t", options: {} },
  ], { x: X0 + 0.3, y: 5.65, w: 2.6, h: 0.95, fontFace: HEAD, fontSize: 24, bold: true, color: C.teal, valign: "middle" });
  T(s, "The board sets the scale once. CAD alignment later moves and turns the part but never resizes it.",
    { x: X0 + 2.95, y: 5.65, w: 3.45, h: 0.95, fontSize: 13, color: C.ink, valign: "middle" });
  card(s, 7.4, 1.95, 5.33, 4.65);
  s.addImage({ path: img("expo/hero-scene.png"), x: 7.75, y: 2.05, w: 4.63, h: 4.29 });
  T(s, "Real scene (s-04): estimated camera positions around the reconstructed part on the board.",
    { x: 7.55, y: 6.3, w: 5.05, h: 0.28, fontSize: 10.5, italic: true, color: C.slate });
}

// ── 7 · evidence ─────────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 7, eyebrow: "06 / Evidence", title: "Show what the camera saw — and how far it is from CAD",
    sub: "Two colourings answer two different questions. Neither one is the verdict.",
    presenter: TEAM.Yashi,
    builtBy: "Yashi R-09, R-10 · Mamadou R-19, R-25, C-11, C-12, C-14 · Tabeen R-24",
    notes:
      "YASHI (about 50 s). Every vertex of the mesh carries a provenance label. Observed means enough cameras actually saw it; Unobserved means we have no reliable evidence, so it can never count toward Pass or Fail. " +
      "Inferred is reserved for shape completion, which we did not serve. On the left is a genuine phone screenshot from an earlier viewer build with an observed fraction of 0.839. " +
      "Observed fraction is the share of the mesh's surface area that was seen — not accuracy. On the right is the second colouring, signed deviation from the CAD: blue is missing material, red is extra, white is close, grey was not measured. " +
      "Every vertex also gets an uncertainty, and the verdict uses at least the calibrated floor.",
  });
  card(s, X0, 1.95, 2.55, 4.65);
  s.addImage({ path: img("final/android-viewer-dec3.png"), x: X0 + 0.15, y: 2.05, w: 2.0, h: 4.33 });
  T(s, "Phone viewer, earlier build", { x: X0 + 0.1, y: 6.36, w: 2.35, h: 0.22, fontSize: 9.5, italic: true, color: C.slate, align: "center" });
  const labels = [
    [C.blue, "Observed", "Seen by enough cameras; may be measured."],
    ["8A96A3", "Unobserved", "No reliable evidence; never counts."],
    ["E39B43", "Inferred", "Reserved for shape completion; not served."],
    [C.purple, "Unknown", "No provenance; never counts."],
  ];
  T(s, "PROVENANCE: WAS IT SEEN?", { x: 3.45, y: 1.98, w: 4.2, h: 0.28, fontSize: 11, bold: true, color: C.teal, charSpacing: 1.5 });
  labels.forEach(([col, h, b], i) => {
    const y = 2.4 + i * 0.78;
    rect(s, 3.45, y + 0.06, 0.32, 0.32, col);
    T(s, h, { x: 3.92, y, w: 3.6, h: 0.32, fontSize: 15, bold: true, color: C.navy });
    T(s, b, { x: 3.92, y: y + 0.33, w: 3.7, h: 0.35, fontSize: 12.5, color: C.slate });
  });
  rect(s, 3.45, 5.6, 4.15, 1.0, C.paleTeal);
  T(s, [
    { text: "Observed fraction ", options: { bold: true, color: C.teal } },
    { text: "= share of the mesh’s surface area the cameras saw. It is not an accuracy score.", options: { color: C.ink } },
  ], { x: 3.6, y: 5.6, w: 3.9, h: 1.0, fontSize: 13, valign: "middle" });
  card(s, 7.85, 1.95, 4.88, 4.65);
  T(s, "DEVIATION FROM CAD: HOW FAR?", { x: 8.05, y: 2.08, w: 4.5, h: 0.28, fontSize: 11, bold: true, color: C.teal, charSpacing: 1.5 });
  s.addImage({ path: img("expo/heatmap-closeup.png"), x: 8.0, y: 2.5, w: 4.58, h: 2.54 });
  const legend = [["3266B5", "Missing"], ["F1F1F1", "Near zero"], ["C0392B", "Extra"], ["9AA5AF", "Not measured"]];
  legend.forEach(([col, l], i) => {
    const x = 8.05 + i * 1.14;
    rect(s, x, 5.2, 1.05, 0.2, col, { line: C.line });
    T(s, l, { x, y: 5.44, w: 1.1, h: 0.25, fontSize: 10.5, color: C.slate });
  });
  T(s, "Real s-04 reconstruction, ±4 mm scale. The colour scale is not a tolerance, and colour is not a verdict.",
    { x: 8.05, y: 5.85, w: 4.55, h: 0.6, fontSize: 11, italic: true, color: C.slate });
}

// ── 8 · AI ───────────────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 8, eyebrow: "07 / AI contribution", title: "AI guides the capture; geometry decides",
    sub: `Where each AI component stands at the code freeze (${F.BOUNDARY.date}).`,
    presenter: TEAM.Yashi,
    builtBy: "Mamadou A-01, A-14, A-15, C-22 · Yashi A-02, A-03, A-06–A-09, A-13 · Tabeen A-04, A-05, A-10–A-12",
    notes:
      "YASHI (about 50 s). We use AI in five places, and we are precise about which ones are served. VGGT is the learned reconstruction backbone. " +
      "Gemini checks sampled photos — the first, periodic ones and the last — for problems like a screen or the wrong part; weak or missing visual evidence can turn a Pass into Rescan, but it can never create a Fail. " +
      "The capture agent is served: it calls typed tools and can finish the session, with a deterministic policy as fallback. The spec parser turns prose into an editable tolerance table that the buyer confirms. " +
      "Shape completion with LaS-Comp was built and studied offline but is not served, because unseen surface must never be measured. The report narrative is a template. No model ever decides Pass or Fail.",
  });
  const rows = [
    ["VGGT reconstruction", "SERVED", C.teal, C.paleTeal, "Learned depth and camera poses; the board fixes the scale."],
    ["Gemini frame checks", "SERVED", C.teal, C.paleTeal, "Checks sampled photos; weak evidence can turn a Pass into Rescan, never into a Fail."],
    ["Capture agent", "SERVED", C.teal, C.paleTeal, "Typed tools for guidance and Finish; a deterministic policy takes over on model errors."],
    ["Specification parser", "SERVED*", C.teal, C.paleTeal, "Prose → editable tolerance table; the buyer confirms every value. *Needs a Gemini key; off in expo mode."],
    ["Shape completion", "PROTOTYPE", C.amber, C.paleAmber, "LaS-Comp run and studied offline; no host that serves suppliers has it configured."],
    ["Report narrative", "TEMPLATE", C.slate, C.tint, "A fixed template explains the verdict and reason codes; no generated text."],
  ];
  rows.forEach(([name, st, col, pale, desc], i) => {
    const y = 1.95 + i * 0.64;
    rect(s, X0, y, CW, 0.56, i % 2 ? C.tint : C.white, { line: C.line });
    T(s, name, { x: X0 + 0.25, y, w: 3.1, h: 0.56, fontFace: HEAD, fontSize: 16, bold: true, color: C.navy, valign: "middle" });
    chip(s, X0 + 3.45, y + 0.13, st, pale, col, 1.35);
    T(s, desc, { x: X0 + 5.05, y, w: CW - 5.2, h: 0.56, fontSize: 13.5, color: C.ink, valign: "middle" });
  });
  rect(s, X0, 5.9, CW, 0.7, C.deep);
  T(s, "No model decides Pass or Fail: geometry, tolerance and uncertainty do.",
    { x: X0, y: 5.9, w: CW, h: 0.7, fontFace: HEAD, fontSize: 19, bold: true, color: C.white, align: "center", valign: "middle" });
}

// ── 9 · inspection ───────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 9, eyebrow: "08 / Inspection", title: "Four outcomes, not a forced yes or no",
    sub: "The CAD is aligned without resizing; only observed, eligible surface is compared.",
    presenter: TEAM.Yashi,
    builtBy: "Mamadou I-02, I-03, I-10, I-14 · Tabeen I-04, I-05, I-18 · Yashi I-06–I-09, I-13, I-15–I-17",
    notes:
      "YASHI (about 50 s). First we align the buyer's CAD with the mesh: candidate poses, then robust ICP, and the scale stays fixed. If two poses fit about equally well, if the part lies on a different face from its CAD, or if the fitted CAD floats off the board, we flag it and answer Rescan rather than guess. " +
      "Then we measure signed deviation on observed surface only. Each reading has an uncertainty, never smaller than a calibrated floor: 0.86 mm for top-face readings, 5.278 mm for everything else. Any reading beyond the tolerance plus 0.70 times that uncertainty is a Fail. " +
      "Pass needs every reading inside the tolerance with an uncertainty small enough — at most the tolerance divided by 0.70 — at least one region that counts, a clean pose, and clean photo checks; a missing or flagged photo check turns a Pass into Rescan, never into a Fail. Rescan means the evidence is weak or ambiguous. Unverifiable is decided at intake: the tolerance asked for is tighter than the method can check.",
  });
  const outs = [
    ["PASS", C.teal, C.paleTeal, "Every reading within tolerance with small enough uncertainty, a region counts, and the pose and photo checks are clean."],
    ["FAIL", C.red, C.paleRed, "An observed reading exceeds the tolerance by more than the uncertainty allowance."],
    ["RESCAN", C.amber, C.paleAmber, "Evidence is weak, missing or ambiguous — including an uncertain CAD pose."],
    ["UNVERIFIABLE", C.blue, C.paleBlue, "A critical tolerance is tighter than the method can check; decided when the order is created."],
  ];
  outs.forEach(([h, col, pale, b], i) => {
    const x = X0 + (i % 2) * (CW / 2 + 0.1), y = 1.95 + Math.floor(i / 2) * 1.32;
    rect(s, x, y, CW / 2 - 0.1, 1.2, pale);
    rect(s, x, y, 0.08, 1.2, col);
    T(s, h, { x: x + 0.3, y: y + 0.14, w: 4, h: 0.4, fontFace: HEAD, fontSize: 20, bold: true, color: col });
    T(s, b, { x: x + 0.3, y: y + 0.56, w: CW / 2 - 0.6, h: 0.6, fontSize: 14, color: C.ink });
  });
  rect(s, X0, 4.65, CW, 0.82, C.deep);
  const sub = (t) => ({ text: t, options: { subscript: true } });
  T(s, [
    { text: "σ" }, sub("eff"), { text: " = max(σ, σ" }, sub("floor"), { text: ")" },
    { text: "      Fail if |d| > T + 0.70 σ" }, sub("eff"),
    { text: "      Pass needs |d| ≤ T and σ" }, sub("eff"), { text: " ≤ T / 0.70" },
  ], { x: X0, y: 4.65, w: CW, h: 0.82, fontFace: NUM, fontSize: 19, bold: true, color: C.white, align: "center", valign: "middle" });
  T(s, "d = signed deviation · T = buyer tolerance · σ = per-vertex uncertainty · σ_floor = 0.86 mm for top-face readings, 5.278 mm for the rest · 0.70 = calibrated multiplier (G-07)",
    { x: X0, y: 5.55, w: CW, h: 0.3, fontSize: 11.5, color: C.slate, align: "center" });
  T(s, [
    { text: "Pose guards → Rescan:  ", options: { bold: true, color: C.teal } },
    { text: "two poses fit about equally well (I-05, I-13) · the part lies on a different face from its CAD (I-16) · the fitted CAD leaves the board (I-18)", options: { color: C.ink } },
  ], { x: X0, y: 6.0, w: CW, h: 0.6, fontSize: 13 });
}

// ── 10 · results ─────────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 10, eyebrow: "09 / Results", title: "What the measurements actually support",
    sub: "Against calipers, on the board reference. Small samples: these are floors we use, not guarantees.",
    presenter: TEAM.Yashi,
    builtBy: "Yashi G-04, G-07, G-13, R-43 · Mamadou R-37 · Tabeen R-36, G-05, G-09",
    notes:
      `YASHI (about 1 min). Heights are good: the 95th-percentile error against calipers is ${F.ACCURACY.height.p95Mm} mm over ${F.ACCURACY.height.n} comparisons. ` +
      `Edge lengths in the board plane are much worse: ${F.ACCURACY.edge.p95Shown} mm over ${F.ACCURACY.edge.n} comparisons. With samples this small the p95 is simply the largest error, so these are provisional floors, not guarantees. ` +
      "The verdict uses them directly as floors, and the intake check uses 0.70 times the edge floor. G-13 re-checked both on the meshes of ten parts and kept them. " +
      `Speed: ${F.LATENCY.m2Range} from Finish to a measured model on three iPhone sessions, with the M2 Max laptop as the server. ` +
      "And the planted defect: the served run gave Rescan for both the control and the 4 mm shifted-hole part at every spec that passed intake. On the re-shot part, with the ambiguity flag set aside, the two still got the same verdicts — Rescan at a critical 3.7 mm, Fail at a non-critical 0.5 mm. So we cannot claim we detect a 4 mm hole shift, and the plan's ladder was cut to that one rung. Now Mamadou.",
  });
  card(s, X0, 1.95, 6.0, 4.65);
  T(s, "95TH-PERCENTILE ABSOLUTE ERROR VS CALIPERS", { x: X0 + 0.3, y: 2.1, w: 5.5, h: 0.28, fontSize: 11, bold: true, color: C.teal, charSpacing: 1.2 });
  const bars = [
    [`Height (n = ${F.ACCURACY.height.n})`, F.ACCURACY.height.p95Mm, `${F.ACCURACY.height.p95Mm} mm`, C.teal, "out of the board plane"],
    [`Edge length (n = ${F.ACCURACY.edge.n})`, F.ACCURACY.edge.p95Mm, `${F.ACCURACY.edge.p95Shown} mm`, C.blue, "in the board plane"],
  ];
  const maxW = 3.9, scale = maxW / 6;
  bars.forEach(([l, v, lab, col, note], i) => {
    const y = 2.65 + i * 1.35;
    T(s, l, { x: X0 + 0.3, y, w: 3.5, h: 0.32, fontSize: 15, bold: true, color: C.navy });
    T(s, note, { x: X0 + 3.4, y, w: 2.3, h: 0.32, fontSize: 12, color: C.slate, align: "right" });
    rect(s, X0 + 0.3, y + 0.42, maxW, 0.42, C.tint);
    rect(s, X0 + 0.3, y + 0.42, v * scale, 0.42, col);
    T(s, lab, { x: X0 + 0.4 + maxW, y: y + 0.36, w: 1.3, h: 0.52, fontFace: NUM, fontSize: 20, bold: true, color: C.navy, valign: "middle" });
  });
  T(s, `The verdict uses these as its floors. Intake marks an order Unverifiable if a critical hole or edge tolerance is below 0.70 × 5.278 = ${F.ACCURACY.inPlaneThresholdMm} mm. G-13 re-checked both floors on the meshes of ten parts and kept them.`,
    { x: X0 + 0.3, y: 5.45, w: 5.4, h: 0.95, fontSize: 12.5, color: C.slate });
  rect(s, 6.95, 1.95, 5.78, 2.2, C.paleTeal);
  T(s, F.LATENCY.m2Range, { x: 7.25, y: 2.1, w: 5.2, h: 0.85, fontFace: NUM, fontSize: 40, bold: true, color: C.teal });
  T(s, "Finish → measured model: three iPhone sessions with the M2 Max laptop as the server (R-36 pre-check).",
    { x: 7.25, y: 3.0, w: 5.2, h: 0.95, fontSize: 15, color: C.ink });
  rect(s, 6.95, 4.35, 5.78, 2.25, C.paleAmber);
  T(s, "4 mm hole shift: not separated", { x: 7.25, y: 4.5, w: 5.3, h: 0.5, fontFace: HEAD, fontSize: 22, bold: true, color: C.amber });
  T(s, "Served run: both parts Rescan at every spec past intake (#407). Re-shot analysis: the same verdicts as the control — Rescan at a critical 3.7 mm, Fail at a non-critical 0.5 mm (#421). No defect-detection claim.",
    { x: 7.25, y: 5.02, w: 5.3, h: 1.5, fontSize: 14, color: C.ink });
}

// ── 11 · buyer intake ────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 11, eyebrow: "10 / Buyer workflow", title: "Check the specification before asking for photos",
    sub: "When the order is created, the service compares each critical tolerance with what the method has been shown to measure.",
    presenter: TEAM.Mamadou,
    builtBy: "Mamadou C-16, C-17, R-34, I-10 · Yashi A-03, I-09",
    notes:
      "MAMADOU (about 50 s). The buyer side. The buyer uploads the CAD, types or parses the tolerances — the Gemini parser proposes rows, the buyer confirms — and marks which features are critical. " +
      `When the order is created, before any photo exists, the service compares each critical tolerance with our measured floors. A critical edge of 1.0 mm is below the in-plane threshold, 0.70 × 5.278 = ${F.ACCURACY.inPlaneThresholdMm} mm, so the order is Unverifiable from that moment, and every session on it reports Unverifiable. ` +
      "One honest gap: at the freeze the buyer page doesn't display that result yet — it appears in the report — so the supplier could still capture. Showing it on the buyer page is the next step. " +
      "A tolerance above the threshold lets the order proceed; it does not promise a Pass. Then the buyer gets an order code, a capture link and a printable board sheet with the code and a QR code. This example is the implemented arithmetic, not a live run.",
  });
  card(s, X0, 1.95, 6.0, 4.65);
  T(s, "THE BUYER’S STEPS", { x: X0 + 0.35, y: 2.15, w: 5, h: 0.28, fontSize: 11, bold: true, color: C.teal, charSpacing: 1.5 });
  const steps = [
    "Upload the CAD of the part (STL, OBJ or GLB).",
    "Enter tolerances, or let the parser propose them from prose; confirm critical features.",
    "The service checks every critical tolerance against the measured capability.",
    "Get an order code, a capture link and a printable board sheet with a QR code.",
  ];
  steps.forEach((t, i) => {
    const y = 2.6 + i * 0.95;
    T(s, String(i + 1).padStart(2, "0"), { x: X0 + 0.35, y, w: 0.7, h: 0.5, fontFace: NUM, fontSize: 22, bold: true, color: C.teal });
    T(s, t, { x: X0 + 1.1, y: y + 0.02, w: 4.65, h: 0.85, fontSize: 15, color: C.ink });
  });
  rect(s, 6.95, 1.95, 5.78, 4.65, C.deep);
  T(s, "WORKED EXAMPLE", { x: 7.3, y: 2.15, w: 5, h: 0.28, fontSize: 11, bold: true, color: C.mint, charSpacing: 1.5 });
  T(s, "Critical edge tolerance: 1.0 mm", { x: 7.3, y: 2.55, w: 5.2, h: 0.5, fontFace: HEAD, fontSize: 22, bold: true, color: C.white });
  T(s, `Threshold for critical holes and edges = 0.70 × 5.278 mm = ${F.ACCURACY.inPlaneThresholdMm} mm`, { x: 7.3, y: 3.15, w: 5.2, h: 0.7, fontFace: NUM, fontSize: 16, color: "C7E6E4" });
  T(s, "1.0 mm < 3.69 mm: the method cannot check it.", { x: 7.3, y: 3.9, w: 5.2, h: 0.4, fontSize: 15, color: C.white });
  rect(s, 7.3, 4.55, 5.1, 0.7, C.paleAmber);
  T(s, "UNVERIFIABLE  ·  when the order is created", { x: 7.3, y: 4.55, w: 5.1, h: 0.7, fontSize: 16, bold: true, color: C.amber, align: "center", valign: "middle" });
  T(s, "At the freeze the result appears in the report; the buyer page does not show it yet. A tolerance above the threshold lets the order proceed; it does not promise a Pass.", { x: 7.3, y: 5.4, w: 5.1, h: 1.0, fontSize: 12, color: "B6CAD6" });
}

// ── 12 · report ──────────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 12, eyebrow: "11 / Product output", title: "The report is where the buyer decides",
    sub: "A real report from the hosted service: verdict, reasons, regions, evidence and the heatmap.",
    presenter: TEAM.Mamadou,
    builtBy: "Mamadou C-14, C-15 · Yashi I-06, I-07, A-09 · Tabeen C-29",
    notes:
      "MAMADOU (about 45 s). This is a real report exported from the hosted service on December 3 — not a mock-up. " +
      "It starts with the verdict and what to do. The critical-regions table shows each region, whether it was observed, its deviation, and whether it counts toward the verdict: here the outer edges, observed, 0.29 mm, counted. " +
      "Then the orientation check, the reference used, dimensional status, the observed fraction — 88.9% — and scale agreement, which was not checked in this run. " +
      "The heatmap underneath is signed deviation; its scale is the largest measured deviation, not a tolerance. A Pass covers only the submitted specification and the surface that was seen.",
  });
  card(s, X0, 1.95, 5.1, 4.65);
  s.addImage({ path: img("final/report-pass-dec3.png"), x: X0 + 0.95, y: 2.05, w: 3.2, h: 4.23 });
  T(s, "Real condition report, PDF export, Dec 3 (session id removed).", { x: X0 + 0.15, y: 6.3, w: 4.8, h: 0.25, fontSize: 10, italic: true, color: C.slate, align: "center" });
  T(s, "RECORDED IPHONE SESSION ON THE HOSTED SERVICE", { x: 6.0, y: 2.0, w: 6.7, h: 0.28, fontSize: 11, bold: true, color: C.teal, charSpacing: 1.2 });
  const kv = [
    ["Pass", "verdict for the submitted specification"],
    ["0.29 mm", "deviation on the outer edges — observed, counts toward the verdict"],
    ["88.9%", "observed fraction of the mesh’s surface area"],
  ];
  kv.forEach(([big, txt], i) => {
    const y = 2.45 + i * 0.95;
    T(s, big, { x: 6.0, y, w: 2.3, h: 0.75, fontFace: NUM, fontSize: 30, bold: true, color: i === 0 ? C.teal : C.navy, valign: "middle" });
    T(s, txt, { x: 8.35, y, w: 4.35, h: 0.75, fontSize: 14, color: C.ink, valign: "middle" });
  });
  T(s, "Metric · ChArUco board · orientation not ambiguous · scale agreement not checked",
    { x: 6.0, y: 5.3, w: 6.7, h: 0.3, fontSize: 12.5, color: C.slate });
  rect(s, 6.0, 5.75, 6.73, 0.85, C.paleTeal);
  T(s, "Every row says whether it counts toward the verdict. Grey means not measured. The heatmap’s scale is the largest measured deviation, not a tolerance.",
    { x: 6.2, y: 5.75, w: 6.4, h: 0.85, fontSize: 13, color: C.ink, valign: "middle" });
}

// ── 13 · device tests ────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 13, eyebrow: "12 / Testing on real phones", title: "Real phones completed the hosted workflow",
    sub: "Supervised sessions on Dec 3 against the AWS deployment: end-to-end operation, not a device accuracy comparison.",
    presenter: TEAM.Mamadou,
    builtBy: "Mamadou C-21, C-23, A-15 · Yashi C-18 · Yashi + Tabeen C-13 · Tabeen R-36",
    notes:
      "MAMADOU (about 45 s). On December 3 three of us ran the full workflow on our own phones against the hosted AWS service: two iPhones in Safari and a Galaxy A15 in Chrome. " +
      "All three finished automatically after 13 accepted photos, reconstructed with the board's metric scale, and produced a report. One Pass and two Fails — but these were different sessions, not the same part under the same conditions, so this is not a device comparison. " +
      `On Android the reconstruction stage took ${F.LATENCY.androidRecon}; the result disappeared after switching apps and was recovered from the report URL; its Finish used the model_error fallback. ` +
      `Separately, the A-15 acceptance run on an iPhone finished automatically with the Gemini agent, ${F.A15.frames} frames and ${F.A15.observed} observed, without falling back.`,
  });
  const colW = [3.15, 2.25, 1.05, 1.3, 1.45, 1.6, 1.3];
  const hdr = ["Phone (tester)", "OS · browser", "Photos", "Observed", "Outer edge", "Recon. stage", "Verdict"]
    .map((t) => ({ text: t, options: { bold: true, color: C.white, fill: { color: C.deep } } }));
  const rows = F.DEVICES.map((d) => [
    { text: d.device, options: { bold: true, color: C.navy } },
    { text: d.os, options: { color: C.slate } },
    { text: String(d.frames) }, { text: d.observed }, { text: d.edge }, { text: d.recon },
    { text: d.verdict, options: { bold: true, color: d.verdict === "Pass" ? C.teal : C.red } },
  ]);
  s.addTable([hdr, ...rows], {
    x: X0, y: 1.95, w: colW.reduce((a, b) => a + b, 0), colW, rowH: 0.5,
    fontFace: BODY, fontSize: 14, color: C.ink, valign: "middle", margin: [0, 0.12, 0, 0.12],
    border: { type: "solid", pt: 0.75, color: C.line }, fill: { color: C.white },
  });
  T(s, "Phone models as reported. Different sessions, parts and conditions: not a matched comparison. “Outer edge” is the reported deviation; scale agreement was not checked under the expo policy; observed fraction is not accuracy.",
    { x: X0, y: 4.02, w: CW, h: 0.45, fontSize: 11, italic: true, color: C.slate });
  const boxes = [
    ["Android", C.teal, C.paleTeal, `Reconstruction stage ${F.LATENCY.androidRecon}. Result lost after an app switch, recovered from the report URL. Finish used the model_error fallback.`],
    ["Agent (A-15)", C.amber, C.paleAmber, `Separate iPhone acceptance run: ${F.A15.frames} photos, ${F.A15.observed} observed, automatic Finish by the Gemini agent with no fallback.`],
  ];
  boxes.forEach(([h, col, pale, b], i) => {
    const x = X0 + i * (CW / 2 + 0.1);
    rect(s, x, 4.6, CW / 2 - 0.1, 1.95, pale);
    T(s, h, { x: x + 0.3, y: 4.75, w: 5, h: 0.45, fontFace: HEAD, fontSize: 20, bold: true, color: col });
    T(s, b, { x: x + 0.3, y: 5.25, w: CW / 2 - 0.7, h: 1.2, fontSize: 14, color: C.ink });
  });
}

// ── 14 · limitations ─────────────────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 14, eyebrow: "13 / Limits", title: "What doesn’t work yet — stated, not hidden",
    sub: `Status at the code freeze (${F.BOUNDARY.date}). Each item has a record in the repository.`,
    presenter: TEAM.Mamadou,
    builtBy: "Findings from every member’s stories, reviews and open issues",
    notes:
      "MAMADOU (about 1 min). What does not work yet. The 4 mm planted defect was not separated from its control, the ladder was cut to that one rung, and the 8 mm bump was not printed by the freeze, so we report no detection rate. " +
      "In-plane accuracy is several millimetres, so we are a coarse screen. Thin walls fall below the fusion grid, and board surface near the part can still contaminate readings. " +
      "We never ran a controlled test of agent-guided against deterministic capture, and the informal usability run was cut. The sheet and card reference tiers were cut; only the printed board is supported. " +
      "Shape completion is not served, and the narrative is a template. The integration points I3 and I4 and the recorded backup demo were not completed by the freeze. Next we would fix measurement quality first, then hole and edge features, then capture recovery.",
  });
  const items = [
    ["Defect detection", "4 mm hole shift not separated from its control; one rung only (D-069), 8 mm bump not printed (X-03 blocked)."],
    ["In-plane accuracy", "Edge-length p95 is 5.28 mm: coarse screening only."],
    ["Thin walls, board skin", "1.1 mm walls fall below the fusion grid; board surface near the part can bias readings (#292)."],
    ["Size check", "The CAD free-scale check can flag a correct part (#456); edge fits can be off (#405)."],
    ["Agent vs. deterministic", "No controlled comparison; the informal usability run was cut."],
    ["Reference tiers", "Sheet and card tiers cut (D-083): the printed board only."],
    ["Completion, narrative", "Shape completion not served (D-058, D-072); narrative is a template (D-082)."],
    ["Integration and backup", "I3, I4 and the recorded backup demo (X-03–X-05) not done at the freeze."],
  ];
  const cw2 = (CW - 0.25) / 2;
  items.forEach(([h, b], i) => {
    const x = X0 + (i % 2) * (cw2 + 0.25), y = 1.95 + Math.floor(i / 2) * 0.93;
    card(s, x, y, cw2, 0.82, { accent: C.amber });
    T(s, h, { x: x + 0.25, y: y + 0.08, w: cw2 - 0.4, h: 0.3, fontSize: 14, bold: true, color: C.navy });
    T(s, b, { x: x + 0.25, y: y + 0.39, w: cw2 - 0.4, h: 0.42, fontSize: 12, color: C.slate });
  });
  rect(s, X0, 5.75, CW, 0.85, C.paleTeal);
  T(s, [
    { text: "Next  ", options: { bold: true, color: C.teal } },
    { text: "1  measurement quality on more independent parts   ·   2  hole and edge features, a full defect ladder   ·   3  capture recovery and reproducible deployment   ·   4  a controlled agent study", options: { color: C.ink } },
  ], { x: X0 + 0.3, y: 5.75, w: CW - 0.6, h: 0.85, fontSize: 13.5, valign: "middle" });
}

// ── 15 · team, demo, references ─────────────────────────────────────────────
{
  const s = pres.addSlide();
  frame(s, {
    n: 15, eyebrow: "14 / Team and demo", title: "Who built what — and the live demo",
    sub: "Credit follows the owner of each merged story (stories/README.md).",
    presenter: "All three",
    builtBy: "Story owners as recorded in the story index at the freeze",
    notes:
      "MAMADOU (about 30 s), then the live demo (see the runbook). Each of us owned distinct parts, recorded story by story in the repository. " +
      "Mamadou: the reconstruction endpoint, viewer and report, buyer page, order store and board sheet, the served capture agent, AWS hosting and the Android test. " +
      "Yashi: the core reconstruction, provenance and uncertainty, deviation, verdict and intake, the agent and parser, and the calibration of the floors. " +
      "Tabeen: board detection, registration, the physical parts and photo sets, the completion prototype, the capture viewfinder and the demo host. " +
      "Now the demo: a real order on the buyer page, a guided capture on the phone, and the model and the report. If the check before the talk failed, or the live run fails, we say so and open a saved report from a real session.",
  });
  const people = [
    [TEAM.Mamadou, ["Reconstruction endpoint, calibration, σ report (R-03, R-14, R-19)", "Viewer, heatmap, report page (C-11, C-12, C-14, C-15)", "Buyer page, order store, board sheet (C-16, C-17, R-34)", "Served agent, AWS hosting, Android (A-15, C-21, C-23)"]],
    [TEAM.Yashi, ["Core reconstruction and fusion (R-01, R-04, R-06–R-08)", "Provenance and uncertainty (R-09, R-10)", "Deviation, verdict, intake, pose (I-06–I-09, I-13, I-15–I-17)", "Agent, parser, calibration (A-03, A-06–A-09, G-04, G-07, G-13)"]],
    [TEAM.Tabeen, ["Board detection, latency, container (R-02, R-13, R-15)", "Registration and pose guards (I-04, I-05, I-18)", "Parts, calipers, photo sets (G-05, G-06, G-08, G-09, G-11, G-15)", "Completion prototype, capture UI (A-04, A-05, A-12, C-26–C-29)"]],
  ];
  const pw = 2.85;
  people.forEach(([name, lines], i) => {
    const x = X0 + i * (pw + 0.15);
    card(s, x, 1.95, pw, 3.6, { accent: C.teal });
    T(s, name, { x: x + 0.25, y: 2.05, w: pw - 0.35, h: 0.45, fontFace: HEAD, fontSize: 17, bold: true, color: C.teal });
    T(s, lines.map((t, j) => ({ text: t, options: { breakLine: j < lines.length - 1, paraSpaceAfter: 7 } })),
      { x: x + 0.25, y: 2.55, w: pw - 0.4, h: 2.9, fontSize: 12.5, color: C.ink, lineSpacingMultiple: 1.0 });
  });
  rect(s, 9.65, 1.95, 3.08, 3.6, C.deep);
  T(s, "LIVE DEMO", { x: 9.9, y: 2.1, w: 2.7, h: 0.28, fontSize: 11, bold: true, color: C.mint, charSpacing: 1.5 });
  T(s, "Buyer → phone → model → report", { x: 9.9, y: 2.45, w: 2.65, h: 0.85, fontFace: HEAD, fontSize: 18, bold: true, color: C.white });
  T(s, "1  A real order on the buyer page\n2  Guided capture on the phone\n3  The model and the report",
    { x: 9.9, y: 3.35, w: 2.7, h: 1.3, fontSize: 12, color: "C7E6E4", paraSpaceAfter: 4 });
  T(s, "Live only after a check session passes on this network; otherwise a saved real report, labelled as saved.", { x: 9.9, y: 4.6, w: 2.7, h: 0.85, fontSize: 11, italic: true, color: "B6CAD6" });
  T(s, "REFERENCES", { x: X0, y: 5.72, w: 3, h: 0.25, fontSize: 10, bold: true, color: C.teal, charSpacing: 1.5 });
  T(s, "Wang et al., VGGT: Visual Geometry Grounded Transformer, CVPR 2025 · Garrido-Jurado et al., fiducial markers, Pattern Recognition 2014 · " +
    "Curless & Levoy, volumetric range-image fusion, SIGGRAPH 1996 · Umeyama, least-squares similarity transform, IEEE TPAMI 1991 · " +
    `Project records: proposal, story index, decisions log, progress log at ${F.BOUNDARY.commit} (${F.COURSE.repo}). Full list: final report.`,
    { x: X0, y: 6.0, w: CW, h: 0.8, fontSize: 10, color: C.slate, lineSpacingMultiple: 1.05 });
}

pres.writeFile({ fileName: OUT }).then((f) => console.log(`wrote ${f}`));
