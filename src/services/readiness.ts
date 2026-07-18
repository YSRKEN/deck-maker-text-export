export type LampKey = "loggedIn" | "onEditPage" | "endpointsReady" | "deckFetchable";
export interface Lamp { key: LampKey; on: boolean; label: string; guide?: string }
export interface ReadinessInput {
  loggedIn: boolean;
  onEditPage: boolean;
  endpointsReady: boolean;
  deckFetchable: boolean;
}

const DEFS: { key: LampKey; label: string; guide: string }[] = [
  { key: "onEditPage", label: "編集画面", guide: "デッキの編集画面を開いてください。" },
  { key: "loggedIn", label: "ログイン済み", guide: "DECK MAKER にログインしてください。" },
  { key: "endpointsReady", label: "接続先を検出", guide: "ページを再読み込みしてください。" },
  { key: "deckFetchable", label: "デッキ取得OK", guide: "ページを再読み込みしてください。" },
];

export function evaluateReadiness(input: ReadinessInput): { lamps: Lamp[]; canCopy: boolean } {
  const lamps = DEFS.map((d) => {
    const on = input[d.key];
    return { key: d.key, label: d.label, on, guide: on ? undefined : d.guide };
  });
  return { lamps, canCopy: lamps.every((l) => l.on) };
}
