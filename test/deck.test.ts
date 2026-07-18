import { describe, it, expect } from "vitest";
import raw from "./fixtures/deck-source.json";
import zoneRaw from "./fixtures/deck-with-zones.json";
import { normalizeDeck } from "../src/domain/deck";

describe("normalizeDeck", () => {
  it("groups main_cards by id with counts, preserving first-appearance order", () => {
    const m = normalizeDeck("deck-1", raw as any, "activeFetch");
    expect(m.deckId).toBe("deck-1");
    expect(m.deckName).toBe("260708 リゼ天門 改良案");
    expect(m.source).toBe("activeFetch");
    expect(m.cards.map(c => [c.mainCardId, c.count])).toEqual([
      [194952, 4], [5583, 4], [200091, 4],
    ]);
    expect(m.cards.every(c => c.zone === "main")).toBe(true);
    expect(m.flags).toEqual({ dorumagedon: false, zeron: false });
    expect(m.sortMode.main).toBe("byCost");
    expect(m.publishStatus).toBe("private");
  });

  it("carries imageFile from the first occurrence", () => {
    const m = normalizeDeck("deck-1", raw as any, "activeFetch");
    expect(m.cards[0]!.imageFile).toBe("card100368201_1.jpg");
  });

  it("total count equals main_cards length", () => {
    const m = normalizeDeck("deck-1", raw as any, "activeFetch");
    const total = m.cards.reduce((a, c) => a + c.count, 0);
    expect(total).toBe((raw as any).main_cards.length);
  });

  it("groups main, GR and hyper-spatial zones in order with counts", () => {
    const m = normalizeDeck("z", zoneRaw as any, "activeFetch");
    expect(m.cards.map((c) => [c.mainCardId, c.count, c.zone])).toEqual([
      [501, 2, "main"],
      [502, 1, "main"],
      [601, 2, "gr"],
      [701, 1, "hyperSpatial"],
    ]);
  });
});
