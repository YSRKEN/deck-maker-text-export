import { describe, it, expect } from "vitest";
import raw from "./fixtures/deck-source.json";
import cards from "./fixtures/cards-batch.json";
import type { DeckModel } from "../src/domain/types";
import { normalizeDeck } from "../src/domain/deck";
import { enrichDeck } from "../src/domain/enrich";
import { getFormatter, DEFAULT_FORMAT_OPTIONS } from "../src/formatters";

const model = enrichDeck(normalizeDeck("d", raw as any, "activeFetch"), cards as any);

describe("readable formatter", () => {
  it("nameOnly: '<count> <name>' per line", () => {
    const out = getFormatter("readable")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false });
    expect(out).toBe(
      "4 理想と平和の決断\n4 ヘブンズ・ゲート\n4 審議の精霊フォースオーダー/サイレンス・チャージャー"
    );
  });

  it("withInfo: appends cost and civilizations in Japanese, concatenated (光水)", () => {
    const out = getFormatter("readable")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "withInfo", header: false });
    expect(out.split("\n")[0]).toBe("4 理想と平和の決断 (コスト4/光水)");
  });

  it("ignores header (header is a CSV/TSV-only option)", () => {
    const out = getFormatter("readable")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: true });
    expect(out.split("\n")[0]).toBe("4 理想と平和の決断");
    expect(out).not.toContain("#");
  });

  it("unknown card falls back to [id:xx: placeholder", () => {
    const bare = normalizeDeck("d", raw as any, "activeFetch");
    const out = getFormatter("readable")(bare, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false });
    expect(out.split("\n")[0]).toBe("4 [id:194952]");
  });
});

describe("csv formatter", () => {
  it("no header row by default (header off): data rows only", () => {
    const out = getFormatter("csv")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false, csvDelimiter: "," });
    expect(out.split("\n")[0]).toBe("4,理想と平和の決断");
  });

  it("header:true adds the column-header row", () => {
    const out = getFormatter("csv")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: true, csvDelimiter: "," });
    const lines = out.split("\n");
    expect(lines[0]).toBe("count,name");
    expect(lines[1]).toBe("4,理想と平和の決断");
  });

  it("withInfo: civilizations rendered in Japanese, concatenated (光水)", () => {
    const out = getFormatter("csv")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "withInfo", header: true, csvDelimiter: "," });
    const lines = out.split("\n");
    expect(lines[0]).toBe("count,name,cost,civilizations,subTypes");
    expect(lines[1]).toBe("4,理想と平和の決断,4,光水,呪文");
  });

  it("quotes a field containing the delimiter and doubles inner quotes", () => {
    const model2: DeckModel = {
      deckId: "d",
      deckName: "n",
      source: "activeFetch",
      sortMode: { main: "byCost", gr: "byCost", hyperSpatial: "byCost" },
      flags: { dorumagedon: false, zeron: false },
      cards: [{ mainCardId: 1, count: 2, zone: "main", name: 'A,B "x"' }],
    };
    const out = getFormatter("csv")(model2, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false, csvDelimiter: "," });
    expect(out.split("\n")[0]).toBe('2,"A,B ""x"""');
  });
});

describe("json formatter", () => {
  it("emits deckName, total and cards array", () => {
    const out = JSON.parse(getFormatter("json")(model, DEFAULT_FORMAT_OPTIONS));
    expect(out.deckName).toBe("260708 リゼ天門 改良案");
    expect(out.total).toBe(12);
    expect(out.cards[0]).toMatchObject({ mainCardId: 194952, count: 4, name: "理想と平和の決断" });
  });
});

describe("shareUrl formatter", () => {
  it("private deck: returns not-supported message", () => {
    const out = getFormatter("shareUrl")(model, DEFAULT_FORMAT_OPTIONS);
    expect(out).toContain("非公開");
  });
});
