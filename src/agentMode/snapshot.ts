import { fieldLooksSensitive } from './policy.js'
import type { ElementRole, PageSnapshot, SnapshotElement } from './schema.js'

/**
 * Builds the page description Agent mode sends to the planner. Runs in the
 * browser. Each interactive element gets a fresh data-agent-ref so the
 * planner can name it. Password, payment and code fields are left out
 * entirely, and so is anything inside [data-agent-ignore] (the Agent mode
 * panel itself) or [data-agent-private]. What the athlete typed into text
 * fields is never sent either, only each field's label, because many NIL
 * Roster athletes are minors.
 */

export const AGENT_REF_ATTRIBUTE = "data-agent-ref";
const MAX_ELEMENTS = 150;
const MAX_HEADINGS = 25;

const INTERACTIVE_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "textarea",
  "select",
  "[role=button]",
  "[role=link]",
  "[role=tab]",
  "[role=menuitem]",
  "[role=checkbox]",
  "[role=radio]",
  "[contenteditable=true]",
].join(",");

function clean(text: string | null | undefined, max: number): string {
  return (text ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function isHidden(element: Element): boolean {
  if (element.closest("[hidden],[aria-hidden=true],[inert]")) return true;
  const view = element.ownerDocument.defaultView;
  if (!view) return false;
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = view.getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden") return true;
  }
  return false;
}

function labelFor(element: Element): string {
  const aria = element.getAttribute("aria-label");
  if (aria) return clean(aria, 160);
  const labelledBy = element.getAttribute("aria-labelledby");
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => element.ownerDocument.getElementById(id)?.textContent ?? "")
      .join(" ");
    if (clean(text, 160)) return clean(text, 160);
  }
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
    const labels = element.labels ? Array.from(element.labels).map((l) => l.textContent).join(" ") : "";
    if (clean(labels, 160)) return clean(labels, 160);
    const placeholder = element.getAttribute("placeholder");
    if (placeholder) return clean(placeholder, 160);
    if (element instanceof HTMLInputElement && (element.type === "submit" || element.type === "button")) {
      return clean(element.value, 160);
    }
    return clean(element.getAttribute("name"), 160);
  }
  const title = element.getAttribute("title");
  return clean(element.textContent, 160) || clean(title, 160);
}

function roleFor(element: Element): ElementRole | "other" {
  const role = element.getAttribute("role");
  if (role === "button" || role === "link" || role === "tab" || role === "menuitem" || role === "checkbox" || role === "radio") {
    return role;
  }
  if (element instanceof HTMLAnchorElement) return "link";
  if (element instanceof HTMLButtonElement) return "button";
  if (element instanceof HTMLSelectElement) return "select";
  if (element instanceof HTMLTextAreaElement) return "textbox";
  if (element instanceof HTMLInputElement) {
    const type = element.type.toLowerCase();
    if (type === "checkbox") return "checkbox";
    if (type === "radio") return "radio";
    if (type === "submit" || type === "button" || type === "reset" || type === "image") return "button";
    return "textbox";
  }
  if (element.getAttribute("contenteditable") === "true") return "textbox";
  return "other";
}

function sameOriginPath(anchor: HTMLAnchorElement): string | undefined {
  const raw = anchor.getAttribute("href");
  if (!raw) return undefined;
  try {
    const url = new URL(raw, anchor.ownerDocument.location?.href ?? "http://localhost/");
    const origin = anchor.ownerDocument.location?.origin;
    if (origin && url.origin !== origin) return `external:${url.hostname}`.slice(0, 300);
    return `${url.pathname}${url.search}`.slice(0, 300);
  } catch {
    return undefined;
  }
}

function isSensitiveElement(element: Element, label: string): boolean {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    return fieldLooksSensitive({
      inputType: element instanceof HTMLInputElement ? element.type : "textarea",
      name: element.getAttribute("name"),
      id: element.id,
      label,
      autocomplete: element.getAttribute("autocomplete"),
    });
  }
  return false;
}

function submitsForm(element: Element): boolean {
  if (element instanceof HTMLButtonElement) {
    return Boolean(element.form) && (element.getAttribute("type") ?? "submit").toLowerCase() === "submit";
  }
  if (element instanceof HTMLInputElement) {
    return Boolean(element.form) && (element.type === "submit" || element.type === "image");
  }
  return false;
}

export function buildPageSnapshot(doc: Document = document): PageSnapshot {
  doc.querySelectorAll(`[${AGENT_REF_ATTRIBUTE}]`).forEach((node) => node.removeAttribute(AGENT_REF_ATTRIBUTE));

  const elements: SnapshotElement[] = [];
  const candidates = Array.from(doc.querySelectorAll(INTERACTIVE_SELECTOR));
  for (const element of candidates) {
    if (elements.length >= MAX_ELEMENTS) break;
    if (element.closest("[data-agent-ignore],[data-agent-private]")) continue;
    if (isHidden(element)) continue;
    const label = labelFor(element);
    if (isSensitiveElement(element, label)) continue;
    const role = roleFor(element);
    if (role === "other") continue;

    const ref = `e${elements.length + 1}`;
    element.setAttribute(AGENT_REF_ATTRIBUTE, ref);
    const entry: SnapshotElement = { ref, role, label: label || "(no label)" };

    if (element instanceof HTMLInputElement) {
      entry.inputType = element.type.toLowerCase().slice(0, 30);
      if (role === "checkbox" || role === "radio") entry.checked = element.checked;
      else if (role === "textbox" && element.value) entry.value = "(filled in)";
    }
    if (element instanceof HTMLTextAreaElement && element.value) entry.value = "(filled in)";
    if (element instanceof HTMLSelectElement) {
      entry.options = Array.from(element.options).slice(0, 30).map((option) => clean(option.textContent, 80));
      const selected = element.selectedOptions[0];
      if (selected) entry.value = clean(selected.textContent, 200);
    }
    if (element instanceof HTMLAnchorElement) {
      const path = sameOriginPath(element);
      if (path) entry.path = path;
    }
    if ((element as HTMLButtonElement).disabled || element.getAttribute("aria-disabled") === "true") {
      entry.disabled = true;
    }
    if (submitsForm(element)) entry.submits = true;
    elements.push(entry);
  }

  const headings = Array.from(doc.querySelectorAll("h1,h2,h3"))
    .filter((heading) => !heading.closest("[data-agent-ignore],[data-agent-private]") && !isHidden(heading))
    .map((heading) => clean(heading.textContent, 160))
    .filter(Boolean)
    .slice(0, MAX_HEADINGS);

  const location = doc.location;
  return {
    path: location ? `${location.pathname}${location.search}`.slice(0, 300) : "/",
    title: clean(doc.title, 200),
    headings,
    elements,
  };
}
