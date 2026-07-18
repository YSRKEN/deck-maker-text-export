import { describe, it, expect, vi } from "vitest";
import { buildDeckModel, exportDeckText } from "../src/services/exportUseCase";
import { DEFAULT_FORMAT_OPTIONS } from "../src/formatters";
import deckRaw from "./fixtures/deck-source.json";
import cards from "./fixtures/cards-batch.json";

const endpoints = { deckSearch: "https://proxy/prod/proxy", cards: "https://c/api/v1" };
const cred = { token: "t", uid: "u", expirationTime: null };

function fetchFor() {
  return vi.fn(async (url: any) => {
    if (String(url).includes("_search")) {
      return { ok: true, status: 200, json: async () => ({ hits: { hits: [{ _id: "deck-1", _source: deckRaw }] } }) } as any;
    }
    return { ok: true, status: 200, json: async () => cards } as any;
  });
}

describe("buildDeckModel", () => {
  it("assembles enriched model end-to-end", async () => {
    const model = await buildDeckModel({ endpoints, cred, deckId: "deck-1", fetchFn: fetchFor() as any });
    expect(model.deckName).toBe("260708 リゼ天門 改良案");
    expect(model.cards.find((c) => c.mainCardId === 194952)?.name).toBe("理想と平和の決断");
  });
});

describe("exportDeckText", () => {
  it("produces readable text", async () => {
    const out = await exportDeckText(
      { endpoints, cred, deckId: "deck-1", fetchFn: fetchFor() as any },
      "readable",
      { ...DEFAULT_FORMAT_OPTIONS, detail: "nameOnly", header: false }
    );
    expect(out.split("\n")[0]).toBe("4 理想と平和の決断");
  });
});
