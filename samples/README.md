# Htmlの最小デモ

## head と body を持つページ

- 配布: [`build-html-page.sb3`](https://kubohiroya.github.io/turbowarp-html/samples/build-html-page.sb3)
- 起動: [TurboWarp Plus Editor](https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-html%2Fsamples%2Fbuild-html-page.sb3)
- 操作: 緑の旗を押します。
- 内容: 「ページを組み立てる」の上の口に見た目、下の口に見出しと段落を置いて、ページ全体のHTML文字列を生成
- 条件: 拡張をサンドボックスなしで読み込みます。
- 期待結果: HTML outputは`<!doctype html>`で始まり、`head`に`style`、`body`に`<h1>Demo</h1><p>Hello &lt;world&gt;</p>`が入ります。

## 値ブロックだけのカード

- 配布: [`build-html-card.sb3`](https://kubohiroya.github.io/turbowarp-html/samples/build-html-card.sb3)
- 起動: [TurboWarp Plus Editor](https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-html%2Fsamples%2Fbuild-html-card.sb3)
- 操作: 緑の旗を押します。
- 内容: `h1`・`p`・`render`で小さなカードのHTML文字列を生成
- 期待結果: HTML outputは`<h1>Demo</h1><p>Hello &lt;world&gt;</p>`になります。

`manifest.json`に拡張ID・JSパス・sandbox条件・期待結果を記録しています。
各サンプルの`project.json`と自作SVGを編集し、次のコマンドで再生成します。

```bash
pnpm run samples:build
pnpm run samples:check
pnpm run pages:build
```

Node.jsは`.nvmrc`指定版を使います。サンプル生成に追加依存はありません。
生成したSB3もコミットし、`_site/`のdocs・dist・SB3をPagesへ公開します。
拡張は検証対象JSをSB3へ同梱し、配布JSをそのまま使うため、TurboWarp Plus Editorでは確認画面なしに開きます。
sandbox互換の拡張はPages上のJSを参照します。

緑の旗で毎回入力から結果を生成します。停止してから再実行できます。

切戻しはサンプル・READMEリンク・Pages配信設定の追加をrevertします。
