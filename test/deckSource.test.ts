import { describe, it, expect, vi } from "vitest";
import { fetchDeckSource } from "../src/services/deckSource";

const endpoints = { deckSearch: "https://proxy/prod/proxy", cards: "https://c/api/v1" };
const cred = { token: "tok", uid: "u1", expirationTime: null };

describe("fetchDeckSource", () => {
  it("posts uid query with Bearer and returns the matching _source", async () => {
    const fetchFn = vi.fn(async (url: any, init: any) => {
      expect(url).toBe("https://proxy/prod/proxy/dm-decks/private/_search");
      expect(init.method).toBe("POST");
      expect(init.headers.Authorization).toBe("Bearer tok");
      expect(JSON.parse(init.body)).toMatchObject({ query: { function_score: { query: { bool: { must: [{ term: { uid: "u1" } }] } } } } });
      return { ok: true, status: 200, json: async () => ({ hits: { hits: [
        { _id: "other", _source: { name: "他デッキ", main_cards: [] } },
        { _id: "deck-target", _source: { name: "対象", main_cards: [{ main_card_id: 1 }] } },
      ] } }) } as any;
    });
    const src = await fetchDeckSource({ endpoints, cred, deckId: "deck-target", fetchFn: fetchFn as any });
    expect(src.name).toBe("対象");
    expect(src.main_cards).toHaveLength(1);
  });

  it("throws when deckId not in hits", async () => {
    const fetchFn = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ hits: { hits: [] } }) }) as any);
    await expect(fetchDeckSource({ endpoints, cred, deckId: "missing", fetchFn: fetchFn as any })).rejects.toThrow();
  });
});
