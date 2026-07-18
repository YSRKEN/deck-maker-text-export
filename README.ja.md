# deck-maker-text-export

[English](README.md) | 日本語

[DECK MAKER](https://deck-maker.com/) で組んだデュエル・マスターズのデッキを、
複数の形式で **テキスト**として書き出す Chrome 拡張機能（Manifest V3）です。
画像や PDF を使わずにデッキを共有したり、他ツールへ取り込んだりできます。

DECK MAKER のデッキ編集画面に小さなパネル（右上）を追加します。準備が整ったら、
形式を選んで **クリップボードにコピー** または **ファイルに保存** を押すだけです。

## 対応形式

| 形式 | 出力 |
|------|------|
| 可読リスト | 1 行 `4 <カード名>`。GR/超次元/特殊があるときは `■メイン / ■GR / ■超次元 / ■特殊` の見出し付き。 |
| CSV / TSV | 表計算向け。GR/超次元/特殊があるとき `zone` 列を追加。列ヘッダーは任意。 |
| JSON | 構造化データ。各カードに `zone`、加えて `special` と `flags`。 |
| BATTLE ZONE形式 | [battlezonedm.com](https://battlezonedm.com/) の Deck Builder の Import に取り込める名前リスト（日本語名で fuzzy マッチ）。 |
| 共有URL | 公開デッキの URL（公開デッキのみ）。 |

対応ゾーン・特殊カード:**メイン / GR / 超次元**、および DECK MAKER がフラグで
保持する **ドルマゲドン（禁断）** と **零龍**。ツインパクト（`A/B`）はそのまま。
文明は日本語表記（光/水/闇/火/自然/ゼロ）。

## インストール（Release から）

1. [Releases](https://github.com/YSRKEN/deck-maker-text-export/releases) ページから
   最新の `deck-maker-text-export-vX.Y.Z.zip` をダウンロードして解凍します。
2. `chrome://extensions` を開き、右上の **デベロッパーモード** をオンにします。
3. **パッケージ化されていない拡張機能を読み込む** をクリックし、解凍した
   `deck-maker-text-export` フォルダを選びます。

Chrome / Brave / Edge（Chromium 系・Manifest V3）で動作します。

## 使い方

1. DECK MAKER にログインし、デッキの **編集** 画面
   （`https://deck-maker.com/dm/decks/<id>/edit/`）を開きます。
2. 右上にパネルが出ます。4 つのランプ — **編集画面 / ログイン済み / 接続先を検出 /
   デッキ取得OK** — がすべて点灯するとアクションが有効になります。
3. 形式（と詳細度など）を選び、**クリップボードにコピー** または **ファイルに保存**。
   設定は自動保存されます。

### 注意

- **BATTLE ZONE への取り込み:** コピーしたテキストは、battlezonedm.com の Deck
  Builder で **カードデータベースが読み込まれた後**（＝ビルダーが開いてカードが
  表示された状態）に Import してください。開いた直後だと名前のマッチ率が下がります。
- **共有URL** は公開デッキのみ生成されます（非公開デッキは案内を表示）。
- ログイン用トークンは自分のデッキを取得するためにページ上でメモリ内でのみ読み取り、
  保存やログ出力は一切しません。

## 仕組み

レンダリング済みページのスクレイピングには依存しません。DECK MAKER アプリと同じ
方法でデッキを読み取ります:サイトのバンドルから API エンドポイントを発見し、
IndexedDB の Firebase 認証トークンをメモリ内でのみ読み取り、プライベートデッキ API で
デッキを取得し、公開カード API でカード名を解決します。すべて content script の
ページ文脈で動き、サーバー側の構成はありません。

## ソースからのビルド

Node 18 以上が必要です。

```bash
npm install
npm run build      # 読み込み可能な拡張を dist/ に出力
npm test           # ユニットテスト（Vitest）
npm run typecheck  # tsc --noEmit
```

その後、`dist/` を「パッケージ化されていない拡張機能」として読み込みます（上記参照）。

## ライセンス

[MIT](LICENSE)。本ツールは非公式のファンメイドであり、DECK MAKER・battlezonedm.com・
ウィザーズ / タカラトミーとは関係ありません。
