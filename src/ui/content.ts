import { deckIdFromUrl, renderPanel } from "./dom";
import { discoverEndpoints, type Endpoints } from "../services/endpoints";
import { readFirebaseAuth } from "../services/auth";
import { evaluateReadiness } from "../services/readiness";
import { exportDeckText } from "../services/exportUseCase";
import { loadSettings } from "./settings";
import { DEFAULT_FORMAT_OPTIONS, type FormatOptions } from "../formatters";

const STORAGE_KEY = "dm_endpoints_cache";

const endpointCache = {
  async get() {
    const g = await chrome.storage.local.get(STORAGE_KEY);
    return (g[STORAGE_KEY] as { endpoints: Endpoints; at: number } | undefined) ?? null;
  },
  async set(endpoints: Endpoints) {
    await chrome.storage.local.set({ [STORAGE_KEY]: { endpoints, at: Date.now() } });
  },
};

function toast(msg: string) {
  const t = document.createElement("div");
  t.textContent = msg;
  t.style.cssText =
    "position:fixed;z-index:99999;bottom:16px;left:50%;transform:translateX(-50%);background:#222;color:#fff;padding:8px 14px;border-radius:6px;font-size:13px";
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}

async function main() {
  const host = document.createElement("div");
  host.id = "dm-text-export-panel";
  host.style.cssText =
    "position:fixed;z-index:99998;top:8px;right:8px;background:#fff;border:1px solid #ccc;border-radius:8px;padding:8px;box-shadow:0 2px 8px rgba(0,0,0,.15)";
  document.body.appendChild(host);

  const cardCache = new Map();
  let endpoints: Endpoints | null = null;
  try {
    endpoints = await discoverEndpoints({
      listScriptUrls: () => Array.from(document.scripts).map((s) => s.src).filter((s) => s.includes("/_nuxt/")),
      fetchText: (u) => fetch(u).then((r) => r.text()),
      cache: endpointCache,
    });
  } catch { /* ランプ endpointsReady が消灯 */ }

  async function refresh() {
    const deckId = deckIdFromUrl(location.href);
    const cred = await readFirebaseAuth().catch(() => null);
    const state = evaluateReadiness({
      onEditPage: !!deckId,
      loggedIn: !!cred,
      endpointsReady: !!endpoints,
      deckFetchable: !!deckId && !!cred && !!endpoints,
    });
    renderPanel(host, state);
    const btn = host.querySelector<HTMLButtonElement>("[data-copy]");
    if (btn && state.canCopy && deckId && cred && endpoints) {
      btn.addEventListener("click", async () => {
        try {
          const settings = await loadSettings();
          const opts: FormatOptions = {
            ...DEFAULT_FORMAT_OPTIONS,
            detail: settings.detail, header: settings.header,
            separator: settings.separator, csvDelimiter: settings.csvDelimiter,
          };
          const text = await exportDeckText(
            { endpoints: endpoints!, cred, deckId, fetchFn: fetch, cardCache },
            settings.format, opts
          );
          await navigator.clipboard.writeText(text);
          toast("コピーしました");
        } catch (e) {
          toast(`失敗: ${(e as Error).message}`);
        }
      }, { once: true });
    }
  }

  await refresh();
  setInterval(refresh, 3000); // ログイン/画面状態の変化に追従
}

void main();
