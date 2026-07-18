// 設定はデッキ編集画面の右上パネルに統合され、変更は自動保存される。
// このポップアップは操作場所を案内するだけの軽量な画面。
const app = typeof document !== "undefined" ? document.getElementById("app") : null;
if (app) {
  app.innerHTML = `
    <p style="margin:0 0 8px;line-height:1.7">
      デッキの<b>編集画面</b>を開くと、右上に<b>書き出しパネル</b>が表示されます。
    </p>
    <p style="margin:0;line-height:1.7;color:#555">
      形式などの設定はそのパネル内で変更でき、<b>変更は自動保存</b>されます。
      「クリップボードにコピー」または「ファイルに保存」で書き出せます。
    </p>`;
}
