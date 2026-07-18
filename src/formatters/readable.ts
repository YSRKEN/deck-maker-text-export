import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { displayName, totalCount } from "./index";

export function formatReadable(model: DeckModel, opts: FormatOptions): string {
  const lines: string[] = [];
  if (opts.header) {
    lines.push(`# ${model.deckName ?? model.deckId} (${totalCount(model)}枚)`);
  }
  for (const c of model.cards) {
    let line = `${c.count} ${displayName(c)}`;
    if (opts.detail === "withInfo") {
      const bits: string[] = [];
      if (c.cost != null) bits.push(`コスト${c.cost}`);
      if (c.civilizations?.length) bits.push(c.civilizations.join(","));
      if (bits.length) line += ` (${bits.join("/")})`;
    }
    lines.push(line);
  }
  return lines.join(opts.separator);
}
