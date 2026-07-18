import type { DeckModel, DeckCard, Civilization, Zone } from "../domain/types";
import { formatReadable } from "./readable";
import { formatCsv } from "./csv";
import { formatJson } from "./json";
import { formatShareUrl } from "./shareUrl";
import { formatBattleZone } from "./battleZone";

export type FormatId = "readable" | "csv" | "json" | "shareUrl" | "battleZone";
export type Detail = "nameOnly" | "withInfo";
export interface FormatOptions {
  detail: Detail;
  separator: string;
  header: boolean;
  csvDelimiter: "," | "\t";
}
export type Formatter = (model: DeckModel, opts: FormatOptions) => string;

export const DEFAULT_FORMAT_OPTIONS: FormatOptions = {
  detail: "nameOnly",
  separator: "\n",
  header: false,
  csvDelimiter: ",",
};

const FORMATTERS: Record<FormatId, Formatter> = {
  readable: formatReadable,
  csv: formatCsv,
  json: formatJson,
  shareUrl: formatShareUrl,
  battleZone: formatBattleZone,
};

export function getFormatter(id: FormatId): Formatter {
  return FORMATTERS[id];
}

export function totalCount(model: DeckModel): number {
  return model.cards.reduce((a, c) => a + c.count, 0);
}
export function displayName(card: { name?: string; mainCardId: number }): string {
  return card.name ?? `[id:${card.mainCardId}]`;
}

/** 文明の日本語表記 */
const CIV_JA: Record<Civilization, string> = {
  light: "光",
  water: "水",
  dark: "闇",
  fire: "火",
  nature: "自然",
  zero: "ゼロ",
};

/** 文明配列を日本語で区切りなし連結する（例: 光水） */
export function civWord(civs?: Civilization[]): string {
  return (civs ?? []).map((c) => CIV_JA[c]).join("");
}

/** ゾーンの日本語表記 */
export const ZONE_LABELS: Record<Zone, string> = {
  main: "メイン",
  gr: "GR",
  hyperSpatial: "超次元",
};
const ZONE_ORDER: Zone[] = ["main", "gr", "hyperSpatial"];

export interface ZoneGroup {
  zone: Zone;
  label: string;
  cards: DeckCard[];
  count: number;
}

/** カードを「メイン→GR→超次元」の順にゾーン別グループへ分ける（空ゾーンは除外） */
export function zoneGroups(model: DeckModel): ZoneGroup[] {
  return ZONE_ORDER.map((zone) => {
    const cards = model.cards.filter((c) => c.zone === zone);
    return { zone, label: ZONE_LABELS[zone], cards, count: cards.reduce((a, c) => a + c.count, 0) };
  }).filter((g) => g.cards.length > 0);
}

/**
 * ドルマゲドン / 零龍 はカードデータではなくフラグで表現されるため、
 * フラグが立っている特殊カードの表示名を返す（無ければ空配列）。
 */
export const SPECIAL_LABEL = "特殊";
// name: パネル/可読/CSV/JSON の表示名 / importName: Battle Zone がマッチできる正式カード名
const SPECIAL_CARDS: { flag: "dorumagedon" | "zeron"; name: string; importName: string }[] = [
  { flag: "dorumagedon", name: "ドルマゲドン", importName: "伝説の禁断 ドキンダムX" },
  { flag: "zeron", name: "零龍", importName: "零龍" },
];
export function specialNames(model: DeckModel): string[] {
  return SPECIAL_CARDS.filter((s) => model.flags[s.flag]).map((s) => s.name);
}
/** Battle Zone インポート用の正式カード名（表示名とは別） */
export function specialImportNames(model: DeckModel): string[] {
  return SPECIAL_CARDS.filter((s) => model.flags[s.flag]).map((s) => s.importName);
}
