# deck-maker-text-export

English | [日本語](README.ja.md)

A Chrome extension (Manifest V3) that exports a Duel Masters deck built on
[DECK MAKER](https://deck-maker.com/) as **text**, in several formats — so you
can share a deck without a screenshot or PDF, or import it into another tool.

On the DECK MAKER deck-edit screen it adds a small panel (top-right). When it is
ready, pick a format and hit **Copy to clipboard** or **Save to file**.

## Formats

| Format | Output |
|--------|--------|
| Readable list | `4 <card name>` per line. Zones shown as `■メイン / ■GR / ■超次元 / ■特殊` when present. |
| CSV / TSV | Spreadsheet-friendly. `zone` column added when GR/超次元/特殊 are present. Optional column header. |
| JSON | Full structured data: each card with `zone`, plus `special` and `flags`. |
| BATTLE ZONE | A name list importable by the [battlezonedm.com](https://battlezonedm.com/) Deck Builder's Import (Japanese names, fuzzy-matched). |
| Share URL | The public deck URL (public decks only). |

Supported zones and special cards: **main / GR / 超次元 (hyper-spatial)**, plus
**ドルマゲドン (禁断)** and **零龍** which DECK MAKER stores as flags. Twinpact
cards (`A/B`) are kept as-is. Civilizations are shown in Japanese (光/水/闇/火/自然/ゼロ).

## Install (from a Release)

1. Download the latest `deck-maker-text-export-vX.Y.Z.zip` from the
   [Releases](https://github.com/YSRKEN/deck-maker-text-export/releases) page and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select the unzipped `deck-maker-text-export` folder.

Works on Chrome / Brave / Edge (Chromium, Manifest V3).

## Usage

1. Log in to DECK MAKER and open a deck's **edit** screen
   (`https://deck-maker.com/dm/decks/<id>/edit/`).
2. The panel appears at the top-right. When all four lamps are lit —
   **編集画面 / ログイン済み / 接続先を検出 / デッキ取得OK** — the actions are enabled.
3. Choose a format (and detail options), then **クリップボードにコピー** or **ファイルに保存**.
   Settings are saved automatically.

### Notes

- **BATTLE ZONE import:** paste the copied text into the battlezonedm.com Deck
  Builder's Import **after the card database has loaded** (i.e. once the builder
  is up and cards are visible). Importing during the very first load can lower
  the name-match rate.
- **Share URL** is only produced for public decks; private decks show a notice.
- Your login token is read from the page only in memory to fetch your own deck;
  it is never stored or logged.

## How it works

The extension does not rely on scraping the rendered page. It reads the deck the
same way the DECK MAKER app does: it discovers the API endpoints from the site's
own bundles, reads your Firebase auth token from IndexedDB (in memory only),
fetches the deck via the private deck API, and resolves card names through the
public card API. Everything runs in the content script's page context; there is
no server component.

## Build from source

Requires Node 18+.

```bash
npm install
npm run build      # outputs the loadable extension to dist/
npm test           # unit tests (Vitest)
npm run typecheck  # tsc --noEmit
```

Then load `dist/` as an unpacked extension (see above).

## License

[MIT](LICENSE). This is an unofficial, fan-made tool and is not affiliated with
DECK MAKER, battlezonedm.com, or Wizards / Takara Tomy.
