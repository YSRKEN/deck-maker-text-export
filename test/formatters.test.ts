import { describe, it, expect } from "vitest";
import raw from "./fixtures/deck-source.json";
import cards from "./fixtures/cards-batch.json";
import zoneRaw from "./fixtures/deck-with-zones.json";
import zoneCards from "./fixtures/cards-with-zones.json";
import type { DeckModel } from "../src/domain/types";
import { normalizeDeck } from "../src/domain/deck";
import { enrichDeck } from "../src/domain/enrich";
import { getFormatter, DEFAULT_FORMAT_OPTIONS } from "../src/formatters";

const model = enrichDeck(normalizeDeck("d", raw as any, "activeFetch"), cards as any);
const zoneModel = enrichDeck(normalizeDeck("z", zoneRaw as any, "activeFetch"), zoneCards as any);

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

describe("GR / 超次元 zones", () => {
  it("readable: ■ zone headers appear only for multi-zone decks", () => {
    const out = getFormatter("readable")(zoneModel, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false });
    expect(out).toBe(
      [
        "■メイン (3)",
        "2 メインクリーチャーA",
        "1 メイン呪文B",
        "■GR (2)",
        "2 GRクリーチャーX",
        "■超次元 (1)",
        "1 超次元クリーチャーY",
      ].join("\n")
    );
  });

  it("readable: main-only deck has no zone headers (backward compatible)", () => {
    const out = getFormatter("readable")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false });
    expect(out).not.toContain("■");
  });

  it("csv: prepends a zone column when GR/超次元 present", () => {
    const out = getFormatter("csv")(zoneModel, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: true, csvDelimiter: "," });
    const lines = out.split("\n");
    expect(lines[0]).toBe("zone,count,name");
    expect(lines[1]).toBe("メイン,2,メインクリーチャーA");
    expect(lines[3]).toBe("GR,2,GRクリーチャーX");
    expect(lines[4]).toBe("超次元,1,超次元クリーチャーY");
  });

  it("csv: no zone column for a main-only deck", () => {
    const out = getFormatter("csv")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: true, csvDelimiter: "," });
    expect(out.split("\n")[0]).toBe("count,name");
  });

  it("json: each card carries its zone", () => {
    const out = JSON.parse(getFormatter("json")(zoneModel, DEFAULT_FORMAT_OPTIONS));
    expect(out.cards.map((c: { zone: string }) => c.zone)).toEqual(["main", "main", "gr", "hyperSpatial"]);
  });
});

describe("ドルマゲドン / 零龍 (flag-based special cards)", () => {
  const specialModel: DeckModel = { ...zoneModel, flags: { dorumagedon: true, zeron: true } };

  it("readable: appends a ■特殊 section with ドルマゲドン and 零龍", () => {
    const out = getFormatter("readable")(specialModel, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false });
    const lines = out.split("\n");
    expect(lines).toContain("■特殊 (2)");
    expect(lines).toContain("1 ドルマゲドン");
    expect(lines).toContain("1 零龍");
  });

  it("csv: appends 特殊 rows with the special names", () => {
    const out = getFormatter("csv")(specialModel, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: true, csvDelimiter: "," });
    const lines = out.split("\n");
    expect(lines).toContain("特殊,1,ドルマゲドン");
    expect(lines).toContain("特殊,1,零龍");
  });

  it("json: exposes a special names array", () => {
    const out = JSON.parse(getFormatter("json")(specialModel, DEFAULT_FORMAT_OPTIONS));
    expect(out.special).toEqual(["ドルマゲドン", "零龍"]);
  });

  it("no special output when both flags are false", () => {
    const out = getFormatter("readable")(model, { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false });
    expect(out).not.toContain("特殊");
    const j = JSON.parse(getFormatter("json")(model, DEFAULT_FORMAT_OPTIONS));
    expect(j.special).toEqual([]);
  });

  it("only-zeron deck: single special listed", () => {
    const onlyZeron: DeckModel = { ...zoneModel, flags: { dorumagedon: false, zeron: true } };
    const j = JSON.parse(getFormatter("json")(onlyZeron, DEFAULT_FORMAT_OPTIONS));
    expect(j.special).toEqual(["零龍"]);
  });
});

describe("battleZone formatter (name-list for battlezonedm.com import)", () => {
  it("emits Name + '<count> <name>' lines for all zones flattened", () => {
    const out = getFormatter("battleZone")(zoneModel, DEFAULT_FORMAT_OPTIONS);
    const lines = out.split("\n");
    expect(lines[0]).toBe("Name: 火闇バイク");
    expect(lines).toContain("2 メインクリーチャーA");
    expect(lines).toContain("2 GRクリーチャーX");
    expect(lines).toContain("1 超次元クリーチャーY");
    expect(out).not.toContain("■"); // no zone headers
    expect(out).not.toContain("コスト"); // no info suffix
  });

  it("strips a trailing URL from the deck name", () => {
    const m: DeckModel = { ...zoneModel, deckName: "火闇バイク (https://example.com/x)" };
    expect(getFormatter("battleZone")(m, DEFAULT_FORMAT_OPTIONS).split("\n")[0]).toBe("Name: 火闇バイク");
  });

  it("uses the official import names for special cards", () => {
    const m: DeckModel = { ...zoneModel, flags: { dorumagedon: true, zeron: true } };
    const lines = getFormatter("battleZone")(m, DEFAULT_FORMAT_OPTIONS).split("\n");
    expect(lines).toContain("1 伝説の禁断 ドキンダムX");
    expect(lines).toContain("1 零龍");
  });
});
