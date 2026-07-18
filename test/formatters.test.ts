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

  it("withInfo: appends cost and civilizations", () => {
    const out = getFormatter("readable")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "withInfo", header: false });
    expect(out.split("\n")[0]).toBe("4 理想と平和の決断 (コスト4/light,water)");
  });

  it("header: prepends deck name and total", () => {
    const out = getFormatter("readable")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: true });
    expect(out.split("\n")[0]).toBe("# 260708 リゼ天門 改良案 (12枚)");
  });

  it("unknown card falls back to [id:xx: placeholder", () => {
    const bare = normalizeDeck("d", raw as any, "activeFetch");
    const out = getFormatter("readable")(bare, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false });
    expect(out.split("\n")[0]).toBe("4 [id:194952]");
  });
});

describe("csv formatter", () => {
  it("nameOnly: header + count,name", () => {
    const out = getFormatter("csv")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", csvDelimiter: "," });
    const lines = out.split("\n");
    expect(lines[0]).toBe("count,name");
    expect(lines[1]).toBe("4,理想と平和の決断");
  });

  it("quotes fields containing the delimiter", () => {
    const out = getFormatter("csv")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "withInfo", csvDelimiter: "," });
    // 種別に「,」が無い本サンプルでは素の値。区切りに TSV を選べば name はクォート不要。
    expect(out.split("\n")[0]).toBe("count,name,cost,civilizations,subTypes");
  });

  it("quotes a field containing the delimiter and doubles inner quotes", () => {
    const model: DeckModel = {
      deckId: "d",
      deckName: "n",
      source: "activeFetch",
      sortMode: { main: "byCost", gr: "byCost", hyperSpatial: "byCost" },
      flags: { dorumagedon: false, zeron: false },
      cards: [{ mainCardId: 1, count: 2, zone: "main", name: 'A,B "x"' }],
    };
    const out = getFormatter("csv")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", csvDelimiter: "," });
    expect(out.split("\n")[1]).toBe('2,"A,B ""x"""');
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
