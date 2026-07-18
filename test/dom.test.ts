// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { deckIdFromUrl, renderPanel } from "../src/ui/dom";

describe("deckIdFromUrl", () => {
  it("extracts uuid from edit url", () => {
    expect(deckIdFromUrl("https://deck-maker.com/dm/decks/c4f5e551-b945-4781-b0bc-8dacea43c2b9/edit/")).toBe("c4f5e551-b945-4781-b0bc-8dacea43c2b9");
  });
  it("returns null for non-edit url", () => {
    expect(deckIdFromUrl("https://deck-maker.com/dm/decks/")).toBeNull();
  });
});

describe("renderPanel", () => {
  it("renders 4 lamps and disabled copy button when cannot copy", () => {
    const root = document.createElement("div");
    renderPanel(root, {
      lamps: [
        { key: "onEditPage", label: "編集画面", on: true },
        { key: "loggedIn", label: "ログイン済み", on: false, guide: "ログインしてください" },
        { key: "endpointsReady", label: "接続先を検出", on: true },
        { key: "deckFetchable", label: "デッキ取得OK", on: false },
      ],
      canCopy: false,
    });
    expect(root.querySelectorAll("[data-lamp]").length).toBe(4);
    const btn = root.querySelector("button")!;
    expect(btn.hasAttribute("disabled")).toBe(true);
  });
});
