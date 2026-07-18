import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { displayName, civWord } from "./index";

export function formatReadable(model: DeckModel, opts: FormatOptions): string {
  const lines: string[] = [];
  for (const c of model.cards) {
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
  return lines.join(opts.separator);
}
