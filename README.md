# 蒼剣ダッシュ

光る剣を持つ青い剣士が駆け抜ける、横スクロール・ランゲーム。インストール不要（Node.js だけ使用）。

```
npm start      # ゲーム: http://localhost:5173/   素材スタジオ: http://localhost:5173/tools/studio.html
npm test       # ルールと画像処理のテスト
```

- 素材の作り方とプロンプト: [docs/PROMPTS.md](docs/PROMPTS.md)
- 操作: ジャンプ Space / ↑ / 画面左（空中でもう1回）、スライド ↓長押し / 画面右、ポーズ Esc、消音 M

| 場所 | 中身 |
|---|---|
| `src/config.js` | 速さ・ジャンプ力・体力などの調整値 |
| `src/course.js` | 障害物の並び |
| `src/sim.js` | ゲームのルール |
| `src/render.js` / `src/art.js` | 描画 / 仮素材の絵 |
| `src/imaging.js` / `tools/` | 緑背景抜き・ループ検出 / 素材スタジオ |
| `assets/` | スタジオから登録した素材（無いものは仮素材で動く） |
