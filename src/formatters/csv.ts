import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { displayName, civWord } from "./index";

function esc(value: string, delim: string): string {
  if (value.includes(delim) || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function formatCsv(model: DeckModel, opts: FormatOptions): string {
  const d = opts.csvDelimiter;
  const withInfo = opts.detail === "withInfo";
  const header = withInfo
    ? ["count", "name", "cost", "civilizations", "subTypes"]
    : ["count", "name"];
  const rows = model.cards.map((c) => {
    const base = [String(c.count), displayName(c)];
    if (!withInfo) return base;
    return [
      ...base,
      c.cost != null ? String(c.cost) : "",
      civWord(c.civilizations),
      (c.subTypes ?? []).join("|"),
    ];
  });
  // ヘッダー行は「ヘッダーを付ける」が ON のときだけ付与
  const table = opts.header ? [header, ...rows] : rows;
  return table.map((cols) => cols.map((v) => esc(v, d)).join(d)).join("\n");
}
