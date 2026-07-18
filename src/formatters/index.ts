import type { DeckModel, Civilization } from "../domain/types";
import { formatReadable } from "./readable";
import { formatCsv } from "./csv";
import { formatJson } from "./json";
import { formatShareUrl } from "./shareUrl";

export type FormatId = "readable" | "csv" | "json" | "shareUrl";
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
