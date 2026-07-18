import type { DeckModel } from "../domain/types";
import type { FormatOptions } from "./index";
import { totalCount, specialNames } from "./index";

export function formatJson(model: DeckModel, _opts: FormatOptions): string {
  return JSON.stringify(
    {
      deckId: model.deckId,
      deckName: model.deckName,
      total: totalCount(model),
      publishStatus: model.publishStatus,
      flags: model.flags,
      special: specialNames(model),
      cards: model.cards.map((c) => ({
        zone: c.zone,
        mainCardId: c.mainCardId,
        count: c.count,
        name: c.name,
        cost: c.cost,
        civilizations: c.civilizations,
        subTypes: c.subTypes,
      })),
    },
    null,
    2
  );
}
