import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { displayName, civWord, zoneGroups } from "./index";

export function formatReadable(model: DeckModel, opts: FormatOptions): string {
  const groups = zoneGroups(model);
  const multiZone = groups.length > 1; // GR/超次元がある時だけゾーン見出しを付ける
  const lines: string[] = [];
  for (const g of groups) {
    if (multiZone) lines.push(`■${g.label} (${g.count})`);
    for (const c of g.cards) {
      let line = `${c.count} ${displayName(c)}`;
      if (opts.detail === "withInfo") {
        const bits: string[] = [];
        if (c.cost != null) bits.push(`コスト${c.cost}`);
        const civ = civWord(c.civilizations);
        if (civ) bits.push(civ);
        if (bits.length) line += ` (${bits.join("/")})`;
      }
      lines.push(line);
    }
  }
  return lines.join(opts.separator);
}
