// C-28: where the capture assistant's caption goes inside the viewfinder, so that it never
// covers the guidance arrow, the shutter or the status chips (@mbj1994's review of #473).
//
// The arrow is centred and the shutter sits at the bottom centre. On a tall preview there is a
// band between them, and the caption sits there, centred, as before ("above"). On a short
// preview (a phone in landscape, or a small phone with Safari's toolbars showing) that band is
// too thin, so the caption moves to a column along the bottom left, beside the shutter and clear
// of the arrow's box ("side"). If neither fits, it is hidden ("none"); C-22's panel below the
// viewfinder still lists every message.
//
// The arrow is only ever rotated (overlay.ts), and the arrow shape stays inside its square box at
// any angle, so the box is a safe bound.

// Must match .agent-caption in capture.css.
export const ABOVE_LINE_PX = 16 * 1.35;
export const ABOVE_PAD_Y_PX = 8;
export const ABOVE_SHUTTER_GAP_PX = 10;
export const ABOVE_MAX_LINES = 3;
export const SIDE_LINE_PX = 14 * 1.3;
export const SIDE_PAD_Y_PX = 6;
export const SIDE_MAX_LINES = 5;
export const SIDE_MIN_WIDTH_PX = 140;
export const SIDE_MIN_LINES = 3;
// Kept clear between the caption and the arrow, the shutter or the chips, and from the edges.
export const CLEAR_PX = 8;
export const EDGE_PX = 12;

export interface CaptionGeometry {
  // The viewfinder's inner box (inside its border), in CSS pixels.
  width: number;
  height: number;
  arrowSize: number;
  shutterSize: number;
  // The shutter's distance from the bottom of the inner box.
  shutterBottom: number;
  // The bottom of the status chips, measured from the top of the inner box.
  chipsBottom: number;
}

export type CaptionLayout =
  | { mode: "above"; lines: number }
  | { mode: "side"; lines: number; widthPx: number }
  | { mode: "none" };

export function computeCaptionLayout(geometry: CaptionGeometry): CaptionLayout {
  const arrowBottom = geometry.height / 2 + geometry.arrowSize / 2;
  const aboveBottom =
    geometry.height - (geometry.shutterBottom + geometry.shutterSize + ABOVE_SHUTTER_GAP_PX);
  const aboveSpace = aboveBottom - arrowBottom - CLEAR_PX - 2 * ABOVE_PAD_Y_PX;
  const aboveLines = Math.min(ABOVE_MAX_LINES, Math.floor(aboveSpace / ABOVE_LINE_PX));
  if (aboveLines >= 2) {
    return { mode: "above", lines: aboveLines };
  }

  const widestCentre = Math.max(geometry.arrowSize, geometry.shutterSize);
  const sideWidth = geometry.width / 2 - widestCentre / 2 - CLEAR_PX - EDGE_PX;
  const sideSpace = geometry.height - geometry.chipsBottom - CLEAR_PX - EDGE_PX - 2 * SIDE_PAD_Y_PX;
  const sideLines = Math.min(SIDE_MAX_LINES, Math.floor(sideSpace / SIDE_LINE_PX));
  if (sideWidth >= SIDE_MIN_WIDTH_PX && sideLines >= SIDE_MIN_LINES) {
    return { mode: "side", lines: sideLines, widthPx: Math.floor(sideWidth) };
  }

  if (aboveLines >= 1) {
    return { mode: "above", lines: aboveLines };
  }
  return { mode: "none" };
}

// Measures the viewfinder and sets the caption's layout: `data-layout`, and the line count and
// width as custom properties read by capture.css. Does nothing until the viewfinder has a size
// (before layout, or in a test DOM without one), so the stylesheet's default applies.
export function applyCaptionLayout(viewfinder: HTMLElement, caption: HTMLElement): void {
  const box = viewfinder.getBoundingClientRect();
  const width = viewfinder.clientWidth;
  const height = viewfinder.clientHeight;
  if (width <= 0 || height <= 0) {
    return;
  }
  const innerTop = box.top + viewfinder.clientTop;
  const innerBottom = innerTop + height;

  const arrow = viewfinder.querySelector(".gyro-overlay-arrow");
  const shutter = viewfinder.querySelector(".shutter");
  const chips = viewfinder.querySelector(".gyro-overlay-chips");
  const shutterBox = shutter?.getBoundingClientRect();
  const chipsBox = chips?.getBoundingClientRect();

  // The arrow's own box size (its rotation doesn't change offsetWidth). Before the overlay is
  // mounted there is no arrow, and the largest size it can take (capture.css) is assumed.
  const arrowSize = arrow instanceof HTMLElement && arrow.offsetWidth > 0 ? arrow.offsetWidth : 112;
  const shutterSize = shutterBox !== undefined && shutterBox.height > 0 ? shutterBox.height : 76;
  const shutterBottom =
    shutterBox !== undefined && shutterBox.height > 0 ? innerBottom - shutterBox.bottom : 16;
  const chipsBottom =
    chipsBox !== undefined && chipsBox.height > 0 ? chipsBox.bottom - innerTop : 0;

  const layout = computeCaptionLayout({
    width,
    height,
    arrowSize,
    shutterSize,
    shutterBottom,
    chipsBottom,
  });
  caption.dataset.layout = layout.mode;
  if (layout.mode === "none") {
    caption.style.removeProperty("--caption-lines");
    caption.style.removeProperty("--caption-side-width");
    return;
  }
  caption.style.setProperty("--caption-lines", String(layout.lines));
  if (layout.mode === "side") {
    caption.style.setProperty("--caption-side-width", `${String(layout.widthPx)}px`);
  } else {
    caption.style.removeProperty("--caption-side-width");
  }
}
