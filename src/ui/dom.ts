import type { Lamp } from "../services/readiness";
import { DEFAULT_SETTINGS, type Settings } from "./settings";
import type { FormatId, Detail } from "../formatters";

const EDIT_RE = /\/dm\/decks\/([0-9a-f-]{36})\/edit\/?/i;

export function deckIdFromUrl(url: string): string | null {
  const m = EDIT_RE.exec(url);
  return m?.[1] ?? null;
}

// --- ファイル保存用の純粋ヘルパー ---

/** ファイル名として使えない文字を置換し、長さを抑える */
export function safeFilename(name: string): string {
  const cleaned = (name || "deck")
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return cleaned || "deck";
}

/** 形式(+CSV区切り)から拡張子と MIME を決める */
export function fileMetaFor(
  format: FormatId,
  csvDelimiter: "," | "\t"
): { ext: string; mime: string } {
  switch (format) {
    case "csv":
      return { ext: csvDelimiter === "\t" ? "tsv" : "csv", mime: "text/csv;charset=utf-8" };
    case "json":
      return { ext: "json", mime: "application/json;charset=utf-8" };
    default:
      return { ext: "txt", mime: "text/plain;charset=utf-8" }; // readable / shareUrl
  }
}

// --- パネル UI（Shadow DOM で隔離） ---

export interface PanelRefs {
  shadow: ShadowRoot;
  lampsEl: HTMLElement;
  chipEl: HTMLElement;
  copyBtn: HTMLButtonElement;
  saveBtn: HTMLButtonElement;
  toastEl: HTMLElement;
  formatSel: HTMLSelectElement;
  detailSel: HTMLSelectElement;
  headerSw: HTMLInputElement;
  csvSel: HTMLSelectElement;
}

const IC_CHECK = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-1.2 14.2l-4-4 1.4-1.4 2.6 2.6 5.6-5.6L18 9.2z"/></svg>`;
const IC_CIRCLE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>`;
const IC_LIST = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16v2H4zm0 5h16v2H4zm0 5h10v2H4z"/></svg>`;
const IC_COPY = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 1H4a2 2 0 00-2 2v13h2V3h12zm3 4H8a2 2 0 00-2 2v14a2 2 0 002 2h11a2 2 0 002-2V7a2 2 0 00-2-2zm0 16H8V7h11z"/></svg>`;
const IC_SAVE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 16l-5-5 1.4-1.4L11 12.2V4h2v8.2l2.6-2.6L17 11zM5 20v-2h14v2z"/></svg>`;

const PANEL_CSS = `
:host {
  all: initial;
  position: fixed; top: 12px; right: 12px; z-index: 2147483000;
  --primary: #00696e; --on-primary: #ffffff;
  --primary-container: #9cf0f7; --on-primary-container: #002022;
  --secondary-container: #cce8e7; --on-secondary-container: #051f1f;
  --surface-container: #e9efee; --surface: #f5faf9; --surface-high: #e3e9e8;
  --on-surface: #171d1d; --on-surface-variant: #3f4948;
  --outline: #6f7978; --outline-variant: #bfc9c7;
  --success: #2e7d32;
  --disabled-fg: rgba(23,29,29,.38); --disabled-bg: rgba(23,29,29,.12);
  --shadow: 0 1px 2px rgba(0,0,0,.28), 0 2px 8px 1px rgba(0,0,0,.14);
  font-family: "Segoe UI", Roboto, "Helvetica Neue", Arial, system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :host {
    --primary: #80d4dc; --on-primary: #00363a;
    --primary-container: #004f54; --on-primary-container: #9cf0f7;
    --secondary-container: #324b4b; --on-secondary-container: #cce8e7;
    --surface-container: #1b2121; --surface: #0e1514; --surface-high: #252b2b;
    --on-surface: #dee4e2; --on-surface-variant: #bfc9c7;
    --outline: #899392; --outline-variant: #3f4948;
    --success: #7fce80;
    --disabled-fg: rgba(222,228,226,.38); --disabled-bg: rgba(222,228,226,.12);
    --shadow: 0 1px 3px rgba(0,0,0,.5), 0 4px 10px 1px rgba(0,0,0,.4);
  }
}
* { box-sizing: border-box; }
.panel {
  width: 300px; background: var(--surface-container); color: var(--on-surface);
  border-radius: 20px; box-shadow: var(--shadow); padding: 8px;
  display: flex; flex-direction: column; font-size: 14px; line-height: 1.4;
}
.head { display: flex; align-items: center; gap: 10px; padding: 8px 10px 6px; }
.mark { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center;
  background: var(--primary-container); color: var(--on-primary-container); flex: none; }
.title { font-size: 15px; font-weight: 650; flex: 1; }
.chip { font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 999px;
  background: var(--secondary-container); color: var(--on-secondary-container); font-variant-numeric: tabular-nums; }
.section { padding: 4px 6px; }
.label { font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase;
  color: var(--on-surface-variant); padding: 4px 8px; }
.lamps { display: flex; flex-direction: column; }
.lamp { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 10px; }
.lamp .ic { flex: none; display: inline-flex; }
.lamp.on .ic { color: var(--success); }
.lamp.off .ic { color: var(--outline); }
.lamp .lab { font-size: 13.5px; }
.lamp.off .lab { color: var(--on-surface-variant); }
.lamp .guide { display: block; font-size: 12px; color: var(--on-surface-variant); margin-top: 1px; }
.divider { height: 1px; background: var(--outline-variant); margin: 4px 10px; border: 0; }
.settings { display: flex; flex-direction: column; gap: 8px; padding: 2px 8px 6px; }
.field { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.field > span { font-size: 13.5px; }
select.m3 { appearance: none; -webkit-appearance: none; font: inherit; font-size: 13px;
  color: var(--on-surface); background: var(--surface); border: 1px solid var(--outline-variant);
  border-radius: 8px; padding: 7px 30px 7px 12px; min-width: 130px; cursor: pointer;
  background-image: linear-gradient(45deg, transparent 50%, var(--on-surface-variant) 50%), linear-gradient(135deg, var(--on-surface-variant) 50%, transparent 50%);
  background-position: calc(100% - 16px) 52%, calc(100% - 11px) 52%; background-size: 5px 5px, 5px 5px; background-repeat: no-repeat; }
select.m3:hover { border-color: var(--outline); }
select.m3:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; border-color: var(--primary); }
.switch { position: relative; width: 44px; height: 26px; flex: none; }
.switch input { position: absolute; opacity: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
.switch .track { position: absolute; inset: 0; border-radius: 999px; background: var(--surface-high);
  border: 2px solid var(--outline); transition: background .18s, border-color .18s; pointer-events: none; }
.switch .thumb { position: absolute; top: 7px; left: 7px; width: 12px; height: 12px; border-radius: 999px;
  background: var(--outline); transition: transform .18s, width .18s, height .18s, top .18s, left .18s, background .18s; pointer-events: none; }
.switch input:checked ~ .track { background: var(--primary); border-color: var(--primary); }
.switch input:checked ~ .thumb { transform: translateX(18px); width: 18px; height: 18px; top: 4px; left: 4px; background: var(--on-primary); }
.switch input:focus-visible ~ .track { outline: 2px solid var(--primary); outline-offset: 2px; }
.field.is-disabled { opacity: .4; }
.field.is-disabled .switch input { cursor: not-allowed; }
select.m3:disabled { cursor: not-allowed; }
.actions { display: flex; flex-direction: column; gap: 8px; padding: 4px 8px 6px; }
.btn { font: inherit; font-size: 14px; font-weight: 600; border: 0; border-radius: 999px; padding: 11px 16px;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  transition: filter .15s, background .15s; }
.btn .ic { flex: none; display: inline-flex; }
.btn.filled { background: var(--primary); color: var(--on-primary); box-shadow: var(--shadow); }
.btn.filled:hover { filter: brightness(1.06); }
.btn.filled:active { filter: brightness(.95); }
.btn.tonal { background: var(--secondary-container); color: var(--on-secondary-container); }
.btn.tonal:hover { filter: brightness(.97); }
.btn:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.btn:disabled { background: var(--disabled-bg); color: var(--disabled-fg); box-shadow: none; cursor: not-allowed; filter: none; }
.toast { align-self: center; min-height: 15px; margin-top: 2px; font-size: 12px; font-weight: 600; }
.toast.ok { color: var(--success); }
.toast.err { color: #d9534f; }
@media (prefers-reduced-motion: reduce) { .switch .track, .switch .thumb, .btn, select.m3 { transition: none; } }
`;

function opt(v: string, label: string): string {
  return `<option value="${v}">${label}</option>`;
}

const PANEL_HTML = `
<div class="panel" role="group" aria-label="デッキ書き出し">
  <div class="head">
    <span class="mark" aria-hidden="true">${IC_LIST}</span>
    <span class="title">デッキ書き出し</span>
    <span class="chip" data-chip style="display:none"></span>
  </div>
  <div class="section">
    <div class="label">準備状況</div>
    <div class="lamps" data-lamps></div>
  </div>
  <hr class="divider">
  <div class="section">
    <div class="label">書き出し設定</div>
    <div class="settings">
      <label class="field"><span>形式</span>
        <select class="m3" data-f="format">${opt("readable", "可読リスト")}${opt("csv", "CSV / TSV")}${opt("json", "JSON")}${opt("battleZone", "BATTLE ZONE形式")}${opt("shareUrl", "共有URL")}</select>
      </label>
      <label class="field"><span>詳細度</span>
        <select class="m3" data-f="detail">${opt("nameOnly", "名前のみ")}${opt("withInfo", "情報付き")}</select>
      </label>
      <label class="field" data-field="header"><span>ヘッダーを付ける</span>
        <span class="switch"><input type="checkbox" data-f="header" aria-label="ヘッダーを付ける"><span class="track"></span><span class="thumb"></span></span>
      </label>
      <label class="field" data-field="csv"><span>CSV 区切り</span>
        <select class="m3" data-f="csv">${opt(",", "カンマ")}${opt("\t", "タブ")}</select>
      </label>
    </div>
  </div>
  <hr class="divider">
  <div class="actions">
    <button class="btn filled" data-copy><span class="ic">${IC_COPY}</span>クリップボードにコピー</button>
    <button class="btn tonal" data-save><span class="ic">${IC_SAVE}</span>ファイルに保存</button>
    <div class="toast" data-toast></div>
  </div>
</div>`;

/** パネルの構造を一度だけ構築し、可変部分への参照を返す。設定コントロールは settings で初期化。 */
export function buildPanel(root: HTMLElement, settings: Settings): PanelRefs {
  const shadow = root.shadowRoot ?? root.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>${PANEL_CSS}</style>${PANEL_HTML}`;
  const q = <T extends Element>(sel: string): T => shadow.querySelector(sel) as T;
  const refs: PanelRefs = {
    shadow,
    lampsEl: q("[data-lamps]"),
    chipEl: q("[data-chip]"),
    copyBtn: q("[data-copy]"),
    saveBtn: q("[data-save]"),
    toastEl: q("[data-toast]"),
    formatSel: q("[data-f=format]"),
    detailSel: q("[data-f=detail]"),
    headerSw: q("[data-f=header]"),
    csvSel: q("[data-f=csv]"),
  };
  refs.formatSel.value = settings.format;
  refs.detailSel.value = settings.detail;
  refs.headerSw.checked = settings.header;
  refs.csvSel.value = settings.csvDelimiter;
  return refs;
}

/** ランプ・枚数チップ・アクション活性のみを更新（設定コントロールには触れない） */
export function applyReadiness(
  refs: PanelRefs,
  s: { lamps: Lamp[]; canCopy: boolean; deckSize?: number | null }
): void {
  refs.lampsEl.innerHTML = s.lamps
    .map((l) => {
      const guide = !l.on && l.guide ? `<span class="guide">${l.guide}</span>` : "";
      return (
        `<div class="lamp ${l.on ? "on" : "off"}" data-lamp="${l.key}">` +
        `<span class="ic">${l.on ? IC_CHECK : IC_CIRCLE}</span>` +
        `<span class="txt"><span class="lab">${l.label}</span>${guide}</span></div>`
      );
    })
    .join("");
  if (s.deckSize != null) {
    refs.chipEl.textContent = `${s.deckSize}枚`;
    refs.chipEl.style.display = "";
  } else {
    refs.chipEl.style.display = "none";
  }
  refs.copyBtn.disabled = !s.canCopy;
  refs.saveBtn.disabled = !s.canCopy;
}

/** パネルのコントロールから現在の設定を読み取る */
export function readSettingsFromPanel(refs: PanelRefs): Settings {
  return {
    format: refs.formatSel.value as FormatId,
    detail: refs.detailSel.value as Detail,
    header: refs.headerSw.checked,
    separator: DEFAULT_SETTINGS.separator,
    csvDelimiter: refs.csvSel.value === "\t" ? "\t" : ",",
  };
}

/**
 * 形式に応じて設定コントロールの有効/無効を切り替える。
 * - 詳細度: 出力に影響する readable / csv のときだけ有効（json / shareUrl は常にフル or 無関係なので無効）
 * - ヘッダー / CSV 区切り: csv のときだけ有効
 */
export function syncFormatDependents(refs: PanelRefs): void {
  const fmt = refs.formatSel.value;
  const isCsv = fmt === "csv";
  const detailApplies = fmt === "readable" || fmt === "csv";
  refs.detailSel.disabled = !detailApplies;
  refs.headerSw.disabled = !isCsv;
  refs.csvSel.disabled = !isCsv;
  refs.detailSel.closest(".field")?.classList.toggle("is-disabled", !detailApplies);
  refs.headerSw.closest(".field")?.classList.toggle("is-disabled", !isCsv);
  refs.csvSel.closest(".field")?.classList.toggle("is-disabled", !isCsv);
}
