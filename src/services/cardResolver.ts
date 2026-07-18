import type { RawCard } from "../domain/enrich";
import type { Endpoints } from "./endpoints";

async function fetchBatch(endpoints: Endpoints, ids: number[], fetchFn: typeof fetch): Promise<RawCard[]> {
  const res = await fetchFn(`${endpoints.cards}/dm/cards?main-card-ids=${ids.join(",")}`);
  if (!res.ok) throw new Error(`カード情報の取得に失敗しました (HTTP ${res.status})`);
  return (await res.json()) as RawCard[];
}

export async function fetchCards(deps: {
  endpoints: Endpoints;
  ids: number[];
  fetchFn: typeof fetch;
  cache?: Map<number, RawCard>;
}): Promise<RawCard[]> {
  const { endpoints, ids, fetchFn, cache } = deps;
  const uniq = [...new Set(ids)];

  // キャッシュ無し: 全 id を1回で取得して返す
  if (!cache) {
    return uniq.length ? fetchBatch(endpoints, uniq, fetchFn) : [];
  }

  // キャッシュ有り: 未キャッシュ id のみ取得してマージ
  const missing = uniq.filter((id) => !cache.has(id));
  if (missing.length) {
    const list = await fetchBatch(endpoints, missing, fetchFn);
    for (const c of list) cache.set(c.main_card_id, c);
  }
  return uniq.map((id) => cache.get(id)).filter((c): c is RawCard => !!c);
}
