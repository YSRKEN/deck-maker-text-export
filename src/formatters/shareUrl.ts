import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";

export function formatShareUrl(model: DeckModel, _opts: FormatOptions): string {
  if (model.publishStatus && model.publishStatus !== "public") {
    return "このデッキは非公開のため共有URLは作成できません。";
  }
  return `https://deck-maker.com/dm/decks/${model.deckId}/`;
}
