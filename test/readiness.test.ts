import { describe, it, expect } from "vitest";
import { evaluateReadiness } from "../src/services/readiness";

describe("evaluateReadiness", () => {
  it("all true → canCopy, all lamps on", () => {
    const r = evaluateReadiness({ loggedIn: true, onEditPage: true, endpointsReady: true, deckFetchable: true });
    expect(r.canCopy).toBe(true);
    expect(r.lamps.every((l) => l.on)).toBe(true);
  });

  it("logged out → cannot copy, provides guide", () => {
    const r = evaluateReadiness({ loggedIn: false, onEditPage: true, endpointsReady: true, deckFetchable: false });
    expect(r.canCopy).toBe(false);
    const lamp = r.lamps.find((l) => l.key === "loggedIn")!;
    expect(lamp.on).toBe(false);
    expect(lamp.guide).toContain("ログイン");
  });
});
