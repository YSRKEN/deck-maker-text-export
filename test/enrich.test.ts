import { describe, it, expect } from "vitest";
import raw from "./fixtures/deck-source.json";
import cards from "./fixtures/cards-batch.json";
import { normalizeDeck } from "../src/domain/deck";
import { enrichDeck } from "../src/domain/enrich";

describe("enrichDeck", () => {
  it("attaches name/cost/civilizations/subTypes by id", () => {
    const model = enrichDeck(normalizeDeck("d", raw as any, "activeFetch"), cards as any);
    const c = model.cards.find((x) => x.mainCardId === 194952)!;
    expect(c.name).toBe("理想と平和の決断");
    expect(c.cost).toBe(4);
    expect(c.civilizations).toEqual(["light", "water"]);
    expect(c.subTypes).toEqual(["呪文"]);
  });

  it("keeps twinpact name with slash as-is", () => {
    const model = enrichDeck(normalizeDeck("d", raw as any, "activeFetch"), cards as any);
    const c = model.cards.find((x) => x.mainCardId === 200091)!;
    expect(c.name).toBe("審議の精霊フォースオーダー/サイレンス・チャージャー");
    expect(c.subTypes).toEqual(["ツインパクトカード"]);
  });

  it("leaves name undefined for unknown ids", () => {
    const model = enrichDeck(normalizeDeck("d", raw as any, "activeFetch"), []);
    expect(model.cards[0]!.name).toBeUndefined();
    expect(model.cards[0]!.count).toBe(4); // 枚数は保証
  });
});
