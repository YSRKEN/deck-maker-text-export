export interface Endpoints {
  deckSearch: string; // proxy base
  cards: string; // yggdrasill base (.../api/v1)
}
export interface EndpointCache {
  get(): Promise<{ endpoints: Endpoints; at: number } | null>;
  set(e: Endpoints): Promise<void>;
}
export interface DiscoverDeps {
  fetchText: (url: string) => Promise<string>;
  listScriptUrls: () => string[];
  cache: EndpointCache;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export function parseEndpointsFromBundle(js: string): Partial<Endpoints> {
  const out: Partial<Endpoints> = {};
  const proxy = /DECK_SEARCH_ENDPOINT:"([^"]+)"/.exec(js);
  const cards = /YGGDRASILL_ENDPOINT:"([^"]+)"/.exec(js);
  if (proxy) out.deckSearch = proxy[1];
  if (cards) out.cards = cards[1];
  return out;
}

export async function discoverEndpoints(deps: DiscoverDeps): Promise<Endpoints> {
  const cached = await deps.cache.get();
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.endpoints;

  const acc: Partial<Endpoints> = {};
  for (const url of deps.listScriptUrls()) {
    let js: string;
    try {
      js = await deps.fetchText(url);
    } catch {
      continue;
    }
    Object.assign(acc, parseEndpointsFromBundle(js));
    if (acc.deckSearch && acc.cards) break;
  }
  if (!acc.deckSearch || !acc.cards) {
    throw new Error("エンドポイントを検出できませんでした（バンドル解析失敗）");
  }
  const endpoints: Endpoints = { deckSearch: acc.deckSearch, cards: acc.cards };
  await deps.cache.set(endpoints);
  return endpoints;
}
