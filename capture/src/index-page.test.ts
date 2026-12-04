import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// C-29: index.html is the first thing an expo visitor's phone loads. Until C-29 its tab title
// read "app shell (C-04)" and a paragraph said this was "Not yet the real capture flow", which
// stopped being true at C-05. Read as text: the page's own markup is what ships, unchanged, in
// both the dev server and the Pages build.
const INDEX_HTML = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function textOf(html: string, tag: string): string {
  const match = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(html);
  if (match === null) {
    throw new Error(`index.html has no <${tag}> element`);
  }
  return match[1] ?? "";
}

describe("capture index.html (C-29)", () => {
  it("titles the tab plainly", () => {
    expect(textOf(INDEX_HTML, "title").trim()).toBe("ProofShape capture");
  });

  it("shows no story ID and no developer note in the page body", () => {
    const body = textOf(INDEX_HTML, "body");
    expect(body).not.toMatch(/\b[A-Z]-\d{2}\b/);
    expect(body).not.toContain("Not yet the real capture flow");
  });
});
