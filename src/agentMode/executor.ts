import { agentPathAllowed, elementIsHandOff, fieldLooksSensitive, labelIsForbidden } from './policy.js'
import { AGENT_REF_ATTRIBUTE } from './snapshot.js'
import type { AgentAction } from './schema.js'

/**
 * Carries out one vetted step on the page, in the browser. Checks the target
 * again right before acting, because the page may have changed since the
 * snapshot. Returns a short outcome line for the steps list.
 */

export type ExecuteResult =
  | { ok: true; outcome: string; navigatedTo?: string }
  | { ok: false; outcome: string };

function findTarget(doc: Document, ref: string | undefined): HTMLElement | null {
  if (!ref || !/^e\d{1,4}$/.test(ref)) return null;
  const element = doc.querySelector<HTMLElement>(`[${AGENT_REF_ATTRIBUTE}="${ref}"]`);
  if (!element || element.closest("[data-agent-ignore],[data-agent-private]")) return null;
  return element;
}

function setNativeValue(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (setter) setter.call(element, value);
  else element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function isSubmitButton(element: HTMLElement): boolean {
  if (element instanceof HTMLButtonElement) {
    return Boolean(element.form) && (element.getAttribute("type") ?? "submit").toLowerCase() === "submit";
  }
  if (element instanceof HTMLInputElement) return Boolean(element.form) && (element.type === "submit" || element.type === "image");
  return false;
}

function linkPath(doc: Document, anchor: HTMLAnchorElement): string | undefined {
  const href = anchor.getAttribute("href") ?? "";
  if (/^(mailto|tel|sms):/i.test(href)) return href.slice(0, 300);
  try {
    const url = new URL(href, doc.location?.href ?? "http://localhost/");
    if (doc.location && url.origin !== doc.location.origin) return `external:${url.hostname}`;
    return `${url.pathname}${url.search}`;
  } catch {
    return undefined;
  }
}

export function highlightTarget(doc: Document, ref: string | undefined): (() => void) | null {
  const element = findTarget(doc, ref);
  if (!element) return null;
  element.scrollIntoView?.({ block: "center", behavior: "smooth" });
  const previous = element.style.outline;
  const previousOffset = element.style.outlineOffset;
  element.style.outline = "3px solid #B08D57";
  element.style.outlineOffset = "2px";
  return () => {
    element.style.outline = previous;
    element.style.outlineOffset = previousOffset;
  };
}

export function targetLabel(doc: Document, ref: string | undefined): string | null {
  const element = findTarget(doc, ref);
  if (!element) return null;
  return (element.getAttribute("aria-label") || element.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function executeAgentAction(
  action: AgentAction,
  options: { doc?: Document; navigate: (path: string) => void },
): ExecuteResult {
  const doc = options.doc ?? document;

  if (action.kind === "done" || action.kind === "ask_user") {
    return { ok: true, outcome: action.message ?? "Stopped." };
  }

  if (action.kind === "scroll") {
    const view = doc.defaultView;
    const amount = (view?.innerHeight ?? 600) * 0.8 * (action.direction === "up" ? -1 : 1);
    view?.scrollBy?.({ top: amount, behavior: "smooth" });
    return { ok: true, outcome: action.direction === "up" ? "Scrolled up." : "Scrolled down." };
  }

  if (action.kind === "navigate") {
    if (!action.path || !agentPathAllowed(action.path)) {
      return { ok: false, outcome: "That page is outside your NIL Roster screens, so I stopped." };
    }
    options.navigate(action.path);
    return { ok: true, outcome: `Opened ${action.path}.`, navigatedTo: action.path };
  }

  const element = findTarget(doc, action.ref);
  if (!element) return { ok: false, outcome: "That item is no longer on the page, so I stopped." };
  const label = targetLabel(doc, action.ref) ?? "";
  if (labelIsForbidden(label)) return { ok: false, outcome: `"${label}" is yours to do, so I stopped.` };

  if (action.kind === "type") {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) {
      return { ok: false, outcome: "That isn't a text field, so I stopped." };
    }
    if (
      fieldLooksSensitive({
        inputType: element instanceof HTMLInputElement ? element.type : "textarea",
        name: element.getAttribute("name"),
        id: element.id,
        label,
        autocomplete: element.getAttribute("autocomplete"),
      })
    ) {
      return { ok: false, outcome: "I don't type into that kind of field, so I stopped." };
    }
    element.focus();
    setNativeValue(element, action.text ?? "");
    return { ok: true, outcome: "Typed it in." };
  }

  if (action.kind === "select") {
    if (!(element instanceof HTMLSelectElement)) return { ok: false, outcome: "That isn't a list, so I stopped." };
    const wanted = (action.text ?? "").trim().toLowerCase();
    const option = Array.from(element.options).find(
      (candidate) => candidate.textContent?.trim().toLowerCase() === wanted || candidate.value.toLowerCase() === wanted,
    );
    if (!option) return { ok: false, outcome: "That choice isn't in the list, so I stopped." };
    element.value = option.value;
    element.dispatchEvent(new Event("change", { bubbles: true }));
    return { ok: true, outcome: `Picked ${option.textContent?.trim() ?? option.value}.` };
  }

  // click: the athlete's own steps are never pressed, even if the page changed.
  if (
    elementIsHandOff({
      role: element instanceof HTMLAnchorElement ? "link" : "button",
      label,
      submits: isSubmitButton(element),
      path: element instanceof HTMLAnchorElement ? linkPath(doc, element) : undefined,
    })
  ) {
    return { ok: false, outcome: `"${label}" is yours to press, so I stopped.` };
  }
  if (element instanceof HTMLAnchorElement) {
    const href = element.getAttribute("href") ?? "";
    let path: string | null = null;
    try {
      const url = new URL(href, doc.location?.href ?? "http://localhost/");
      if (!doc.location || url.origin === doc.location.origin) path = `${url.pathname}${url.search}`;
    } catch {
      path = null;
    }
    if (!path || !agentPathAllowed(path)) {
      return { ok: false, outcome: "That link goes outside your NIL Roster screens, so I stopped." };
    }
    options.navigate(path);
    return { ok: true, outcome: `Opened ${path}.`, navigatedTo: path };
  }
  element.click();
  return { ok: true, outcome: label ? `Pressed "${label}".` : "Pressed it." };
}
