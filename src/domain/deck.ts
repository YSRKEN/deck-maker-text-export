import type { DeckModel, DeckSourceKind, RawDeckSource, DeckCard } from "./types";

function groupZone(cards: RawDeckSource["main_cards"], zone: DeckCard["zone"]): DeckCard[] {
  const order: number[] = [];
  const byId = new Map<number, DeckCard>();
  for (const c of cards ?? []) {
    const id = c.main_card_id;
    const existing = byId.get(id);
    if (existing) {
      existing.count += 1;
    } else {
      order.push(id);
      byId.set(id, { mainCardId: id, count: 1, zone, imageFile: c.thumbnail_url });
    }
  }
  return order.map((id) => byId.get(id)!);
}

export function normalizeDeck(
  deckId: string,
  raw: RawDeckSource,
  source: DeckSourceKind
): DeckModel {
  return {
    deckId,
    deckName: raw.name,
    cards: [
      ...groupZone(raw.main_cards, "main"),
      ...groupZone(raw.gr_cards ?? [], "gr"),
      ...groupZone(raw.hyper_spatial_cards ?? [], "hyperSpatial"),
    ],
    sortMode: {
      main: raw.main_sort_mode ?? "byCost",
      gr: raw.gr_sort_mode ?? "byCost",
      hyperSpatial: raw.hyper_spatial_sort_mode ?? "byCost",
    },
    flags: { dorumagedon: !!raw.dorumagedon, zeron: !!raw.zeron },
    publishStatus: raw.publish_status,
    source,
  };
}
