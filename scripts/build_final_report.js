// ProofShape — CS595 final report (P-38), as a Word document.
//
//   node scripts/build_final_report.js [out.docx] [--ids private-ids.json]
//
// Revised from @mbj1994's first draft (2026-12-07). Every figure is checked against a record in
// the repository, and the evaluation is organised around the proposal's §12 plan, as P-38 asks.
// The evidence boundary is main at the M7 code freeze, 20097b9 (final_facts.js).
//
// Student IDs are never committed: this repository is public. The committed copy lists names and
// GitHub handles. For the submitted copy, pass --ids with the same untracked file the expo poster
// uses (P-40), mapping each member's full name to an ID; a file that misses a member is refused.
//
// The contents page takes its page numbers from submissions/assets/final/report-pages.json, which
// scripts/final_report_pages.py writes from a LibreOffice PDF of this document. Without that file
// the contents list has no page numbers. Re-run it after any change that moves a heading.

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType,
  ShadingType, AlignmentType, HeadingLevel, LevelFormat, Footer, Header, PageNumber, TabStopType,
  BorderStyle, PageBreak, VerticalAlign, LeaderType,
} = require("docx");
const F = require("./final_facts");

// Arguments: at most one output path, and `--ids <file>`. Anything else is refused, so a mistyped
// flag can never turn the IDs file into the output path and overwrite it.
const fail = (message) => {
  console.error(message);
  process.exit(2);
};
const DEFAULT_OUT = path.join(__dirname, "..", "submissions", "final-report.docx");
let idsPath = null;
const positional = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === "--ids") {
    idsPath = process.argv[++i];
    if (!idsPath || idsPath.startsWith("-")) fail("--ids needs a file");
  } else if (a.startsWith("-")) {
    fail(`unknown option ${a}; usage: build_final_report.js [out.docx] [--ids <file>, with an out.docx outside the repository]`);
  } else {
    positional.push(a);
  }
}
if (positional.length > 1) fail(`expected at most one output path, got ${positional.length}`);
const OUT = path.resolve(positional[0] || DEFAULT_OUT);
// The repository is public: a copy with student IDs must never be written inside it.
if (idsPath && (positional.length === 0 || OUT.startsWith(path.resolve(__dirname, "..") + path.sep))) {
  fail("--ids needs an explicit output path outside the repository: the IDs must never be committed");
}
const IDS = idsPath ? JSON.parse(fs.readFileSync(idsPath, "utf8")) : null;
if (IDS) {
  const missing = F.TEAM.filter((m) => !IDS[m.name]).map((m) => m.name);
  if (missing.length) {
    console.error(`--ids file has no student ID for: ${missing.join(", ")}`);
    process.exit(1);
  }
}

const ASSETS = path.join(__dirname, "..", "submissions", "assets");
const PAGES_JSON = path.join(ASSETS, "final", "report-pages.json");
const PAGES = fs.existsSync(PAGES_JSON) ? JSON.parse(fs.readFileSync(PAGES_JSON, "utf8")) : {};

const INK = "182C38", NAVY = "142C40", MUTED = "52687B", TEAL = "087D78", TINT = "EEF3F6",
  RULE = "D6E2E9", PALE_TEAL = "E3F3F0", AMBER = "B06A1E", PALE_AMBER = "FBF0E0";
const BODY_FONT = "Arial", HEAD_FONT = "Georgia";
const CONTENT_W_IN = 6.5;
const DXA = (inches) => Math.round(inches * 1440);

// ── inline markup: **bold** and *italic* ───────────────────────────────────
function runs(text, base = {}) {
  const out = [];
  for (const part of String(text).split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g)) {
    if (!part) continue;
    if (part.startsWith("**")) out.push(new TextRun({ text: part.slice(2, -2), bold: true, ...base }));
    else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) out.push(new TextRun({ text: part.slice(1, -1), italics: true, ...base }));
    else out.push(new TextRun({ text: part, ...base }));
  }
  return out;
}

function imageSize(file) {
  const buf = fs.readFileSync(file);
  if (buf[0] === 0x89) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error("cannot size " + file);
}

// ── content model ───────────────────────────────────────────────────────────
// {fig:key} and {tab:key} become "Figure N" / "Table N" in order of appearance.
const DOC = [];
const H1 = (num, title, credit, evidence, opts = {}) => DOC.push({ type: "h1", num, title, credit, evidence, newPage: opts.newPage !== false });
const H2 = (title) => DOC.push({ type: "h2", title });
const P = (text) => DOC.push({ type: "p", text });
const BULLETS = (items) => DOC.push({ type: "bullets", items });
const FIGURE = (key, file, width, caption) => DOC.push({ type: "fig", key, file, width, caption });
const TABLE = (key, caption, widths, header, rows, opts = {}) => DOC.push({ type: "table", key, caption, widths, header, rows, ...opts });
const CALLOUT = (label, text, tone = "teal") => DOC.push({ type: "callout", label, text, tone });
const BREAK = () => DOC.push({ type: "break" });

const A = F.ACCURACY, L = F.LATENCY;

// ── Executive summary ───────────────────────────────────────────────────────
DOC.push({ type: "summary-start" });
P("ProofShape addresses a practical gap: a buyer often receives a photograph of a manufactured part before it ships, but a photograph cannot show whether the part meets its dimensions. We built a browser-based workflow in which the buyer supplies a reference CAD file and tolerances, and the supplier photographs the part with a phone while it sits on a printed reference board. The service reconstructs a three-dimensional model in millimetres, aligns the buyer’s CAD with it without resizing it, measures only the surface the cameras actually saw, and returns one of four outcomes: Pass, Fail, Rescan or Unverifiable.");
P("The project puts evidence ahead of appearance. Every vertex of the model is labelled as observed or not, and carries an uncertainty that is never smaller than a floor calibrated against calipers. Surface the cameras did not see can never pass or fail a part. When an order is created, an intake check marks it Unverifiable if a critical tolerance is tighter than the method has been shown to measure. The result is a coarse screening tool, not a replacement for a coordinate measuring machine.");
P(`All parts of the workflow were built, merged and run on real phones. On December 3, three team members completed the hosted workflow on two iPhones and an Android phone. Generative AI supervises sampled capture photos, a served capture agent can guide and finish a session, and a parser turns a prose specification into an editable tolerance table. Shape completion was built and studied but is not served, because unseen surface must never be measured. The evidence boundary for every result is ${F.BOUNDARY.label}. {tab:keyresults} summarises the key results.`);
TABLE("keyresults", "Key results at the code freeze. Each has its record and its qualification in Section 13.", [1.5, 5.0],
  ["Result", "What it is, and what it is not"],
  [
    [`${A.height.p95Mm} mm`, `95th-percentile absolute height error against calipers, n = ${A.height.n} (G-04). Used as the out-of-plane uncertainty floor.`],
    [`${A.edge.p95Mm} mm`, `95th-percentile absolute in-plane edge-length error, n = ${A.edge.n} (R-37). Used as the in-plane floor; this is why ProofShape is a coarse screen.`],
    [L.m2Range, "Finish to measured model, three iPhone sessions with the M2 Max laptop as the server (R-36 pre-check)."],
    ["3 phones", "Two iPhones and one Android phone completed the hosted workflow on Dec 3 (C-21, C-23). End-to-end operation, not a device accuracy comparison."],
    ["4 mm hole shift", "Not separated from its control part in either the served run or the follow-up analysis (#407, #421). No defect-detection claim is made."],
  ], { size: 18 });
P("The core workflow works, and it makes its limits visible. What it does not yet do is detect a fine planted defect, measure in-plane dimensions to better than several millimetres, or show that agent-guided capture beats the deterministic policy, which was never compared. Section 14 lists every recorded limit and cut.");

// ── 1 Introduction ──────────────────────────────────────────────────────────
H1("1", "Introduction", "All three members (proposal, P-01)", "[1], [2] P-01, [3]");
H2("1.1 The dimensional evidence gap");
P("A buyer who receives a product photograph cannot recover the part’s dimensions from it. Perspective, the camera’s position, the lens and the missing scale reference all let a part that looks right be several millimetres off. Finding out after delivery costs a second shipment, rework or another inspection. ProofShape asks whether an ordinary phone and a printed reference can produce enough dimensional evidence for a limited, honest decision before the part ships.");
H2("1.2 Objectives");
BULLETS([
  "**An end-to-end order and capture flow** that needs no scanner and no app install: a buyer page, a supplier capture page in the phone’s browser, and a service behind a frozen interface contract.",
  "**A model in real millimetres** that distinguishes surface the cameras saw from surface they did not.",
  "**A report** that says whether the measured, observed geometry meets the buyer’s specification, asks for a rescan when the evidence is weak, and marks as Unverifiable a specification the method cannot check.",
  "**Generative AI where it helps an operator,** without ever letting a model decide a dimension.",
]);
H2("1.3 Scope and the evidence boundary");
P("The target is rigid, hand-sized, opaque parts. The printed ChArUco board is the only supported reference; the sheet and card tiers in the proposal were cut (D-083). The project does not certify precision metrology, inspect hidden internal geometry or decide from inferred surfaces. Failed runs are kept in the record rather than dropped.");
P(`Every figure in this report comes from a record in the repository: a story’s completion record, a decision, a merged pull request or an issue [2]–[5]. The boundary is ${F.BOUNDARY.label}; nothing that landed later is used. A workflow that runs end to end is reported separately from measured accuracy, because a session that produces a report says nothing about how accurate that report is.`);
CALLOUT("Design principle", "A visually complete reconstruction must never be confused with measured evidence. A decision may use only observed, eligible geometry, under the stated tolerance and uncertainty rules (D-005).");

// ── 2 System overview ───────────────────────────────────────────────────────
H1("2", "System overview", "Tabeen Raoof (interface contract F-03); Mamadou Jallow (endpoint R-14, order store R-34); Yashi Dalwala (deviation and verdict I-06, I-07)", "[2] F-03, R-14, R-34, C-13–C-17, I-06–I-10; [3]", { newPage: false });
FIGURE("workflow", "final/fig-workflow.png", 6.5, "The workflow, from the buyer’s CAD to the report. Arrows show information moving between the two web pages and the service.");
P("{fig:workflow} shows the whole workflow. The buyer uploads a reference CAD and a specification of features and tolerances. The order store keeps them, assigns an order code and returns a capture link. The supplier opens the link on a phone, places the part on the printed board and walks around it, and the phone uploads only the photos that pass its quality gate, with gyroscope readings. When the session finishes, the service predicts depth and camera positions, fixes the scale from the board, fuses a mesh, aligns the CAD with it at fixed scale, measures the observed surface and returns a verdict with its reasons.");
H2("2.1 Separation of responsibilities");
P("The web pages handle permissions, guidance, the 3D viewer and the report. The service owns order validation, frame intake, reconstruction, stored results and the verdict. The two sides meet only through an OpenAPI contract with examples and contract tests (F-03), changed only with both other members’ approval at a sprint boundary (D-031). One of those tests fails if an unobserved region is ever marked as counting toward a verdict. The served GLB model carries per-vertex provenance as vertex colour and the signed deviation as an extra attribute (D-062), so the viewer and the report read the same evidence the verdict used.");
H2("2.2 Where it runs");
P("The service ran in two places. An Apple M2 Max laptop runs it locally and is the demo host (R-36). For real-device testing from outside the lab, a single existing NVIDIA T4 instance on AWS ran supervised, time-boxed windows (C-21, D-072). Each window had a fresh usage ledger capped at 12 session attempts, 4 admitted sessions and 30 photos per session, an automatic stop, and a verified rollback afterwards. The capture pages are built by CI and published on GitHub Pages; outside an authorized window they are rebuilt to fail closed, so they cannot start paid work. A web page that loads is therefore not evidence that a GPU service is running.");

// ── 3 Ground truth ──────────────────────────────────────────────────────────
H1("3", "Physical reference and ground truth", "Tabeen Raoof (G-01, G-05, G-06, G-08, G-09, G-11, G-15); Yashi Dalwala (G-02, G-03); Mamadou Jallow and Tabeen Raoof (F-06)", "[2] F-06, G-01–G-15; [3] §3; [16]; D-034, D-069", { newPage: false });
FIGURE("board", "2026-10-16/fig_photo_s05.jpg", 4.2, "Part s-05 on the printed ChArUco board, one of the golden capture photos (F-06).");
P(`The printed board ({fig:board}) gives every photo a known geometry. It is a ChArUco pattern [16] of ${F.BOARD.cols} × ${F.BOARD.rows} squares, each ${F.BOARD.squareMm} mm, with ${F.BOARD.markerMm} mm markers from the 5×5 dictionary, so the pattern is ${F.BOARD.widthMm} × ${F.BOARD.heightMm} mm (D-034). It must be printed at 100% scale; the printed board was checked with calipers (G-06). Placing the part near the centre leaves corners visible around it in every view.`);
H2("3.1 Independent physical truth");
P("We designed and 3D-printed our own parts so that their real dimensions could be measured independently of the reconstruction. Each was measured with calipers, because a printed part differs from its nominal CAD and comparing a reconstruction only with the CAD would mix printing error with measurement error. The specimen batch (G-02, G-03) and the golden set (F-06, G-06) were photographed as fixed image sets (G-08), so every change to the pipeline is re-measured on the same photos. Ten calipered parts carry the accuracy study (Section 13.3).");
P("Two further sets test the decisions rather than the dimensions. A control part and a copy with one hole shifted 4 mm test defect separation (G-05, G-09). A robustness set holds a glossy part, a dark part, a thin-walled tray, a photo of a screen and a wrong part (G-11). The photographs live in team-controlled storage outside git, with location data stripped (G-14); the repository holds manifests, methods, story records and test code.");

// ── 4 Buyer workflow ────────────────────────────────────────────────────────
H1("4", "Buyer order and intake check", "Mamadou Jallow (C-16, C-17, R-34, I-10); Yashi Dalwala (A-03, I-09)", "[2] C-16, C-17, R-34, I-09, I-10; [3] §4; D-074, D-079", { newPage: false });
FIGURE("buyer", "final/buyer-page-order.png", 4.5, "The buyer page as built at the code freeze, with one critical edge at 5.0 mm and the order created: its code, the CAD’s size, the supplier capture link and the sheet to print. Three parts of one page; the dashed lines mark where the AI-assist field and the assumptions, placement and reference fields are left out. Screenshot of a local run against the contract stub, the test service the web pages are developed against, so the order code comes from the stub.");
H2("4.1 From specification to a capture link");
P("The buyer page takes a reference CAD as STL, OBJ or GLB (I-02, I-11) and a specification of at least one feature, each with a positive tolerance in millimetres, marked critical or not. The buyer can type the table or let the parser propose rows from prose (A-03); every proposed value is shown for the buyer to confirm, never silently accepted. An order without a CAD is allowed, but it can only produce a model: its report carries the reason code no_cad_uploaded and no inspection verdict.");
P("The order store (R-34) keeps the CAD and specification and returns a server-generated order code. The supplier’s capture link carries that code, so the session is bound to the right reference part. The buyer also gets a printable sheet (C-17, D-074): a landscape A4 page with the exact calibration board embedded at 1:1, the order code in text, a 52 mm QR code that encodes only the order code, a “Board +X” orientation arrow and the instruction to print at 100% scale. The capture page does not read the QR code. Fitting the sheet to the page would distort the board, so the print scale matters more than the paper size.");
P("{fig:buyer} shows the buyer page with an order created. The warning at the top was written before the intake check existed and was not updated by the freeze: the service now checks critical tolerances when the order is created (Section 4.2), but this page does not show the result.");
H2("4.2 The intake check");
P(`When the order is created, before any photo exists, the service compares each critical tolerance with what the method has been shown to measure (I-09, I-10). For critical holes and edges, the threshold is 0.70 × ${A.edge.p95Mm} mm = ${A.inPlaneThresholdMm} mm: the calibrated multiplier times the in-plane floor (Section 13.3). A face or overall-size feature has no known measurement axis, so I-09 refuses to check it; if it is critical and its tolerance is below the same ${A.inPlaneThresholdMm} mm, I-10 makes the whole order Unverifiable. A non-critical feature below its threshold is flagged but never makes the order Unverifiable (D-079). {tab:intake} works through four cases.`);
P("An Unverifiable order keeps that verdict, declared at intake, and every session on it reports Unverifiable without waiting for reconstruction. At the freeze, however, nothing shows it to the buyer before a capture: the buyer page does not display it and the supplier can still capture, so the verdict first appears in the condition report. Showing the result on the buyer page and stopping the capture is the step that would save the cost of a capture that cannot answer the question (Section 14).");
TABLE("intake", "Worked intake examples, using the implemented rule. These are worked arithmetic, not new live runs.", [2.2, 4.3],
  ["Requirement", "Outcome"],
  [
    ["Critical edge, 1.0 mm", `Below ${A.inPlaneThresholdMm} mm: the order is Unverifiable from the moment it is created, and every session on it reports Unverifiable.`],
    ["Critical edge, 5.0 mm", "Above the threshold: the order proceeds. This does not promise a Pass."],
    ["Non-critical edge, 1.0 mm", "Flagged at intake; the order still proceeds."],
    ["No reference CAD", "Model only: reason code no_cad_uploaded, no inspection verdict."],
  ]);

// ── 5 Capture ───────────────────────────────────────────────────────────────
H1("5", "Supplier capture and guidance", "Yashi Dalwala (C-03–C-07, C-09); Tabeen Raoof (C-01, C-02, C-08, C-24, C-26–C-29); Mamadou Jallow (C-20, C-22, C-25, A-15)", "[2] C-05–C-29; [3] §5; D-084", { newPage: false });
FIGURE("capture", "final/fig-capture-flow.png", 6.5, "The capture sequence. An accepted photo is not a guarantee that every surface was seen.");
P("{fig:capture} summarises the sequence. The supplier opens the capture link in Safari or Chrome; nothing is installed. Start asks for camera and motion permission, and the order code binds the session to the buyer’s CAD. The supplier places the part on the board and walks around it. The capture uses frames from the browser’s camera stream, not full-resolution photographs, and they carry no lens metadata, so the service calibrates the camera from the board itself (R-03).");
H2("5.1 The quality gate and the orbit");
P("Every frame passes a gate on the phone before it is uploaded (C-06, C-25). A frame is rejected if it is blurred (variance of the Laplacian below 200, a threshold checked against real motion-blurred frames), badly exposed (more than 5% of pixels clipped) or a near-duplicate of an accepted frame (within 2° by the gyroscope and visually almost identical). A rejected frame gets a plain message and no place in the orbit.");
P("A fixed orbit of 13 positions gives a repeatable baseline: eight around the part at 45° elevation, four at 70° and one straight down (C-20). These angles are starting assumptions, not measured optima. An arrow and an on-target indicator lead the supplier between positions (C-07, C-26), and the counter moves only when the server accepts a frame. Auto-capture, which takes the photo when the phone is on target, is optional and off by default (C-27). The capture survives a dropped network or a backgrounded page with a plain message (C-24).");
FIGURE("phone", "final/capture-page-phone.png", 4.3, "The supplier capture page at phone size: the order code from the link and Start (left), then the viewfinder with the shutter, the first instruction and the coverage counter (right). Screenshots of a local run in a desktop browser at 390 × 844 points against the contract stub, with a golden capture photo of part s-05 fed in as the camera; on a phone the viewfinder shows the live camera.");
P("{fig:phone} shows the page before and after Start. The order code arrives filled in from the link; once the camera starts, the viewfinder carries the shutter, the instruction for the next photo and how many of the 13 positions are covered. The Finish button stays available throughout.");
H2("5.2 AI guidance and Finish");
P("Gemini checks sampled frames for problems such as poor lighting, an obstruction, a screen or the wrong part (A-01, A-14). It samples frame 0, every fifth frame and the final frame, not every frame, so a problem in an unsampled frame can reach reconstruction. Its tip is shown in the viewfinder after the check finishes (A-11, C-28), which may be after the next photo. The served capture agent (A-15) calls typed tools to choose guidance and can finish the session when the deterministic coverage rules allow it; if the model errors, times out or loops, the deterministic policy carries on (A-08). Manual Finish always works.");

// ── 6 Reconstruction ────────────────────────────────────────────────────────
H1("6", "Metric reconstruction", "Yashi Dalwala (R-01, R-04, R-05, R-30, R-38, R-44); Tabeen Raoof (R-02, R-20, R-22, R-41); Mamadou Jallow (R-03, R-11, R-12, R-42); Mamadou Jallow and Tabeen Raoof (R-23)", "[2] R-01–R-44; [7]–[10], [16], [18]; D-009", { newPage: false });
FIGURE("scene", "expo/hero-scene.png", 2.9, "A real reconstruction of part s-04 from 29 phone photos: the estimated camera positions above the part on the board.");
H2("6.1 Learned geometry");
P("The served reconstruction uses VGGT [7], a learned model that predicts depth and camera parameters from the whole set of accepted photos at once (R-01). Every image is resized to 518 px wide before it reaches the model. VGGT’s output has a consistent shape but arbitrary units, so on its own it cannot establish physical size. MASt3R [8] and COLMAP [9] were integrated behind a configuration flag as alternatives (R-11, R-12, D-009); VGGT is the one served. {fig:scene} shows a real result: the camera positions VGGT estimated for 29 photos of part s-04, above the reconstructed part and the board.");
H2("6.2 Board calibration and metric alignment");
P(`The board’s corners have known positions in millimetres. In each photo the service detects them with OpenCV’s ChArUco detector [16], [18], estimates the camera intrinsics and the board pose (R-02, R-03), finds the matching points in the reconstruction and fits a similarity transform, X_metric = s R X + t, where s is a scale, R a rotation and t a translation [10]. This is what turns model units into millimetres (R-04). Every later step keeps this scale: CAD alignment moves and turns the part but never resizes it.`);
P("Getting the scale right took several rounds. Early real runs read 4–9% small; R-22 traced the cause, and R-23 anchored the scale on the board in the scene rather than on the model’s own geometry. R-38 added per-frame outlier rejection, so one bad photo cannot spoil the fit, and R-30 re-anchors each photo to the board before fusion. R-44 extends that re-anchoring sideways as well; it is built and tested but off by default in the served configuration. A poor board fit gives an explicit error or a Rescan, never an invented scale. The scale-agreement check, which compares the reconstruction with the CAD’s own size, runs on the service (R-05, R-41, R-42), but its warning can flag a correct part (#456) and it is not checked under the expo policy.");

// ── 7 Mesh ──────────────────────────────────────────────────────────────────
H1("7", "Segmentation, fusion and the mesh", "Yashi Dalwala (R-06–R-08, R-18, R-26, R-33, R-35, R-40, R-43); Tabeen Raoof (R-17, R-21); Mamadou Jallow (R-27, R-31, R-39)", "[2] R-06–R-43; [11]–[13], [20]; #246, #292", { newPage: false });
H2("7.1 Remove what should not be measured");
P("The reconstruction contains more than the part: the board, the table and stray points. Segmentation keeps the part by working in board coordinates with a height clearance above the measured board surface (R-06, R-21, R-26). The clearance scales with the local uncertainty rather than being a fixed cut (R-35). Board surface that survives the cut can still contaminate the model and inflate the observed fraction (#292), so segmentation is treated as a measurement-quality problem, not a cosmetic one.");
H2("7.2 Fuse the views into a surface");
P("Depth from the accepted views is fused into a truncated signed distance volume [11] (R-07), weighted by VGGT’s own confidence (R-20), and a mesh is extracted with marching cubes [12], [20]. Wall surfaces needed explicit handling to fill the volume (R-33). Mesh cleanup always terminates and returns a manifold mesh (R-08, R-40), with a Poisson fallback [13] for hard cases (R-27); that fallback can exit successfully without writing a mesh, which is still open (#246).");
P("Corrections did not all improve every reading. R-43 measured how much edge length the fusion grid loses and tested a finer grid. A thin wall can disappear below the grid entirely (Section 13.5). We record these trade-offs rather than describe each correction as an improvement.");
CALLOUT("Why this matters", "A smooth mesh can still be dimensionally wrong. Cleaning, fusion and alignment must never turn unsupported surface into a measurement.");

// ── 8 Provenance ────────────────────────────────────────────────────────────
H1("8", "Provenance, uncertainty and the 3D viewer", "Yashi Dalwala (R-09, R-10); Mamadou Jallow (R-19, R-25, C-10–C-12, C-14); Tabeen Raoof (R-24); Yashi Dalwala (C-19)", "[2] R-09, R-10, R-24, R-25, C-11–C-14; [3] §8; [17], [19]; D-005, D-062", { newPage: false });
P("Every vertex carries a provenance label (R-09). Observed means enough cameras saw it, facing them, within an uncertainty window (R-24, R-25); a camera whose view is blocked by the mesh itself does not count, which is checked by casting rays with Open3D [17]. Unobserved means there is no reliable evidence. Inferred is reserved for shape completion, which is not served. Unknown means no provenance was recorded. Only Observed vertices can be measured; the other three can never count toward Pass or Fail (D-005).");
P("The observed fraction is the share of the mesh’s surface area labelled Observed. It is not a confidence level, not the share of the real part that was reconstructed correctly, and not an accuracy score. Each vertex also carries an uncertainty σ (R-10; its distribution on the golden set is R-19’s); the verdict uses it, but never below a calibrated floor (Section 10). {fig:viewer} shows the provenance colouring on a phone in the recorded Android session.");
FIGURE("viewer", "final/android-viewer-dec3.png", 1.9, "A genuine phone screenshot from the recorded Android session: provenance colouring, observed fraction 0.839. The interface is an earlier build than the final one, and the download link was not tested in that session.");
P("The viewer, drawn with three.js [19], has two colourings that answer different questions (C-12, C-14). Provenance answers “was this surface seen?”. Deviation answers “how far is it from the CAD?”: blue is missing material, red is extra, near-white is close, and grey was not measured. The deviation scale is the largest measured deviation, not the tolerance, and neither colouring is a verdict. {fig:heatmap} shows the deviation colouring on part s-04.");
FIGURE("heatmap", "expo/heatmap-closeup.png", 4.2, "Signed deviation from the CAD on a real reconstruction of part s-04, on a ±4 mm scale (blue missing, red extra, grey not measured).");

// ── 9 Registration ──────────────────────────────────────────────────────────
H1("9", "CAD registration and deviation", "Mamadou Jallow (I-02, I-03, I-14); Tabeen Raoof (I-04, I-05, I-18); Yashi Dalwala (I-06, I-11, I-13, I-15–I-17)", "[2] I-02–I-18; D-073, D-086; #461", { newPage: false });
H2("9.1 Aligning the CAD without resizing it");
P("The service loads the buyer’s CAD and generates candidate poses for it on the board (I-03), refines each with robust point-to-plane ICP with a Tukey loss (I-04), and keeps the scale fixed throughout: a resized CAD could hide exactly the dimensional error the buyer is asking about. Symmetric or partly seen parts can fit more than one pose, so the service judges the candidates and flags a pose it cannot defend.");
BULLETS([
  "**Ambiguity (I-05, I-13).** If the runner-up pose fits about as well as the best one, judged by coverage rather than fit error alone, the result is flagged ambiguous.",
  "**Pose judging (I-15).** The choice holds when the model contains surface that is not the part, such as leftover board.",
  "**Handedness (I-16).** A part lying on a different face from its CAD is flagged, not measured as a mirror image.",
  "**Board contact (I-18).** A fitted CAD that floats off the board, which could hide a part that is too tall, is flagged with its own reason code.",
]);
P("A flagged pose sends every feature to Rescan. The guards were added because each of these failures was found in a real or synthetic run, and each can only turn a verdict into Rescan.");
H2("9.2 Deviation as measured evidence");
P("After alignment, the signed distance from each observed vertex to the CAD surface is computed (I-06). Near the edge of the CAD’s footprint, base flare from reconstruction can look like part of the part and fail a good part; I-14 stops measuring vertices outside the outline and serves them as unmeasured, and G-13 later set a 2 mm margin (D-086), so an outward wall error of up to 2 mm can be measured and can fail a part, while anything beyond 2 mm outside the outline stays unmeasured.");
P("Alignment and surface quality interact, and I-17 records two known limits (#461). On g05_02, I-15’s support cut moves the wall’s 95th-percentile error from 3.019 to 3.439 mm without changing any verdict across the tolerances swept. On s-05, the Tukey cost prefers the wrong pose on the base model, a problem that predates I-15; R-44’s re-anchoring fixes it but is off by default, and a registration fix was not attempted under the freeze.");

// ── 10 Verdict ──────────────────────────────────────────────────────────────
H1("10", "Verdict logic", "Yashi Dalwala (I-07, I-08, I-09, G-07); Mamadou Jallow (I-10); Yashi Dalwala and Mamadou Jallow (calibration review)", "[2] I-07–I-10; D-073, D-077, D-078, D-079, D-084, D-086", { newPage: false });
P(`The verdict compares each observed vertex’s signed deviation d with the buyer’s tolerance T, allowing for its uncertainty (I-07). To stop a very small σ from claiming precision the method does not have, it uses an effective uncertainty σ_eff = max(σ, σ_floor). There are two floors: the top 10% of observed vertices by height form the out-of-plane pool, floored at ${A.height.p95Mm} mm, and every other vertex is in the in-plane pool, floored at ${A.edge.p95Mm} mm (D-073, D-078). The multiplier k = 0.70 comes from G-07’s calibration (Section 13.3).`);
BULLETS([
  "**Fail:** any vertex, in either pool, with |d| > T + 0.70 × σ_eff.",
  "**Pass:** every vertex has |d| ≤ T and σ_eff ≤ T / 0.70; at least one region counts toward the verdict; there is observed data; the pose is neither ambiguous nor failed; and no sampled photo was flagged or left unchecked (D-084).",
  "**Rescan:** anything else, including weak evidence, an ambiguous or failed pose, and a Pass lowered by the photo checks. The photo checks can lower a Pass to Rescan; they can never create or remove a Fail.",
  "**Unverifiable:** decided at intake, when a critical tolerance is below the threshold (Section 4.2).",
]);
TABLE("verdicts", "The four outcomes and what the buyer should do.", [1.2, 3.0, 2.3],
  ["Verdict", "Meaning", "Recommended action"],
  [
    ["Pass", "Measured, observed evidence supports the specification under the rules above.", "Proceed, for this specification and the surface that was seen."],
    ["Fail", "An observed region is out of specification beyond its uncertainty.", "Investigate the region named in the report."],
    ["Rescan", "The evidence is weak, missing or ambiguous.", "Capture again, or use another method."],
    ["Unverifiable", "A critical tolerance is tighter than the method can check.", "Use a higher-precision method."],
  ]);
P("{tab:verdicts} gives each outcome’s meaning and the action it recommends. Unobserved, Inferred and Unknown surface can never count (I-08). An order with no CAD does not get a fifth verdict; its report simply has no inspection verdict. These floors and thresholds are provisional, measured on small samples, and the multiplier was calibrated on heights only (Section 13.3).");

// ── 11 AI ───────────────────────────────────────────────────────────────────
H1("11", "Generative AI components", "Mamadou Jallow (A-01, A-14, A-15, C-22); Yashi Dalwala (A-02, A-03, A-06–A-09, A-13); Tabeen Raoof (A-04, A-05, A-10–A-12)", "[2] A-01–A-15; D-017, D-057, D-058, D-072, D-082, D-084; [14], [15]", { newPage: false });
P("AI is used at distinct stages, and the report is precise about which are served. VGGT is the learned geometry backbone (Section 6). Gemini supervises capture and reads specifications. No model measures a dimension or decides a verdict. {tab:ai} lists each component’s state at the freeze.");
TABLE("ai", `AI components at the code freeze (${F.BOUNDARY.date}).`, [1.6, 1.1, 3.8],
  ["Component", "State", "What it does, and its boundary"],
  [
    ["Gemini frame checks (A-01, A-02, A-14)", "Served", "Checks frame 0, every fifth frame and the final frame against frame 0 for lighting, obstruction, a screen or the wrong part. A flag or an unchecked frame lowers a Pass to Rescan (D-084); it never creates a Fail."],
    ["Capture agent (A-06–A-08, A-13, A-15)", "Served", "A tool-calling loop over typed capture tools chooses guidance and can finish the session; the deterministic policy takes over on a model error, timeout or loop."],
    ["Specification parser (A-03)", "Served, with a key", "Turns prose into an editable feature table that the buyer confirms. Needs a Gemini key, and is deliberately off in the expo’s public mode."],
    ["Shape completion (A-04, A-05, A-10, A-12)", "Prototype", "LaS-Comp [15] was chosen (D-057), run and studied offline with a disagreement map, but no host that serves suppliers has it configured (D-058, D-072). Completed surface would be labelled Inferred and never measured."],
    ["Report narrative (A-09)", "Template", "A fixed template explains the verdict and its reason codes; no generated text reaches the report (D-082)."],
  ], { size: 17 });
H2("11.1 What was demonstrated");
P(`A-15’s acceptance run on an iPhone completed with ${F.A15.frames} accepted photos, ${F.A15.observed} observed and an automatic Finish by the Gemini agent with no fallback. The phone downloaded the model ${L.a15Total} after the last upload; the reported stages totalled ${L.a15Stages}, of which reconstruction was ${L.a15Recon}. This shows the agent working in a live session. It does not show that agent-guided capture is better than the deterministic policy: that comparison, planned in sprint S6, was not run.`);
H2("11.2 The generative-AI share");
P("The course asks for roughly a third of the project to be generative AI (D-017). Whether the reconstruction backbone counts toward that share is open question O-001: with it, the planned share is 33.0%; without it, 24.9%. No answer from the instructor is recorded, so the question remains open at the time of writing.");

// ── 12 Report ───────────────────────────────────────────────────────────────
H1("12", "The condition report", "Mamadou Jallow (C-15); Yashi Dalwala (I-07, A-09); Tabeen Raoof (C-29)", "[2] C-14, C-15, C-29, I-07; [3] §8", { newPage: false });
FIGURE("report", "final/report-pass-dec3.png", 3.4, "A real condition report exported to PDF from the hosted service on Dec 3, 2026 (UTC), with the session identifier removed: Pass, outer edges 0.29 mm, 88.9% observed.");
P("The report ({fig:report}) is the buyer’s decision interface (C-15). It opens with the verdict and what to do, then lists each critical region with its provenance, its deviation and whether it counts toward the verdict. It then shows the orientation check, the reference used, the dimensional status, the observed fraction and the scale-agreement result, which reads “not checked” when the check did not run. The heatmap follows, with its scale stated as the largest measured deviation, not a tolerance. Reason codes appear in plain language, and an unknown code is shown as it is rather than hidden. The report prints to PDF (C-15) and reads on a phone (C-29).");
P("A Pass covers only the submitted specification and the surface that was seen. It does not certify every feature of the part.");

// ── 13 Evaluation ───────────────────────────────────────────────────────────
H1("13", "Evaluation", "Yashi Dalwala (G-04, G-07, G-13, R-43); Mamadou Jallow (R-37, C-21, C-23); Tabeen Raoof (G-05, G-09, G-11, G-15, R-36, P-41, P-42)", "[1] §12; [2]; [4]; #407, #421");
H2("13.1 Method");
P("The proposal’s evaluation plan (§12) has six parts: acceptance per reference tier on each phone, dimensional accuracy, planted defects, robustness, guided versus unguided capture, and latency. We kept three kinds of evidence apart: unit tests on known inputs, measurements against independent physical truth, and end-to-end sessions on real phones. A passing unit test cannot stand in for physical validation, and a completed session establishes integration, not precision. Comparisons were included only where the feature could be matched without ambiguity, and a failed calibration or pose is reported with its reason, not averaged in. {tab:plan} maps each part of the plan to the evidence at the freeze.");
TABLE("plan", "The proposal’s evaluation plan against the evidence at the code freeze.", [1.5, 2.6, 2.4],
  ["Plan item", "Evidence at the freeze", "Reading"],
  [
    ["Acceptance per tier, per phone", "Hosted sessions on two iPhones and one Android phone; board tier only (C-18, C-21, C-23)", "Board tier exercised on both platforms; sheet and card tiers cut (D-083)"],
    ["Dimensional accuracy", "Calipered heights and edge lengths; floors re-checked on ten parts (G-04, R-37, G-07, G-13)", "Provisional floors from small samples"],
    ["Planted defects", "Control and 4 mm hole shift (G-05, G-09, #407, #421)", "Not separated; one rung only (D-069)"],
    ["Robustness", "Glossy, dark, thin, screen photo, wrong part (G-11)", "Mixed; thin walls fail; VLM catches the controls"],
    ["Guided vs. unguided", "Agent served and run live (A-15); no comparison", "Not measured; usability run cut"],
    ["Latency", "M2 Max pre-check, A-15 run, hosted Dec 3 runs (R-36, A-15, C-21)", "Different hosts and stages; not a benchmark"],
  ], { size: 17 });

H2("13.2 Acceptance on real phones");
P("On December 3, three team members ran the full hosted workflow on their own phones against the AWS deployment, under the supervised-window rules of Section 2.2 (C-21, C-23). All three finished automatically after 13 accepted photos, produced a metric model scaled by the board, rendered it in the viewer and exported a report. {tab:devices} lists the three sessions.");
TABLE("devices", "Hosted sessions, Dec 3, 2026. Phone models and OS versions as reported by each tester.", [1.65, 1.2, 0.6, 0.8, 0.85, 0.8, 0.6],
  ["Phone (tester)", "OS · browser", "Photos", "Observed", "Outer edge", "Recon. stage", "Verdict"],
  F.DEVICES.map((d) => [d.device, d.os, String(d.frames), d.observed, d.edge, d.recon, d.verdict]), { size: 16 });
P("These sessions show the workflow running on both mobile platforms. They are not a device comparison: the parts and conditions were not matched, the observed fraction is not accuracy, and scale agreement was not checked under the expo policy. On Android, the Finish used the model_error fallback, so it does not show a clean agent run there; the result disappeared after an app switch and was recovered from the report’s URL (#483); and the PDF export lacked the rendered heatmap (#484). The GLB download was not tested on a phone, and the Android session’s network was not shown to be independent of the laptop’s. {fig:android} is the Android session’s exported report.");
FIGURE("android", "final/report-android-dec3.png", 4.6, "The Android session’s real report export, Dec 3, 2026 (UTC), session identifier removed: Fail, outer edges 9.34 mm, with the reasons high sigma, deviation out of spec and inadequate lighting at frame 5.");

H2("13.3 Dimensional accuracy");
FIGURE("accuracy", "final/fig-accuracy-bars.png", 5.2, `95th-percentile absolute error against calipers on the board reference. The in-plane value is ${A.edge.p95Mm} mm, shown rounded.`);
TABLE("accuracy", "Accuracy against calipers, board reference tier.", [1.4, 1.3, 1.6, 2.2],
  ["Dimension", "Comparisons", "Signed mean error", "95th-percentile |error|"],
  [
    ["Height", String(A.height.n), `${A.height.meanMm} mm`, `${A.height.p95Mm} mm (G-04)`],
    ["Edge length", String(A.edge.n), `${A.edge.meanMm} mm`, `${A.edge.p95Mm} mm (R-37)`],
  ]);
P("{fig:accuracy} and {tab:accuracy} compare the two dimensions: in-plane edge lengths err about six times more than heights. The first ground-truth analysis had to be revised after review showed that its edge convention and registration made the in-plane figures unreliable. G-04 was narrowed to a height-only floor, measured on five of six specimens (one excluded), and R-37 introduced a corner-to-corner edge measurement and repeated the in-plane comparisons. Both 95th percentiles are nearest-rank, so with five and eleven comparisons each one equals the largest error observed. They are provisional floors for the board tier, not worst-case guarantees.");
P(`G-07 asked whether σ predicts the real error, and calibrated the multiplier against the total error, including whole-part offsets, after finding that per-vertex scatter alone hides a systematic offset; the scatter-only estimate of 0.243 was rejected. Its estimate was ${A.kMeasured}, rounded to 0.70 (D-077), from 1,494 top-face vertex pairs across eight specimens. Two caveats follow. The multiplier was calibrated on heights only but is applied to the in-plane pool as well. And the floors were measured on raw point clouds, while the verdict reads fused-mesh vertices; G-13 re-checked both floors on the fused meshes of ten parts and kept them, and changed the outline margin from 0 to 2 mm.`);

H2("13.4 Planted defects");
P("The proposal planned defects at several sizes. D-069 cut that to a single rung, a 4 mm hole shift: “The test now has a single rung, a 4 mm hole shift, so it can’t show a smallest detectable defect or test missing and excess material on a real print. The report states that limit instead of implying a ladder.” An 8 mm top-face bump was added on Nov 21 (G-12), but it was not printed by the freeze, and the integration test X-03 stayed blocked.");
P(`The served dry run (#407) returned Rescan for both the control and the shifted part at every specification that passed intake, because both poses were flagged ambiguous; the critical 0.5 mm tolerance tried on the shifted part was Unverifiable at intake. That run had no Gemini key, which under D-084 would by itself lower any Pass to Rescan, so X-03 has to be run with the key. That part had been photographed upside down, so it was re-shot (#421). On the re-shot part, under I-14’s board-flare exclusion and with only the ambiguity flag set aside, the two parts still got the same verdicts: Rescan at a critical 3.7 mm, Fail at a non-critical 0.5 mm. G-13’s tolerance sweep agrees: both first Pass at 5.5 mm. The control’s Fail comes from its bridged hole and wall flare, so it is not a detection either.`);
CALLOUT("Result", "The 4 mm hole shift was not separated from its control. This is a negative result for this one rung, not a claim that every 4 mm defect is undetectable, and no detection rate, sensitivity or specificity is reported.", "amber");

H2("13.5 Robustness");
TABLE("robust", "The robustness set (G-11).", [2.4, 4.1],
  ["Case", "Recorded result"], F.ROBUSTNESS);
P("{tab:robust} lists the five cases, and they show distinct failure mechanisms. A glossy finish read within the floor here; a dark one read short. A wall thinner than the fusion grid disappears, and the tray’s registration failed for a reason that was not found. Every solid pentagon in the set flagged as orientation-ambiguous, so none could reach a Pass, and no verdict was run because the set had no specification. The VLM caught the screen and wrong-part controls, but those were single stills checked against frame 0, not frames inside a capture, and the thin tray passed the visual checks before failing registration. The VLM cannot know whether a mesh will register, and it samples frames, so an anomaly in an unsampled frame can reach reconstruction.");

H2("13.6 Guided versus unguided capture");
P("The proposal planned a comparison of guided and unguided capture, and sprint S6 planned a comparison of the agent with the deterministic policy. Neither was run. The informal usability run was cut to fund the completion model (sprint plan, S6). We therefore make no claim that guidance, or the agent, improves the result.");

H2("13.7 Latency");
TABLE("latency", "Recorded timings. They come from different hosts and measure different spans.", [2.6, 1.3, 2.6],
  ["Run", "Time", "What is measured"],
  [
    ["Three iPhone sessions, M2 Max (R-36)", L.m2Range, "Finish → measured model (42, 31 and 51 s)"],
    ["A-15 agent run, iPhone", L.a15Total, "Last upload → model downloaded"],
    ["A-15 reported stages", `${L.a15Stages} / ${L.a15Recon}`, "All stages / reconstruction"],
    ["Hosted runs, Dec 3", "21.75–67.63 s", "Reconstruction stage only"],
  ]);
P("{tab:latency} lists the recorded timings. Reconstruction dominates. The M2 Max figures come from a home pre-check with 23, 15 and 15 accepted photos, not from the room rehearsal R-36 still owes. Because hosts, photo counts and the spans measured all differ, none of these supports a speed comparison.");

// ── 14 Limitations ──────────────────────────────────────────────────────────
H1("14", "Limitations, cuts and known issues", "All three members, from their own stories and reviews", "[2]; [4] D-058, D-065, D-069, D-072, D-082, D-083; issues");
P("P-38 requires every recorded limit and cut to be declared here rather than left to be found. {tab:limits} lists the limits and cuts, and {tab:issues} the open issues.");
TABLE("limits", "Recorded limits and cuts at the code freeze.", [1.7, 4.8],
  ["Limit or cut", "What it means"],
  [
    ["Reference tiers (D-083)", "Only the printed ChArUco board is supported. The sheet and card tiers were cut outside the plan’s own cut order, and their σ_floor story (G-10) was cut with them."],
    ["Planted defects (D-069)", "One rung, a 4 mm hole shift, not separated from its control (Section 13.4). The 8 mm bump (G-12) was not printed and X-03 stayed blocked."],
    ["Android (D-065)", "C-23 ran: a Galaxy A15 completed the hosted workflow, with a fallback Finish, a lost result after an app switch (#483) and no heatmap in the PDF (#484)."],
    ["Intake on the buyer page", "The service marks an order Unverifiable when it is created, but the buyer page does not show that and still warns that tolerances are not checked; the supplier can capture anyway, and the result first appears in the report (Section 4.2)."],
    ["Report narrative (D-082)", "Template only; no generated text."],
    ["Shape completion (D-058, D-072)", "Built and studied, but no host that serves suppliers has it configured; nothing Inferred is ever measured."],
    ["Capture agent (D-017)", "Served by A-15 and run live; never compared with the deterministic policy (Section 13.6)."],
    ["Usability run", "The informal usability run was cut to fund the completion model."],
    ["Integration points", "X-03 (I3), X-04 (I4) and X-05 (the recorded backup demo) were blocked at the freeze; R-36’s room rehearsal was still owed."],
    ["Calibration", "Small samples; the multiplier was fitted on heights only; in-plane error is several millimetres."],
  ], { size: 17 });
TABLE("issues", "Open issues recorded as known limitations.", [0.6, 5.9],
  ["Issue", "Known limitation"],
  [
    ["#292", "Board skin can stay Observed after the height cut (seen on s-02)."],
    ["#405", "The size check’s edge ratios shift between tool versions and frame sets, with some impossible edge lengths."],
    ["#456", "The CAD free-scale residual is not yet reliable enough to trust its warning."],
    ["#461", "I-17’s limits: g05_02’s wall regression from the support cut, and s-05’s pose from the Tukey cost."],
    ["#246", "The Poisson fallback can exit successfully without writing a mesh."],
    ["#200", "The bootstrap accepts Python 3.11+, but the pinned Open3D has no wheel for Python 3.12+."],
    ["#107", "On Lightning, the maximum-runtime setting did not stop a deployment, which ran about 28.5 h against a 4 h limit; hosting moved to guarded AWS windows."],
    ["#483, #484", "Android: result lost after an app switch; heatmap missing from the PDF export."],
  ], { size: 17 });

// ── 15 Team ─────────────────────────────────────────────────────────────────
H1("15", "Team process and individual contributions", "All three members", "[2] story index; [4], [5]; D-020, D-021, D-037, D-038");
P("Work was planned as stories, each with acceptance criteria, tests and a completion record, in one shared backlog (D-020). One person claims and owns each story, on the main branch before work starts (D-037), and a different member reviews it (D-021). The main branch is protected: CI must pass, a change needs an approval, and a new commit dismisses earlier approvals. The decision log records why each design choice was made, and the progress log records what happened. Credit in this report follows the owner of each merged story in the story index, not role labels. {tab:team} lists each member’s delivered work.");
TABLE("team", "Each member’s main delivered work, by story. Shared stories are credited to both owners.", [1.45, 5.05],
  ["Member", "Delivered work (story IDs)"],
  [
    ["Mamadou Jallow\n@mbj1994", "Camera intrinsics, reconstruction endpoint, σ report (R-03, R-14, R-19); MASt3R and COLMAP backbones (R-11, R-12); mesh cleanup fallback, macOS fix, size check (R-27, R-31, R-37, R-39); order store and scale-check service (R-34, R-42); viewer, provenance colouring, heatmap, report page (C-10–C-12, C-14, C-15); buyer page and board sheet (C-16, C-17); orbit maths, conversation view, blur threshold (C-20, C-22, C-25); CAD loading, registration, Unverifiable path, base flare (I-02, I-03, I-10, I-14); VLM supervision and the served agent (A-01, A-14, A-15); AWS hosting and the Android test (C-21, C-23); GPU workspace (F-05)."],
    ["Yashi Dalwala\n@dalwalyk", "VGGT runner, metric alignment, scale check (R-01, R-04, R-05); segmentation, fusion, mesh cleanup (R-06–R-08, R-18, R-26, R-33, R-35, R-40, R-43); provenance and uncertainty (R-09, R-10); portrait intrinsics and validation errors (R-28, R-29); re-anchoring and outlier rejection (R-30, R-38, R-44); known-size validation (R-16); deviation, verdict, unobserved rule, intake (I-06–I-09); OBJ loading, generator tests (I-11, I-12); pose ambiguity, judging, handedness, I-17 (I-13, I-15–I-17); VLM veto, parser, agent tools, loop, policy, narrative, model pin (A-02, A-03, A-06–A-09, A-13); capture pages (C-03–C-07, C-09, C-18, C-19); specimens, calipers, floors, reliability (G-02–G-04, G-07, G-13); repository, CI, environment (F-02, F-04, F-07); integration points I1, I2 (X-01, X-02)."],
    ["Tabeen Raoof\n@TabeenRaoof", "Board detection, latency, container (R-02, R-13, R-15); segmentation checks, confidence, scale investigation (R-17, R-20–R-22, R-24); scale ratio (R-41); robust ICP, ambiguity, board-contact guard (I-04, I-05, I-18); printer, parts, calipers, photo sets, robustness, app captures (G-01, G-05, G-06, G-08, G-09, G-11, G-15); completion prototype and VLM hint (A-04, A-05, A-10–A-12); upload page, permissions, next view, interruptions, viewfinder, auto-capture, caption, phone report (C-01, C-02, C-08, C-24, C-26–C-29); repository, branch protection, interface contract (F-01, F-03); demo host (R-36, claimed); accuracy reviews and planning (P-41, P-42 and others)."],
    ["Shared", "Proposal (P-01, all three); golden capture set and board-anchored scale (F-06, R-23: Mamadou and Tabeen); real-phone connection (C-13: Yashi and Tabeen); backbone depth-error spike (R-32: Mamadou and Tabeen); midterm report (P-21, all three)."],
  ], { size: 16 });
P("Each member fact-checked their own sections before submission, and both other members review the pull request that adds this report.");

// ── 16 Conclusion ───────────────────────────────────────────────────────────
H1("16", "Conclusion and future work", "All three members", "[1]–[6]", { newPage: false });
P("ProofShape shows that a browser-based phone capture can be connected end to end to metric reconstruction, CAD comparison and an interpretable dimensional report. The prototype has a buyer order with an intake check, guided supplier capture with AI supervision, a metric model with visible provenance, uncertainty-aware verdicts and a printable report, and it ran on real iOS and Android phones. Calibration produced explicit, if provisional, floors, which let the service mark a requirement the method cannot check as Unverifiable when the order is created, before any photo exists.");
P("The most important result is not that a part passed or that a mesh looks complete. It is that the system makes its evidence and its limits visible. The planted 4 mm shift was not separated, thin walls break reconstruction, and in-plane error is several millimetres. Those findings confine ProofShape to coarse screening and explain why precision inspection still needs an instrument made for it. AI assists capture and specification entry; it never turns an unseen surface into a measured fact.");
H2("16.1 What we would do next");
BULLETS([
  "**Measurement quality first:** re-measure the floors and the multiplier on more independent parts, in-plane as well as in height, and close the board-skin and edge-fit issues (#292, #405).",
  "**Feature-specific inspection:** measure holes and edges directly, and run a real defect ladder of several sizes and directions, with repeated, blinded trials.",
  "**Robust capture and deployment:** show the intake result on the buyer page and stop a capture that cannot answer, recover completed results on Android, verify the GLB download, and make hosting reproducible with an independent stop.",
  "**A controlled study of guidance:** compare the agent, the deterministic policy and unguided capture before expanding the AI.",
]);

// ── references ──────────────────────────────────────────────────────────────
const REFS = [
  "ProofShape team, “ProofShape — Phone-Based 3D Capture and Inspection for Manufactured Parts,” CS595 capstone project proposal, San Francisco Bay University, Sept. 2026 (submissions/2026-09-05-proposal.md).",
  `ProofShape team, story index and story records (stories/README.md, stories/), at ${F.BOUNDARY.commit}. [Online]. Available: https://${F.COURSE.repo}`,
  "ProofShape team, operating manual (docs/manual.md).",
  "ProofShape team, decision log (docs/decisions.md), including D-005, D-017, D-062, D-069, D-073, D-077, D-078, D-079, D-082, D-083, D-084 and D-086.",
  "ProofShape team, progress log (docs/progress-log.md) and sprint plan (docs/sprint-plan.md).",
  "ProofShape team, GitHub issues and pull requests #107, #200, #246, #292, #405, #407, #421, #456, #461, #483 and #484.",
  "J. Wang, M. Chen, N. Karaev, A. Vedaldi, C. Rupprecht, and D. Novotny, “VGGT: Visual Geometry Grounded Transformer,” in Proc. IEEE/CVF Conf. Computer Vision and Pattern Recognition (CVPR), 2025.",
  "V. Leroy, Y. Cabon, and J. Revaud, “Grounding Image Matching in 3D with MASt3R,” in Proc. European Conf. Computer Vision (ECCV), 2024.",
  "J. L. Schönberger and J.-M. Frahm, “Structure-from-Motion Revisited,” in Proc. IEEE Conf. Computer Vision and Pattern Recognition (CVPR), 2016.",
  "S. Umeyama, “Least-squares estimation of transformation parameters between two point patterns,” IEEE Trans. Pattern Analysis and Machine Intelligence, vol. 13, no. 4, pp. 376–380, 1991.",
  "B. Curless and M. Levoy, “A Volumetric Method for Building Complex Models from Range Images,” in Proc. SIGGRAPH, 1996.",
  "W. E. Lorensen and H. E. Cline, “Marching Cubes: A High Resolution 3D Surface Construction Algorithm,” in Proc. SIGGRAPH, 1987.",
  "M. Kazhdan, M. Bolitho, and H. Hoppe, “Poisson Surface Reconstruction,” in Proc. Eurographics Symp. Geometry Processing, 2006.",
  "Google, “Gemini API documentation.” [Online]. Available: https://ai.google.dev/gemini-api/docs",
  "LaS-Comp, CVPR 2026, as recorded in the project’s decision D-057. [Online]. Available: https://github.com/DavidYan2001/LaS-Comp",
  "S. Garrido-Jurado, R. Muñoz-Salinas, F. J. Madrid-Cuevas, and M. J. Marín-Jiménez, “Automatic generation and detection of highly reliable fiducial markers under occlusion,” Pattern Recognition, vol. 47, no. 6, pp. 2280–2292, 2014.",
  "Q.-Y. Zhou, J. Park, and V. Koltun, “Open3D: A Modern Library for 3D Data Processing,” arXiv:1801.09847, 2018.",
  "G. Bradski, “The OpenCV Library,” Dr. Dobb’s Journal of Software Tools, 2000.",
  "three.js authors, “three.js: JavaScript 3D library.” [Online]. Available: https://threejs.org",
  "S. van der Walt, J. L. Schönberger, J. Nunez-Iglesias, F. Boulogne, J. D. Warner, N. Yager, E. Gouillart, and T. Yu, “scikit-image: image processing in Python,” PeerJ, vol. 2, e453, 2014.",
];

// ── numbering of figures and tables ─────────────────────────────────────────
const figNo = {}, tabNo = {};
for (const b of DOC) {
  if (b.type === "fig") figNo[b.key] = Object.keys(figNo).length + 1;
  if (b.type === "table") tabNo[b.key] = Object.keys(tabNo).length + 1;
}
// The course asks for every chart, diagram and figure to be labelled and explained, so the text
// must refer to each figure and table at least once; the build fails otherwise.
{
  const prose = DOC.flatMap((b) => (b.type === "p" || b.type === "callout" ? [b.text] : b.type === "bullets" ? b.items : [])).join(" ");
  for (const [kind, numbers] of [["fig", figNo], ["tab", tabNo]]) {
    for (const key of Object.keys(numbers)) {
      if (!prose.includes(`{${kind}:${key}}`)) throw new Error(`${kind === "fig" ? "figure" : "table"} ${key} is never referred to in the text`);
    }
  }
}
function resolve(text) {
  return String(text)
    .replace(/\{fig:([a-z_]+)\}/g, (_, k) => { if (!figNo[k]) throw new Error("no fig " + k); return `Figure ${figNo[k]}`; })
    .replace(/\{tab:([a-z_]+)\}/g, (_, k) => { if (!tabNo[k]) throw new Error("no table " + k); return `Table ${tabNo[k]}`; });
}

// ── renderers ───────────────────────────────────────────────────────────────
const border = { style: BorderStyle.SINGLE, size: 4, color: RULE };
const allBorders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border };
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

function cell(text, widthIn, opts = {}) {
  const lines = String(text).split("\n");
  return new TableCell({
    width: { size: DXA(widthIn), type: WidthType.DXA },
    shading: opts.header ? { fill: NAVY, type: ShadingType.CLEAR, color: "auto" } : opts.shade ? { fill: TINT, type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 70, bottom: 70, left: 100, right: 100 },
    verticalAlign: VerticalAlign.TOP,
    children: lines.map((line, i) => new Paragraph({
      keepNext: Boolean(opts.keepNext),
      spacing: { before: 0, after: 0, line: 252 },
      children: runs(resolve(line), { size: opts.size || 18, bold: opts.header || (opts.firstBold && i === 0), color: opts.header ? "FFFFFF" : (i > 0 ? MUTED : INK) }),
    })),
  });
}

function captionPara(kind, n, text, keepNext = false) {
  return new Paragraph({
    keepNext,
    spacing: { before: 60, after: 200 },
    children: [new TextRun({ text: `${kind} ${n}. `, bold: true, size: 18, color: NAVY }), ...runs(resolve(text), { size: 18, color: MUTED })],
  });
}

function table(b) {
  const widths = b.widths;
  const total = widths.reduce((a, c) => a + c, 0);
  if (Math.abs(total - CONTENT_W_IN) > 0.01) throw new Error(`table ${b.key} widths sum to ${total}`);
  // A short table stays on one page: every row but the last keeps with the next.
  const keep = b.rows.length <= 8;
  const rows = [new TableRow({ tableHeader: true, cantSplit: true, children: b.header.map((h, i) => cell(h, widths[i], { header: true, size: b.size, keepNext: keep })) })];
  b.rows.forEach((r, ri) => rows.push(new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { shade: ri % 2 === 1, firstBold: i === 0, size: b.size, keepNext: keep && ri < b.rows.length - 1 })) })));
  return [
    captionPara("Table", tabNo[b.key], b.caption, true),
    new Table({ width: { size: DXA(total), type: WidthType.DXA }, columnWidths: widths.map(DXA), borders: allBorders, rows }),
    new Paragraph({ spacing: { before: 0, after: 200 }, children: [] }),
  ];
}

function figure(b) {
  const file = path.join(ASSETS, b.file);
  const { w, h } = imageSize(file);
  const widthPx = Math.round(b.width * 96);
  const heightPx = Math.round(widthPx * (h / w));
  const type = file.endsWith(".png") ? "png" : "jpg";
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 40 }, children: [new ImageRun({ type, data: fs.readFileSync(file), transformation: { width: widthPx, height: heightPx }, altText: { title: `Figure ${figNo[b.key]}`, description: resolve(b.caption).slice(0, 250), name: b.key } })] }),
    captionPara("Figure", figNo[b.key], b.caption),
  ];
}

function callout(b) {
  const fill = b.tone === "amber" ? PALE_AMBER : PALE_TEAL;
  const edge = b.tone === "amber" ? AMBER : TEAL;
  return [
    new Table({
      width: { size: DXA(CONTENT_W_IN), type: WidthType.DXA }, columnWidths: [DXA(CONTENT_W_IN)],
      borders: { top: none, bottom: none, right: none, insideHorizontal: none, insideVertical: none, left: { style: BorderStyle.SINGLE, size: 24, color: edge } },
      rows: [new TableRow({ cantSplit: true, children: [new TableCell({
        width: { size: DXA(CONTENT_W_IN), type: WidthType.DXA },
        shading: { fill, type: ShadingType.CLEAR, color: "auto" },
        margins: { top: 120, bottom: 120, left: 200, right: 200 },
        children: [new Paragraph({ spacing: { after: 0, line: 264 }, children: [new TextRun({ text: `${b.label}.  `, bold: true, color: edge, size: 20 }), ...runs(resolve(b.text), { size: 20 })] })],
      })] })],
    }),
    new Paragraph({ spacing: { before: 0, after: 160 }, children: [] }),
  ];
}

function h1(b) {
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: b.newPage, spacing: b.newPage ? undefined : { before: 480, after: 120 }, children: [new TextRun({ text: `${b.num}   `, color: TEAL }), new TextRun(b.title)] }),
    new Paragraph({
      keepNext: true,
      spacing: { before: 0, after: 40 },
      children: [new TextRun({ text: "CONTRIBUTORS  ", bold: true, size: 15, color: TEAL, characterSpacing: 20 }), new TextRun({ text: b.credit, size: 17, color: MUTED })],
    }),
    new Paragraph({
      keepNext: true,
      spacing: { before: 0, after: 220 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: RULE, space: 6 } },
      children: [new TextRun({ text: "EVIDENCE  ", bold: true, size: 15, color: TEAL, characterSpacing: 20 }), new TextRun({ text: b.evidence, size: 17, color: MUTED })],
    }),
  ];
}

function render(b) {
  switch (b.type) {
    case "summary-start":
      return [
        new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun("Executive summary")] }),
        new Paragraph({
          spacing: { before: 0, after: 220 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: RULE, space: 6 } },
          children: [new TextRun({ text: "CONTRIBUTORS  ", bold: true, size: 15, color: TEAL, characterSpacing: 20 }), new TextRun({ text: "All three members", size: 17, color: MUTED })],
        }),
      ];
    case "h1": return h1(b);
    case "h2": return [new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(b.title)] })];
    case "p": return [new Paragraph({ children: runs(resolve(b.text)) })];
    case "bullets": return b.items.map((t) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, spacing: { after: 90 }, children: runs(resolve(t)) }));
    case "fig": return figure(b);
    case "table": return table(b);
    case "callout": return callout(b);
    case "break": return [new Paragraph({ children: [new PageBreak()] })];
    default: throw new Error("unknown block " + b.type);
  }
}

// ── cover, abstract and contents ────────────────────────────────────────────
// The cover follows the course's report template (SFBU capstone final report): course and class
// time, "Capstone course", university and city, "Final report", term, logo, professor, project
// name, submission date and the team table. The template's table lists names and student IDs;
// the committed copy lists names and GitHub handles instead, and --ids adds the IDs.
function coverPage() {
  const withIds = Boolean(IDS);
  const C = F.COURSE;
  const widths = withIds ? [2.5, 1.8, 2.2] : [3.25, 3.25];
  const header = withIds ? ["Student name", "Student ID", "GitHub"] : ["Student name", "GitHub"];
  const rows = [new TableRow({ children: header.map((h, i) => cell(h, widths[i], { header: true, size: 19 })) })];
  F.TEAM.forEach((m, i) => {
    const values = withIds ? [m.name, IDS[m.name], m.handle] : [m.name, m.handle];
    rows.push(new TableRow({ children: values.map((v, j) => cell(v, widths[j], { size: 21, firstBold: j === 0, shade: i % 2 === 1 })) }));
  });
  const center = AlignmentType.CENTER;
  const line = (text, o = {}) => new Paragraph({ alignment: center, spacing: { before: 0, after: o.after ?? 40 }, children: [new TextRun({ text, bold: o.bold ?? true, size: o.size ?? 26, color: o.color ?? NAVY, font: o.font, characterSpacing: o.spacing })] });
  const logoFile = path.join(ASSETS, "expo", "sfbu-logo-web.png");
  const logo = imageSize(logoFile);
  const logoW = Math.round(3.2 * 96);
  return [
    new Paragraph({ alignment: center, spacing: { before: 120, after: 60 }, children: [new TextRun({ text: C.classMeeting ? `${C.code} (${C.classMeeting})` : C.code, size: 44, color: NAVY })] }),
    new Paragraph({ alignment: center, spacing: { after: 320 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: TEAL, space: 10 } }, children: [new TextRun({ text: "CAPSTONE COURSE", bold: true, size: 20, color: NAVY, characterSpacing: 40 })] }),
    line(`${C.university}, ${C.city}`),
    line("FINAL REPORT"),
    line(C.term, { after: 360 }),
    new Paragraph({ alignment: center, spacing: { after: 360 }, children: [new ImageRun({ type: "png", data: fs.readFileSync(logoFile), transformation: { width: logoW, height: Math.round(logoW * (logo.h / logo.w)) }, altText: { title: "San Francisco Bay University", description: "San Francisco Bay University logo", name: "sfbu-logo" } })] }),
    line(C.advisor, { after: 420 }),
    line("ProofShape", { size: 60, font: HEAD_FONT, after: 40 }),
    line("Smartphone-based 3D dimensional inspection", { size: 30, font: HEAD_FONT, bold: false, color: TEAL, after: 300 }),
    line(`Submission date: ${C.submissionDate || "December 2026"}`, { size: 24, bold: false, color: INK, after: 380 }),
    line("Team Members", { after: 120 }),
    new Table({ alignment: center, width: { size: DXA(6.5), type: WidthType.DXA }, columnWidths: widths.map(DXA), borders: allBorders, rows }),
    new Paragraph({ alignment: center, spacing: { before: 360, after: 0 }, children: [new TextRun({ text: `Repository: ${C.repo}  ·  Evidence boundary: ${F.BOUNDARY.label}`, size: 16, color: MUTED })] }),
  ];
}

// The template's abstract: one block paragraph, double-spaced, saying what was studied, how,
// and the outcome. It differs from the executive summary, which follows the contents page.
const ABSTRACT = `ProofShape asks whether an ordinary smartphone and a printed reference board can give a buyer enough dimensional evidence to judge a manufactured part before it ships. Our three-member team built a browser-based workflow in which the buyer uploads a reference CAD file and a tolerance specification, and the supplier photographs the part on a printed ChArUco board, guided by a web page on the phone. A service reconstructs the part in millimetres with a learned model scaled by the board, aligns the CAD without resizing it, measures only the surface the cameras observed, and returns Pass, Fail, Rescan or Unverifiable with its reasons in a printable report. Generative AI checks sampled photos, guides and finishes the capture, and turns a prose specification into an editable table, but never decides a dimension. We evaluated the system against calipered 3D-printed parts and in hosted sessions on two iPhones and an Android phone. Heights agreed with calipers to within ${A.height.p95Mm} mm and in-plane edge lengths to within ${A.edge.p95Mm} mm (95th percentile of ${A.height.n} and ${A.edge.n} comparisons); a planted 4 mm hole shift was not separated from its control; and all three phones completed the workflow end to end. The outcome is a working, evidence-aware prototype for coarse screening, together with a measured account of where it cannot yet measure reliably.`;

function abstractPage() {
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { before: 0, after: 360 }, children: [new TextRun({ text: "Abstract", bold: true, size: 32, font: HEAD_FONT, color: NAVY })] }),
    new Paragraph({ spacing: { before: 0, after: 0, line: 480 }, children: runs(ABSTRACT) }),
  ];
}

function contentsPage() {
  const entries = [["", "Executive summary"]];
  for (const b of DOC) if (b.type === "h1") entries.push([b.num, b.title]);
  entries.push(["", "References"], ["A", "Appendix: evidence index"]);
  const key = (num, title) => (num ? `${num} ${title}` : title);
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun("Contents")] }),
    ...entries.map(([num, title]) => new Paragraph({
      spacing: { after: 90 },
      tabStops: [{ type: TabStopType.LEFT, position: 520 }, { type: TabStopType.RIGHT, position: DXA(CONTENT_W_IN), leader: LeaderType.DOT }],
      children: [
        new TextRun({ text: num, bold: true, color: TEAL, size: 21 }),
        new TextRun({ text: `\t${title}`, size: 21, color: INK }),
        new TextRun({ text: `\t${PAGES[key(num, title)] ?? ""}`, size: 21, color: MUTED }),
      ],
    })),
  ];
}

function referencesSection() {
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun("References")] }),
    ...REFS.map((r, i) => new Paragraph({
      indent: { left: 520, hanging: 520 }, spacing: { after: 100 },
      tabStops: [{ type: TabStopType.LEFT, position: 520 }],
      children: [new TextRun({ text: `[${i + 1}]\t`, size: 19, color: TEAL, bold: true }), new TextRun({ text: r, size: 19 })],
    })),
  ];
}

function appendix() {
  const widths = [1.6, 4.9];
  const rows = [
    ["Section 3", "F-06, G-01–G-09, G-11, G-14, G-15; D-034, D-069"],
    ["Section 4", "C-16, C-17, R-34, I-09, I-10, A-03; D-074, D-079"],
    ["Section 5", "C-05–C-09, C-20, C-24–C-28, A-01, A-08, A-11, A-14, A-15"],
    ["Section 6", "R-01–R-05, R-11, R-12, R-22, R-23, R-30, R-38, R-41, R-42, R-44; D-009"],
    ["Section 7", "R-06–R-08, R-17, R-18, R-20, R-21, R-26, R-27, R-33, R-35, R-40, R-43; #246, #292"],
    ["Section 8", "R-09, R-10, R-19, R-24, R-25, C-11, C-12, C-14, C-19; D-005, D-062"],
    ["Section 9", "I-02–I-06, I-11, I-13–I-18; D-086; #461"],
    ["Section 10", "I-07, I-08, G-07; D-073, D-077, D-078, D-084"],
    ["Section 11", "A-01–A-15; D-017, D-057, D-058, D-072, D-082; O-001"],
    ["Section 12", "C-15, C-29"],
    ["Section 13", "G-04, G-07, G-11, G-13, R-36, R-37, C-18, C-21, C-23, A-15, X-03; #407, #421"],
    ["Section 14", "D-058, D-065, D-069, D-072, D-082, D-083; the issues in {tab:issues}"],
  ];
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun({ text: "A   ", color: TEAL }), new TextRun("Appendix: evidence index")] }),
    new Paragraph({ children: runs(`Where each section’s evidence lives. Story records are stories/<lane>/<ID>.md; decisions are in docs/decisions.md; issues and pull requests are on ${F.COURSE.repo}. All at ${F.BOUNDARY.commit}.`) }),
    new Table({
      width: { size: DXA(CONTENT_W_IN), type: WidthType.DXA }, columnWidths: widths.map(DXA), borders: allBorders,
      rows: [new TableRow({ tableHeader: true, children: [cell("Section", widths[0], { header: true }), cell("Records", widths[1], { header: true })] }),
        ...rows.map((r, i) => new TableRow({ cantSplit: true, children: [cell(r[0], widths[0], { firstBold: true, shade: i % 2 === 1 }), cell(r[1], widths[1], { shade: i % 2 === 1 })] }))],
    }),
  ];
}

// ── document ────────────────────────────────────────────────────────────────
const body = [];
for (const b of DOC) body.push(...render(b));

const doc = new Document({
  creator: "ProofShape team",
  title: "ProofShape — CS595 final report",
  description: "Final report for the ProofShape CS595 capstone project, Fall 2026",
  styles: {
    default: { document: { run: { font: BODY_FONT, size: 21, color: INK }, paragraph: { spacing: { after: 140, line: 288 } } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD_FONT, size: 36, bold: true, color: NAVY }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD_FONT, size: 24, bold: true, color: TEAL }, paragraph: { spacing: { before: 260, after: 90 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "▪", alignment: AlignmentType.LEFT, style: { run: { color: TEAL }, paragraph: { indent: { left: 400, hanging: 260 } } } }] }],
  },
  sections: [{
    properties: {
      titlePage: true,
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1300, bottom: 1300, left: 1440, right: 1440 } },
    },
    headers: {
      first: new Header({ children: [new Paragraph({ children: [] })] }),
      default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "PROOFSHAPE  ·  FINAL PROJECT REPORT", size: 15, bold: true, color: TEAL, characterSpacing: 30 })] })] }),
    },
    footers: {
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
      default: new Footer({
        children: [new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: DXA(6.5) }],
          children: [new TextRun({ text: `${F.COURSE.course} · ${F.COURSE.term}`, size: 16, color: MUTED }), new TextRun({ children: ["\t", PageNumber.CURRENT], size: 16, color: MUTED })],
        })],
      }),
    },
    children: [...coverPage(), ...abstractPage(), ...contentsPage(), ...body, ...referencesSection(), ...appendix()],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log("wrote", OUT, buf.length, "bytes;", Object.keys(figNo).length, "figures,", Object.keys(tabNo).length, "tables", IDS ? "(with student IDs)" : "");
});
