import type { DeckModel } from "../domain/types";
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
