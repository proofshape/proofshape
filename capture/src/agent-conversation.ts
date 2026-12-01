import { requireElement, requireTyped } from "./dom.js";
import type { AgentMessageResult } from "./types.js";

export interface AgentConversationHandle {
  show: (result: AgentMessageResult) => void;
  transportUnavailable: () => void;
  clear: () => void;
}

// `caption`, when given, is a line inside the camera viewfinder that shows only the latest
// message, so the supplier sees it without scrolling. It is aria-hidden: the log below already
// announces each message to a screen reader, and a second live region would repeat it.
// `layoutCaption`, when given, runs each time the caption shows a message, so its position is
// fitted to the viewfinder as it is now (agent-caption-layout.ts).
export function mountAgentConversation(
  container: HTMLElement,
  caption?: HTMLElement,
  layoutCaption?: () => void,
): AgentConversationHandle {
  container.hidden = true;
  if (caption) {
    caption.hidden = true;
    caption.setAttribute("aria-hidden", "true");
  }

  function setCaption(text: string | undefined): void {
    if (!caption) return;
    caption.textContent = text ?? "";
    caption.hidden = !text;
    if (text) {
      layoutCaption?.();
    }
  }
  container.innerHTML = `
    <section aria-labelledby="agent-conversation-title">
      <h2 id="agent-conversation-title">Capture assistant</h2>
      <p id="agent-conversation-status" aria-live="polite">No assistant message yet.</p>
      <ol id="agent-conversation-messages" role="log"></ol>
    </section>
  `;

  const status = requireElement(container, "#agent-conversation-status");
  const list = requireTyped(container, "#agent-conversation-messages", HTMLOListElement, "<ol>");

  function clear(): void {
    container.hidden = true;
    setCaption(undefined);
    list.replaceChildren();
    status.textContent = "No assistant message yet.";
    delete status.dataset.agentFallbackReason;
  }

  function transportUnavailable(): void {
    if (container.hidden) {
      return;
    }
    status.textContent =
      "Capture assistant is temporarily unavailable. Continue following the capture arrows.";
    delete status.dataset.agentFallbackReason;
    // The caption follows a shown message: a reply with no text makes the panel visible but
    // shows no caption, and an outage after it leaves the caption hidden too.
    if (caption?.hidden === false) {
      setCaption("Assistant unavailable. Keep following the arrow.");
    }
  }

  function show(result: AgentMessageResult): void {
    container.hidden = false;

    const fallbackReason = result.fallback_reason;
    if (result.finished) {
      if (fallbackReason === null) {
        delete status.dataset.agentFallbackReason;
      } else {
        status.dataset.agentFallbackReason = fallbackReason;
      }
      status.textContent = "Capture assistant says the session is finished.";
    } else if (fallbackReason !== null) {
      status.dataset.agentFallbackReason = fallbackReason;
      status.textContent = "Automatic guidance is active. Continue following the capture arrows.";
    } else {
      delete status.dataset.agentFallbackReason;
      status.textContent = "Assistant guidance updated.";
    }

    const message = result.message?.trim();
    if (!message) {
      return;
    }
    setCaption(message);

    const last = list.lastElementChild;
    if (last?.textContent === message) {
      return;
    }

    const item = document.createElement("li");
    item.textContent = message;
    item.dataset.agentMode = fallbackReason === null ? "agent" : "fallback";
    list.append(item);
  }

  return { show, transportUnavailable, clear };
}
