import {
  deckIdFromUrl,
  buildPanel,
  applyReadiness,
  readSettingsFromPanel,
  syncFormatDependents,
  safeFilename,
  fileMetaFor,
  type PanelRefs,
} from "./dom";
import { discoverEndpoints, type Endpoints } from "../services/endpoints";
import { readFirebaseAuth, type AuthCredential } from "../services/auth";
import { evaluateReadiness } from "../services/readiness";
import { buildDeckModel } from "../services/exportUseCase";
import { loadSettings, saveSettings, type Settings } from "./settings";
import { getFormatter, DEFAULT_FORMAT_OPTIONS, type FormatOptions } from "../formatters";
import type { RawCard } from "../domain/enrich";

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

interface ReadyContext {
  deckId: string;
  cred: AuthCredential;
  endpoints: Endpoints;
}

function flash(refs: PanelRefs, msg: string, kind: "ok" | "err" = "ok") {
  refs.toastEl.textContent = msg;
  refs.toastEl.className = `toast ${kind}`;
  window.setTimeout(() => {
    if (refs.toastEl.textContent === msg) refs.toastEl.textContent = "";
  }, 2500);
}

/** テキストを .txt/.csv/.json ファイルとしてダウンロード保存する */
function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function main() {
  const host = document.createElement("div");
  host.id = "dm-text-export-panel";
  document.body.appendChild(host);

  let settings = await loadSettings();
  const refs = buildPanel(host, settings);
  syncFormatDependents(refs); // 初期状態でも CSV 依存項目の有効/無効を反映

  const cardCache = new Map<number, RawCard>();
  let ctx: ReadyContext | null = null;
  let deckSize: number | null = null;
  let deckName: string | null = null;

  let endpoints: Endpoints | null = null;
  try {
    endpoints = await discoverEndpoints({
      listScriptUrls: () =>
        Array.from(document.scripts)
          .map((s) => s.src)
          .filter((s) => s.includes("/_nuxt/")),
      fetchText: (u) => fetch(u).then((r) => r.text()),
      cache: endpointCache,
    });
  } catch {
    /* endpointsReady ランプが消灯のまま */
  }

  // 設定は変更した瞬間に保存
  const onSettingsChange = async () => {
    settings = readSettingsFromPanel(refs);
    syncFormatDependents(refs); // 形式変更に応じて CSV 依存項目を有効/無効化
    await saveSettings(settings);
    flash(refs, "設定を保存しました");
  };
  for (const el of [refs.formatSel, refs.detailSel, refs.headerSw, refs.csvSel]) {
    el.addEventListener("change", onSettingsChange);
  }

  const formatOptions = (): FormatOptions => ({
    ...DEFAULT_FORMAT_OPTIONS,
    detail: settings.detail,
    header: settings.header,
    separator: settings.separator,
    csvDelimiter: settings.csvDelimiter,
  });

  /** 現在のデッキを取得してテキスト化。副産物として枚数・デッキ名チップを更新。 */
  async function produce(): Promise<string> {
    if (!ctx) throw new Error("まだ準備ができていません");
    const model = await buildDeckModel({
      endpoints: ctx.endpoints,
      cred: ctx.cred,
      deckId: ctx.deckId,
      fetchFn: fetch,
      cardCache,
    });
    // チップは DECK MAKER 表示に合わせメイン枚数（GR/超次元はコピーテキスト側に出る）
    deckSize = model.cards
      .filter((c) => c.zone === "main")
      .reduce((a, c) => a + c.count, 0);
    deckName = model.deckName ?? null;
    return getFormatter(settings.format)(model, formatOptions());
  }

  refs.copyBtn.addEventListener("click", async () => {
    try {
      const text = await produce();
      await navigator.clipboard.writeText(text);
      flash(refs, "コピーしました");
    } catch (e) {
      flash(refs, `失敗: ${(e as Error).message}`, "err");
    }
  });

  refs.saveBtn.addEventListener("click", async () => {
    try {
      const text = await produce();
      const meta = fileMetaFor(settings.format, settings.csvDelimiter);
      const name = `${safeFilename(deckName ?? ctx?.deckId ?? "deck")}.${meta.ext}`;
      downloadText(name, text, meta.mime);
      flash(refs, "保存しました");
    } catch (e) {
      flash(refs, `失敗: ${(e as Error).message}`, "err");
    }
  });

  async function refresh() {
    const deckId = deckIdFromUrl(location.href);
    const cred = await readFirebaseAuth().catch(() => null);
    const ready = !!deckId && !!cred && !!endpoints;
    const wasReady = ctx !== null;
    ctx = ready ? { deckId: deckId!, cred: cred!, endpoints: endpoints! } : null;
    if (!ready) {
      deckSize = null;
      deckName = null;
    }
    const state = evaluateReadiness({
      onEditPage: !!deckId,
      loggedIn: !!cred,
      endpointsReady: !!endpoints,
      deckFetchable: ready,
    });
    applyReadiness(refs, { ...state, deckSize });
    // 準備完了になった最初のタイミングで一度だけデッキ枚数を取得（チップ表示用）
    if (ready && !wasReady) {
      produce()
        .then(() =>
          applyReadiness(refs, {
            ...evaluateReadiness({ onEditPage: true, loggedIn: true, endpointsReady: true, deckFetchable: true }),
            deckSize,
          })
        )
        .catch(() => {
          /* チップ用の先読み失敗は無視（コピー時に再取得する） */
        });
    }
  }

  await refresh();
  window.setInterval(refresh, 3000); // ログイン/画面状態の変化に追従
}

void main();
