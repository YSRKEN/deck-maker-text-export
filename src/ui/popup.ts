import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from "./settings";
import type { FormatId, Detail } from "../formatters";

export function settingsFromForm(form: HTMLFormElement): Settings {
  const fd = new FormData(form);
  return {
    format: (fd.get("format") as FormatId) ?? DEFAULT_SETTINGS.format,
    detail: (fd.get("detail") as Detail) ?? DEFAULT_SETTINGS.detail,
    header: form.querySelector<HTMLInputElement>('[name="header"]')?.checked ?? false,
    separator: DEFAULT_SETTINGS.separator,
    csvDelimiter: ((fd.get("csvDelimiter") as string) === "\t" ? "\t" : ",") as "," | "\t",
  };
}

function render(s: Settings): string {
  const opt = (v: string, cur: string, label: string) =>
    `<option value="${v}"${v === cur ? " selected" : ""}>${label}</option>`;
  return `
    <form id="f" style="display:flex;flex-direction:column;gap:8px">
      <label>形式
        <select name="format">
          ${opt("readable", s.format, "可読リスト")}${opt("csv", s.format, "CSV/TSV")}
          ${opt("json", s.format, "JSON")}${opt("shareUrl", s.format, "共有URL")}
        </select></label>
      <label>詳細度
        <select name="detail">${opt("nameOnly", s.detail, "名前のみ")}${opt("withInfo", s.detail, "情報付き")}</select></label>
      <label><input type="checkbox" name="header"${s.header ? " checked" : ""}> ヘッダを付ける</label>
      <label>CSV区切り
        <select name="csvDelimiter">${opt(",", s.csvDelimiter, "カンマ")}${opt("\t", s.csvDelimiter, "タブ")}</select></label>
      <button type="submit">保存</button>
      <span id="msg" style="color:#0a7"></span>
    </form>`;
}

async function main() {
  const app = document.getElementById("app");
  if (!app) return;
  const s = await loadSettings();
  app.innerHTML = render(s);
  const form = document.getElementById("f") as HTMLFormElement;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await saveSettings(settingsFromForm(form));
    document.getElementById("msg")!.textContent = "保存しました";
  });
}

// テスト時（jsdom, #app 無し）は main を呼ばない
if (typeof document !== "undefined" && document.getElementById("app")) void main();
