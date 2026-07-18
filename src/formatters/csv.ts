import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { displayName, civWord, ZONE_LABELS, specialNames, SPECIAL_LABEL } from "./index";

function esc(value: string, delim: string): string {
  if (value.includes(delim) || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function formatCsv(model: DeckModel, opts: FormatOptions): string {
  const d = opts.csvDelimiter;
  const withInfo = opts.detail === "withInfo";
  const specials = specialNames(model);
  // GR/超次元/特殊がある時だけ先頭に zone 列を足す
  const hasZones = model.cards.some((c) => c.zone !== "main") || specials.length > 0;
  const baseHeader = withInfo
    ? ["count", "name", "cost", "civilizations", "subTypes"]
    : ["count", "name"];
  const header = hasZones ? ["zone", ...baseHeader] : baseHeader;
  const rows = model.cards.map((c) => {
    const cells = [String(c.count), displayName(c)];
    if (withInfo) {
      cells.push(
        c.cost != null ? String(c.cost) : "",
        civWord(c.civilizations),
        (c.subTypes ?? []).join("|")
      );
    }
    return hasZones ? [ZONE_LABELS[c.zone], ...cells] : cells;
  });
  // ドルマゲドン / 零龍（フラグ由来の特殊カード）
  for (const name of specials) {
    const cells = ["1", name];
    if (withInfo) cells.push("", "", "");
    rows.push([SPECIAL_LABEL, ...cells]);
  }
  // ヘッダー行は「ヘッダーを付ける」が ON のときだけ付与
  const table = opts.header ? [header, ...rows] : rows;
  return table.map((cols) => cols.map((v) => esc(v, d)).join(d)).join("\n");
}
