import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { displayName, civWord, zoneGroups, specialNames, SPECIAL_LABEL } from "./index";

export function formatReadable(model: DeckModel, opts: FormatOptions): string {
  const groups = zoneGroups(model);
  const specials = specialNames(model);
  // 複数セクション（ゾーン＋特殊）がある時だけ見出しを付ける
  const multiSection = groups.length + (specials.length ? 1 : 0) > 1;
  const lines: string[] = [];
  for (const g of groups) {
    if (multiSection) lines.push(`■${g.label} (${g.count})`);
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
  if (specials.length) {
    if (multiSection) lines.push(`■${SPECIAL_LABEL} (${specials.length})`);
    for (const name of specials) lines.push(`1 ${name}`);
  }
  return lines.join(opts.separator);
}
