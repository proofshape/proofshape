// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { mountAgentConversation } from "./agent-conversation.js";

describe("mountAgentConversation", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="agent"></div>';
  });

  function mount() {
    const root = document.getElementById("agent");
    if (!(root instanceof HTMLElement)) throw new Error("test root missing");
    return { root, handle: mountAgentConversation(root) };
  }

  it("stays hidden until a real agent result is shown", () => {
    const { root, handle } = mount();
    expect(root.hidden).toBe(true);

    handle.transportUnavailable();
    expect(root.hidden).toBe(true);

    handle.show({
      finished: false,
      fallback_reason: null,
      message: "Frame accepted. Move slightly to your right.",
    });
    expect(root.hidden).toBe(false);
  });

  it("renders representative agent messages in order without duplicating the last line", () => {
    const { root, handle } = mount();
    const first = {
      finished: false,
      fallback_reason: null,
      message: "Frame accepted. Move slightly to your right.",
    } as const;
    handle.show(first);
    handle.show(first);
    handle.show({
      finished: false,
      fallback_reason: null,
      message: "Good coverage. Capture one higher view.",
    });

    const messages = [...root.querySelectorAll("li")].map((node) => node.textContent);
    expect(messages).toEqual([
      "Frame accepted. Move slightly to your right.",
      "Good coverage. Capture one higher view.",
    ]);
    expect(root.textContent).toContain("Assistant guidance updated.");
  });

  it("shows A-07 fallback narration without exposing raw fallback codes", () => {
    const { root, handle } = mount();
    handle.show({
      finished: false,
      fallback_reason: "timeout",
      message: "Keep going -- more of the part still needs to be photographed.",
    });

    const item = root.querySelector("li");
    const status = root.querySelector("#agent-conversation-status");
    expect(item?.dataset.agentMode).toBe("fallback");
    expect(item?.textContent).toMatch(/more of the part still needs to be photographed/i);
    expect(root.textContent).not.toMatch(/timeout/i);
    expect(status?.getAttribute("data-agent-fallback-reason")).toBe("timeout");
  });

  it("shows finished status ahead of fallback guidance", () => {
    const { root, handle } = mount();
    handle.show({
      finished: true,
      fallback_reason: "timeout",
      message: "That's enough photos. Finishing up.",
    });

    expect(root.textContent).toMatch(/session is finished/i);
    expect(root.textContent).not.toMatch(/continue following the capture arrows/i);
  });

  it("shows transport failure only in the status line once the panel has appeared", () => {
    const { root, handle } = mount();
    handle.show({
      finished: false,
      fallback_reason: null,
      message: "Try another angle.",
    });
    handle.transportUnavailable();

    expect(root.querySelectorAll("li")).toHaveLength(1);
    expect(root.textContent).toMatch(/temporarily unavailable/i);
    expect(root.textContent).toMatch(/continue following the capture arrows/i);
  });

  it("clear removes prior conversation state and hides the panel again", () => {
    const { root, handle } = mount();
    handle.show({
      finished: false,
      fallback_reason: null,
      message: "Try another angle.",
    });
    handle.clear();
    expect(root.querySelectorAll("li")).toHaveLength(0);
    expect(root.hidden).toBe(true);
    expect(root.textContent).toMatch(/no assistant message yet/i);
  });
  describe("viewfinder caption", () => {
    function mountWithCaption() {
      document.body.innerHTML = '<div id="agent"></div><p id="caption"></p>';
      const root = document.getElementById("agent");
      const caption = document.getElementById("caption");
      if (!(root instanceof HTMLElement) || !(caption instanceof HTMLElement)) {
        throw new Error("test roots missing");
      }
      return { root, caption, handle: mountAgentConversation(root, caption) };
    }

    it("starts hidden and out of the accessibility tree", () => {
      const { caption } = mountWithCaption();
      expect(caption.hidden).toBe(true);
      expect(caption.getAttribute("aria-hidden")).toBe("true");
    });

    it("shows only the latest message, fallback or agent", () => {
      const { caption, handle } = mountWithCaption();
      handle.show({ finished: false, fallback_reason: null, message: "  Move to your right.  " });
      expect(caption.hidden).toBe(false);
      expect(caption.textContent).toBe("Move to your right.");

      handle.show({ finished: false, fallback_reason: "timeout", message: "Tilt down a little." });
      expect(caption.textContent).toBe("Tilt down a little.");
    });

    it("keeps the last message when a result has none", () => {
      const { caption, handle } = mountWithCaption();
      handle.show({ finished: false, fallback_reason: null, message: "Move to your right." });
      handle.show({ finished: false, fallback_reason: null, message: "   " });
      expect(caption.textContent).toBe("Move to your right.");
    });

    it("says the assistant is unavailable only after a message has been shown", () => {
      const { caption, handle } = mountWithCaption();
      handle.transportUnavailable();
      expect(caption.hidden).toBe(true);

      // A reply with no text makes the panel visible, but it shows no message, so an outage
      // after it still leaves the caption hidden (@dalwalyk's question on #473).
      handle.show({ finished: false, fallback_reason: null, message: "" });
      handle.transportUnavailable();
      expect(caption.hidden).toBe(true);

      handle.show({ finished: false, fallback_reason: null, message: "Move to your right." });
      handle.transportUnavailable();
      expect(caption.hidden).toBe(false);
      expect(caption.textContent).toMatch(/keep following the arrow/i);
    });

    it("clear hides and empties it", () => {
      const { caption, handle } = mountWithCaption();
      handle.show({ finished: false, fallback_reason: null, message: "Move to your right." });
      handle.clear();
      expect(caption.hidden).toBe(true);
      expect(caption.textContent).toBe("");
    });

    it("fits the caption to the viewfinder each time it shows a message, and only then", () => {
      document.body.innerHTML = '<div id="agent"></div><p id="caption"></p>';
      const root = document.getElementById("agent");
      const caption = document.getElementById("caption");
      if (!(root instanceof HTMLElement) || !(caption instanceof HTMLElement)) {
        throw new Error("test roots missing");
      }
      const shownWhenFitted: string[] = [];
      const handle = mountAgentConversation(root, caption, () => {
        shownWhenFitted.push(caption.hidden ? "(hidden)" : caption.textContent);
      });

      handle.transportUnavailable();
      handle.show({ finished: false, fallback_reason: null, message: "" });
      expect(shownWhenFitted).toEqual([]);

      handle.show({ finished: false, fallback_reason: null, message: "Move to your right." });
      handle.transportUnavailable();
      handle.clear();
      expect(shownWhenFitted).toEqual([
        "Move to your right.",
        "Assistant unavailable. Keep following the arrow.",
      ]);
    });
  });
});
