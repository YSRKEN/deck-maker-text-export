import { describe, it, expect, vi } from "vitest";
import { fetchCards } from "../src/services/cardResolver";

const endpoints = { deckSearch: "https://proxy/prod/proxy", cards: "https://c/api/v1" };

describe("fetchCards", () => {
  it("requests only uncached ids as CSV and merges cache", async () => {
    const cache = new Map<number, any>([[1, { main_card_id: 1, name: "cached" }]]);
    const fetchFn = vi.fn(async (url: any) => {
      expect(url).toBe("https://c/api/v1/dm/cards?main-card-ids=2,3");
      return { ok: true, status: 200, json: async () => [
        { main_card_id: 2, name: "two" }, { main_card_id: 3, name: "three" },
      ] } as any;
    });
    const cards = await fetchCards({ endpoints, ids: [1, 2, 3], fetchFn: fetchFn as any, cache });
    expect(cards.map((c) => c.main_card_id).sort()).toEqual([1, 2, 3]);
    expect(cache.get(2)?.name).toBe("two");
  });

  it("no request when all cached", async () => {
    const cache = new Map<number, any>([[1, { main_card_id: 1, name: "c" }]]);
    const fetchFn = vi.fn();
    const cards = await fetchCards({ endpoints, ids: [1], fetchFn: fetchFn as any, cache });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(cards).toHaveLength(1);
  });
});
