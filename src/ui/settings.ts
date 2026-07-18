import type { FormatId, Detail } from "../formatters";

export interface Settings {
  format: FormatId;
  detail: Detail;
  header: boolean;
  separator: string;
  csvDelimiter: "," | "\t";
}
export const DEFAULT_SETTINGS: Settings = {
  format: "readable",
  detail: "nameOnly",
  header: false,
  separator: "\n",
  csvDelimiter: ",",
};

export async function loadSettings(): Promise<Settings> {
  const got = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(got as Partial<Settings>) };
}
export async function saveSettings(s: Settings): Promise<void> {
  await chrome.storage.sync.set(s);
}
