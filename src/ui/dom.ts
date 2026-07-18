import type { Lamp } from "../services/readiness";

const EDIT_RE = /\/dm\/decks\/([0-9a-f-]{36})\/edit\/?/i;

export function deckIdFromUrl(url: string): string | null {
  const m = EDIT_RE.exec(url);
  return m ? m[1] : null;
}

export function renderPanel(
  root: HTMLElement,
  state: { lamps: Lamp[]; canCopy: boolean }
): void {
  root.innerHTML = "";
  const lampsWrap = document.createElement("div");
  lampsWrap.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px";
  for (const l of state.lamps) {
    const el = document.createElement("span");
    el.setAttribute("data-lamp", l.key);
    el.title = l.guide ?? "";
    el.textContent = `${l.on ? "●" : "○"} ${l.label}`;
    el.style.cssText = `font-size:12px;color:${l.on ? "#0a7" : "#999"}`;
    lampsWrap.appendChild(el);
  }
  const btn = document.createElement("button");
  btn.textContent = "コピー";
  btn.setAttribute("data-copy", "1");
  if (!state.canCopy) btn.setAttribute("disabled", "true");
  root.appendChild(lampsWrap);
  root.appendChild(btn);
}
