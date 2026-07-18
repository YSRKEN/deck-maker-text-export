export type Civilization = "light" | "water" | "dark" | "fire" | "nature" | "zero";

export interface RawMainCard {
  main_card_id: number;
  thumbnail_url?: string;
  large_image_url?: string;
}
export interface RawDeckSource {
  name?: string;
  main_cards: RawMainCard[];
  gr_cards?: RawMainCard[];
  hyper_spatial_cards?: RawMainCard[];
  main_sort_mode?: string;
  gr_sort_mode?: string;
  hyper_spatial_sort_mode?: string;
  dorumagedon?: boolean;
  zeron?: boolean;
  publish_status?: string;
}

export type Zone = "main" | "gr" | "hyperSpatial";

export interface DeckCard {
  mainCardId: number;
  count: number;
  zone: Zone;
  name?: string;
  ruby?: string;
  cost?: number | null;
  civilizations?: Civilization[];
  subTypes?: string[];
  imageFile?: string;
}

export type DeckSourceKind = "activeFetch" | "networkIntercept" | "localStorage" | "dom";

export interface DeckModel {
  deckId: string;
  deckName?: string;
  cards: DeckCard[];
  sortMode: { main: string; gr: string; hyperSpatial: string };
  flags: { dorumagedon: boolean; zeron: boolean };
  publishStatus?: string;
  source: DeckSourceKind;
}
