import type { RawDeckSource } from "../domain/types";
import type { Endpoints } from "./endpoints";
import type { AuthCredential } from "./auth";

export async function fetchDeckSource(deps: {
  endpoints: Endpoints;
  cred: AuthCredential;
  deckId: string;
  fetchFn: typeof fetch;
}): Promise<RawDeckSource> {
  const { endpoints, cred, deckId, fetchFn } = deps;
  const body = {
    query: {
      function_score: {
        query: { bool: { must: [{ term: { uid: cred.uid } }] } },
      },
    },
    sort: [{ updated_at: { order: "desc" } }],
    size: 50,
    from: 0,
  };
  const res = await fetchFn(`${endpoints.deckSearch}/dm-decks/private/_search`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cred.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`デッキ取得に失敗しました (HTTP ${res.status})`);
  const json: any = await res.json();
  const hit = (json?.hits?.hits ?? []).find((h: any) => h._id === deckId);
  if (!hit?._source) throw new Error("このデッキが見つかりませんでした（別アカウント/未保存の可能性）");
  return hit._source as RawDeckSource;
}
