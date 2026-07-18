// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import {
  deckIdFromUrl,
  buildPanel,
  applyReadiness,
  readSettingsFromPanel,
  syncFormatDependents,
  safeFilename,
  fileMetaFor,
} from "../src/ui/dom";
import { DEFAULT_SETTINGS } from "../src/ui/settings";
import type { Lamp } from "../src/services/readiness";

const LAMPS = (on: boolean): Lamp[] => [
  { key: "onEditPage", label: "編集画面", on },
  { key: "loggedIn", label: "ログイン済み", on, guide: on ? undefined : "ログインしてください" },
  { key: "endpointsReady", label: "接続先を検出", on },
  { key: "deckFetchable", label: "デッキ取得OK", on },
];

describe("deckIdFromUrl", () => {
  it("extracts uuid from edit url", () => {
    expect(
      deckIdFromUrl("https://deck-maker.com/dm/decks/c4f5e551-b945-4781-b0bc-8dacea43c2b9/edit/")
    ).toBe("c4f5e551-b945-4781-b0bc-8dacea43c2b9");
  });
  it("returns null for non-edit url", () => {
    expect(deckIdFromUrl("https://deck-maker.com/dm/decks/")).toBeNull();
  });
});

describe("buildPanel + applyReadiness", () => {
  it("builds settings controls initialized from settings and reads them back", () => {
    const host = document.createElement("div");
    const refs = buildPanel(host, {
      ...DEFAULT_SETTINGS,
      format: "csv",
      detail: "withInfo",
      header: true,
      csvDelimiter: "\t",
    });
    const s = readSettingsFromPanel(refs);
    expect(s.format).toBe("csv");
    expect(s.detail).toBe("withInfo");
    expect(s.header).toBe(true);
    expect(s.csvDelimiter).toBe("\t");
  });

  it("renders 4 lamps and disables both action buttons when not ready", () => {
    const host = document.createElement("div");
    const refs = buildPanel(host, DEFAULT_SETTINGS);
    applyReadiness(refs, { lamps: LAMPS(false), canCopy: false, deckSize: null });
    expect(refs.lampsEl.querySelectorAll("[data-lamp]").length).toBe(4);
    expect(refs.copyBtn.disabled).toBe(true);
    expect(refs.saveBtn.disabled).toBe(true);
    expect(refs.chipEl.style.display).toBe("none");
  });

  it("enables actions and shows the deck-size chip when ready", () => {
    const host = document.createElement("div");
    const refs = buildPanel(host, DEFAULT_SETTINGS);
    applyReadiness(refs, { lamps: LAMPS(true), canCopy: true, deckSize: 40 });
    expect(refs.copyBtn.disabled).toBe(false);
    expect(refs.saveBtn.disabled).toBe(false);
    expect(refs.chipEl.textContent).toContain("40");
    expect(refs.chipEl.style.display).not.toBe("none");
  });

  it("isolates the panel in a shadow root", () => {
    const host = document.createElement("div");
    buildPanel(host, DEFAULT_SETTINGS);
    expect(host.shadowRoot).not.toBeNull();
    // ホスト直下には要素を漏らさない（Shadow DOM 内に閉じる）
    expect(host.children.length).toBe(0);
  });
});

describe("syncFormatDependents", () => {
  it("enables header/csv controls only when format is csv", () => {
    const host = document.createElement("div");
    const refs = buildPanel(host, { ...DEFAULT_SETTINGS, format: "readable" });
    syncFormatDependents(refs);
    expect(refs.headerSw.disabled).toBe(true);
    expect(refs.csvSel.disabled).toBe(true);

    refs.formatSel.value = "csv";
    syncFormatDependents(refs);
    expect(refs.headerSw.disabled).toBe(false);
    expect(refs.csvSel.disabled).toBe(false);
  });

  it("enables detail only for readable/csv; disables it for json/shareUrl", () => {
    const host = document.createElement("div");
    const refs = buildPanel(host, DEFAULT_SETTINGS);
    for (const [fmt, expectedDisabled] of [
      ["readable", false],
      ["csv", false],
      ["json", true],
      ["battleZone", true],
      ["shareUrl", true],
    ] as const) {
      refs.formatSel.value = fmt;
      syncFormatDependents(refs);
      expect(refs.detailSel.disabled).toBe(expectedDisabled);
    }
  });
});

describe("file helpers", () => {
  it("safeFilename replaces filesystem-invalid characters", () => {
    expect(safeFilename('a/b:c*?"<>|d')).toBe("a_b_c_d");
    expect(safeFilename("")).toBe("deck");
  });
  it("fileMetaFor maps format and delimiter to extension", () => {
    expect(fileMetaFor("csv", ",").ext).toBe("csv");
    expect(fileMetaFor("csv", "\t").ext).toBe("tsv");
    expect(fileMetaFor("json", ",").ext).toBe("json");
    expect(fileMetaFor("readable", ",").ext).toBe("txt");
    expect(fileMetaFor("shareUrl", ",").ext).toBe("txt");
    expect(fileMetaFor("battleZone", ",").ext).toBe("txt");
  });
});
