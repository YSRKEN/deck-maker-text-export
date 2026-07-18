import type { DeckModel } from "../domain/types";
import type { RawCard } from "../domain/enrich";
import type { Endpoints } from "./endpoints";
import type { AuthCredential } from "./auth";
import { fetchDeckSource } from "./deckSource";
import { fetchCards } from "./cardResolver";
import { normalizeDeck } from "../domain/deck";
import { enrichDeck } from "../domain/enrich";
import { getFormatter, type FormatId, type FormatOptions } from "../formatters";

export interface ExportDeps {
  endpoints: Endpoints;
  cred: AuthCredential;
  deckId: string;
  fetchFn: typeof fetch;
  cardCache?: Map<number, RawCard>;
}

export async function buildDeckModel(deps: ExportDeps): Promise<DeckModel> {
  const raw = await fetchDeckSource({
    endpoints: deps.endpoints, cred: deps.cred, deckId: deps.deckId, fetchFn: deps.fetchFn,
  });
  const base = normalizeDeck(deps.deckId, raw, "activeFetch");
  const ids = base.cards.map((c) => c.mainCardId);
  const cards = await fetchCards({
    endpoints: deps.endpoints, ids, fetchFn: deps.fetchFn, cache: deps.cardCache ?? new Map(),
  });
  return enrichDeck(base, cards);
}

export async function exportDeckText(
  deps: ExportDeps, format: FormatId, opts: FormatOptions
): Promise<string> {
  const model = await buildDeckModel(deps);
  return getFormatter(format)(model, opts);
}
