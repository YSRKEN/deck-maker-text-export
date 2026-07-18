import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseEndpointsFromBundle, discoverEndpoints } from "../src/services/endpoints";

const sample = readFileSync(new URL("./fixtures/bundle-env-sample.js", import.meta.url), "utf-8");

describe("parseEndpointsFromBundle", () => {
  it("extracts proxy and cards bases, ignores unrelated/microcms", () => {
    const e = parseEndpointsFromBundle(sample);
    expect(e.deckSearch).toBe("https://ockvhiwjud.execute-api.ap-northeast-1.amazonaws.com/prod/proxy");
    expect(e.cards).toBe("https://d23r8jlqp3e2gc.cloudfront.net/api/v1");
  });
});

describe("discoverEndpoints", () => {
  it("scans script urls until both bases found, then caches", async () => {
    const setCalls: any[] = [];
    const e = await discoverEndpoints({
      listScriptUrls: () => ["https://deck-maker.com/_nuxt/a.js", "https://deck-maker.com/_nuxt/b.js"],
      fetchText: async (u) => (u.endsWith("b.js") ? sample : "// nothing"),
      cache: { get: async () => null, set: async (x) => { setCalls.push(x); } },
    });
    expect(e.deckSearch).toContain("prod/proxy");
    expect(e.cards).toContain("/api/v1");
    expect(setCalls).toHaveLength(1);
  });

  it("returns cached endpoints without scanning when fresh", async () => {
    const cached = { deckSearch: "https://p/prod/proxy", cards: "https://c/api/v1" };
    let scanned = false;
    const e = await discoverEndpoints({
      listScriptUrls: () => { scanned = true; return []; },
      fetchText: async () => "",
      cache: { get: async () => ({ endpoints: cached, at: Date.now() }), set: async () => {} },
    });
    expect(e).toEqual(cached);
    expect(scanned).toBe(false);
  });
});
