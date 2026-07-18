import type { Civilization, DeckModel } from "./types";

export interface RawCard {
  main_card_id: number;
  name: string;
  name_ruby?: string;
  cost?: number | null;
  is_light?: boolean;
  is_water?: boolean;
  is_dark?: boolean;
  is_fire?: boolean;
  is_nature?: boolean;
  is_zero?: boolean;
  sub_types?: { name: string }[];
  image_paths?: string[];
}

const CIV_FLAGS: [keyof RawCard, Civilization][] = [
  ["is_light", "light"],
  ["is_water", "water"],
  ["is_dark", "dark"],
  ["is_fire", "fire"],
  ["is_nature", "nature"],
  ["is_zero", "zero"],
];

function civilizationsOf(card: RawCard): Civilization[] {
  return CIV_FLAGS.filter(([flag]) => card[flag]).map(([, civ]) => civ);
}

export function enrichDeck(model: DeckModel, cards: RawCard[]): DeckModel {
  const byId = new Map<number, RawCard>(cards.map((c) => [c.main_card_id, c]));
  return {
    ...model,
    cards: model.cards.map((dc) => {
      const info = byId.get(dc.mainCardId);
      if (!info) return dc;
      return {
        ...dc,
        name: info.name,
        ruby: info.name_ruby || undefined,
        cost: info.cost ?? null,
        civilizations: civilizationsOf(info),
        subTypes: (info.sub_types ?? []).map((s) => s.name),
      };
    }),
  };
}
