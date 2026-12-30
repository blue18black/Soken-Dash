# 蒼剣ダッシュ

<img src="assets/app/192.png" width="96" alt="蒼剣ダッシュ のアイコン">

光る剣を持つ青い剣士が駆け抜ける、横スクロール・ランゲーム。インストール不要（Node.js だけ使用）。

- Cloudflare: https://soken-dash.pages.dev/
- GitHub Pages: https://blue18black.github.io/Soken-Dash/

中身は同じです。どちらも `main` に push すると自動で更新されます。ベスト記録は、開いたURLごとに別々に残ります。

```
npm start      # ゲーム: http://localhost:5173/   素材スタジオ: http://localhost:5173/tools/studio.html
npm test       # ルールと画像処理のテスト
```

- 素材の作り方とプロンプト: [docs/PROMPTS.md](docs/PROMPTS.md)
- 操作: ジャンプ Space / ↑ / 画面左（空中でもう1回）、スライド ↓長押し / 画面右、ポーズ Esc、消音 M

## ダウンロードして遊ぶ

上のページを開き、ブラウザのメニューの「ホーム画面に追加」や「アプリをインストール」で、スマホやパソコンに入れられます。中身はブラウザ版と同じで、横向きの全画面で開きます。電波があるときに一度アプリを開いておくと、電波がないときも遊べます。

ブラウザのまま遊ぶときも、スマホでは画面を押すと全画面になります(iPhone の Safari は対応していないことがあります。ホーム画面に追加すると全画面になります)。

## ファイル

| 場所 | 中身 |
|---|---|
| `src/config.js` | 速さ・ジャンプ力・体力などの調整値 |
| `src/course.js` | 障害物の並び |
| `src/sim.js` | ゲームのルール |
| `src/render.js` / `src/art.js` | 描画 / 仮素材の絵 |
| `src/imaging.js` / `tools/` | 緑背景抜き・ループ検出 / 素材スタジオ |
| `src/app.js` / `sw.js` / `manifest.webmanifest` | 全画面とダウンロードの仕組み |
| `assets/app/` | アプリのアイコンと、リンクを送ったときに出る絵。`tools/make_app_icon.py` で作る |
| `assets/` | スタジオから登録した素材（無いものは仮素材で動く） |
