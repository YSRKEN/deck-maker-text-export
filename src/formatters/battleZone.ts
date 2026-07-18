import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { specialImportNames } from "./index";

/**
 * battlezonedm.com の Deck Builder が Import で受け付ける「名前リスト」形式。
 * - 1 行 = `<枚数> <カード名>`。Battle Zone が日本語名を fuzzy マッチし、
 *   GR/超次元はカード種別で自動振り分けするため、全ゾーンをフラットに列挙する。
 * - 先頭に `Name:` 行でデッキ名を渡せる。ツインパクトの `A/B` はそのまま（Battle Zone が両面を試す）。
 * - 特殊カード（ドルマゲドン/零龍）は Battle Zone がマッチできる正式名で出す。
 * 実機（Battle Zone の parseDeckExportText）で全マッチを確認済み。
 */
export function formatBattleZone(model: DeckModel, _opts: FormatOptions): string {
  const lines: string[] = [];
  // DECK MAKER のデッキ名末尾に付く " (https://…)" は取り除く
  const name = (model.deckName ?? "").replace(/\s*\(https?:\/\/[^)]*\)\s*$/, "").trim();
  if (name) lines.push(`Name: ${name}`);
  for (const c of model.cards) {
    if (c.name) lines.push(`${c.count} ${c.name}`); // 名前未解決のカードは import できないので除外
  }
  for (const importName of specialImportNames(model)) {
    lines.push(`1 ${importName}`);
  }
  return lines.join("\n");
}
