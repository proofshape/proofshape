// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { applyCaptionLayout, computeCaptionLayout } from "./agent-caption-layout.js";

// The geometries are the viewfinder's inner box as Chrome lays out the real shell and
// capture.css at each phone size (C-28 notes, 2026-12-01).
const SHUTTER = { shutterSize: 76, shutterBottom: 16, chipsBottom: 40 };

describe("computeCaptionLayout", () => {
  it("keeps three lines above the shutter on a tall portrait preview (iPhone 16, 393 x 660)", () => {
    expect(computeCaptionLayout({ width: 365, height: 475, arrowSize: 86, ...SHUTTER })).toEqual({
      mode: "above",
      lines: 3,
    });
  });

  it("uses fewer lines above the shutter when the band below the arrow is thinner", () => {
    // iPhone SE with Safari's toolbars showing (375 x 548): room for one line only.
    expect(computeCaptionLayout({ width: 347, height: 395, arrowSize: 83, ...SHUTTER })).toEqual({
      mode: "above",
      lines: 1,
    });
  });

  it("moves to a column beside the shutter on a landscape preview (852 x 330)", () => {
    expect(computeCaptionLayout({ width: 468, height: 238, arrowSize: 112, ...SHUTTER })).toEqual({
      mode: "side",
      lines: 5,
      widthPx: 158,
    });
  });

  it("keeps the side column clear of the arrow's box and of the edge", () => {
    const geometry = { width: 468, height: 238, arrowSize: 112, ...SHUTTER };
    const layout = computeCaptionLayout(geometry);
    if (layout.mode !== "side") throw new Error(`expected side, got ${layout.mode}`);
    const arrowLeft = geometry.width / 2 - geometry.arrowSize / 2;
    expect(12 + layout.widthPx).toBeLessThanOrEqual(arrowLeft - 8);
  });

  it("prefers the side column to a single line above the shutter when both fit", () => {
    // Room for one line below the arrow, and a wide enough preview for the column.
    expect(computeCaptionLayout({ width: 468, height: 420, arrowSize: 112, ...SHUTTER })).toEqual({
      mode: "side",
      lines: 5,
      widthPx: 158,
    });
  });

  it("is hidden when there is room neither below the arrow nor beside it (320 x 460)", () => {
    expect(computeCaptionLayout({ width: 292, height: 331, arrowSize: 72, ...SHUTTER })).toEqual({
      mode: "none",
    });
  });

  it("doesn't use a side column too short for three lines", () => {
    expect(computeCaptionLayout({ width: 468, height: 120, arrowSize: 112, ...SHUTTER })).toEqual({
      mode: "none",
    });
  });

  it("never uses more than three lines above the shutter, however tall the preview", () => {
    expect(computeCaptionLayout({ width: 452, height: 900, arrowSize: 112, ...SHUTTER })).toEqual({
      mode: "above",
      lines: 3,
    });
  });
});

describe("applyCaptionLayout", () => {
  function sizedViewfinder(
    width: number,
    height: number,
  ): {
    viewfinder: HTMLElement;
    caption: HTMLElement;
  } {
    const viewfinder = document.createElement("div");
    viewfinder.innerHTML = `
      <div class="gyro-overlay-chips"></div>
      <div class="gyro-overlay-arrow"></div>
      <p class="agent-caption"></p>
      <button class="shutter"></button>`;
    document.body.append(viewfinder);
    Object.defineProperty(viewfinder, "clientWidth", { value: width, configurable: true });
    Object.defineProperty(viewfinder, "clientHeight", { value: height, configurable: true });
    Object.defineProperty(viewfinder, "clientTop", { value: 6, configurable: true });
    viewfinder.getBoundingClientRect = () => new DOMRect(0, 0, width + 12, height + 12);
    const arrow = viewfinder.querySelector<HTMLElement>(".gyro-overlay-arrow");
    if (arrow) Object.defineProperty(arrow, "offsetWidth", { value: 112, configurable: true });
    const shutter = viewfinder.querySelector<HTMLElement>(".shutter");
    if (shutter) {
      // 16 px above the inner bottom edge, which is at 6 + height.
      shutter.getBoundingClientRect = () => new DOMRect(200, 6 + height - 16 - 76, 76, 76);
    }
    const chips = viewfinder.querySelector<HTMLElement>(".gyro-overlay-chips");
    if (chips) chips.getBoundingClientRect = () => new DOMRect(14, 14, 440, 26);
    const caption = viewfinder.querySelector<HTMLElement>(".agent-caption");
    if (!caption) throw new Error("no caption");
    return { viewfinder, caption };
  }

  it("does nothing before the viewfinder has a size, so the stylesheet's default applies", () => {
    const viewfinder = document.createElement("div");
    const caption = document.createElement("p");
    viewfinder.append(caption);
    applyCaptionLayout(viewfinder, caption);
    expect(caption.dataset.layout).toBeUndefined();
    expect(caption.style.getPropertyValue("--caption-lines")).toBe("");
  });

  it("sets the side layout, its line count and width from the measured landscape preview", () => {
    const { viewfinder, caption } = sizedViewfinder(468, 238);
    applyCaptionLayout(viewfinder, caption);
    expect(caption.dataset.layout).toBe("side");
    expect(caption.style.getPropertyValue("--caption-lines")).toBe("5");
    expect(caption.style.getPropertyValue("--caption-side-width")).toBe("158px");
  });

  it("drops the side width when the preview turns tall again", () => {
    const { viewfinder, caption } = sizedViewfinder(468, 238);
    applyCaptionLayout(viewfinder, caption);
    Object.defineProperty(viewfinder, "clientHeight", { value: 900, configurable: true });
    viewfinder.getBoundingClientRect = () => new DOMRect(0, 0, 480, 912);
    const shutter = viewfinder.querySelector<HTMLElement>(".shutter");
    if (shutter) shutter.getBoundingClientRect = () => new DOMRect(200, 6 + 900 - 16 - 76, 76, 76);
    applyCaptionLayout(viewfinder, caption);
    expect(caption.dataset.layout).toBe("above");
    expect(caption.style.getPropertyValue("--caption-lines")).toBe("3");
    expect(caption.style.getPropertyValue("--caption-side-width")).toBe("");
  });

  it("marks the caption hidden when nothing fits", () => {
    const { viewfinder, caption } = sizedViewfinder(468, 120);
    applyCaptionLayout(viewfinder, caption);
    expect(caption.dataset.layout).toBe("none");
    expect(caption.style.getPropertyValue("--caption-lines")).toBe("");
  });
});
