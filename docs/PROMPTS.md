# 素材プロンプト集（剣と魔法の世界）

必要な素材はすべて登録済みです。
ここにあるプロンプトは、描き直したいとき用です。

できた画像はダウンロードフォルダに置いて Claude Code に伝えるだけ。切り抜きと登録はこちらでやります。

---

## ① 背景（16:9、高画質）

ステージごとに**新しいチャット**を開き、2枚作ります。

### 手順1：完成図を作る

剣士の画像を添付して、`<ステージ>` を差し替えます。

```
Create a background for a 2D side-scrolling action runner game. The attached swordsman is the hero: match his anime cel-shaded art style, but do NOT draw him or any other character. 16:9, no text, no UI.

WORLD: <ステージ>

STYLE: high-quality anime fantasy game background, clean painterly cel shading, beautiful light, strong depth. Distance is pale and hazy, the middle ground is clearer. Keep contrast and saturation slightly low so a dark-armored hero stands out in front.

LAYOUT: exact side view, no vanishing point. A flat horizontal path runs along the bottom 20% of the image. Keep the band from 45% to 80% of the height open and uncluttered, because the gameplay happens there. Put one similar large object (a tree, trunk or pillar) close to both the left edge and the right edge, standing at the same height, so the image can be looped horizontally.
```

| | `<ステージ>` に入れる文 |
|---|---|
| 1 風の草原 | `A bright windy grassland on a clear morning. Blue sky with big white clouds, distant snow-capped mountains and a white castle with blue roofs, rolling green hills with scattered trees and old stone ruins, a grassy dirt path with small flowers.` |
| 2 精霊の森 | `A mystical ancient forest at dusk. Teal and soft green light shafts through the canopy, giant hazy tree trunks in the distance, glowing turquoise and violet mushrooms, floating spirit lights, a mossy path with twisted roots.` |
| 3 月夜の魔王城 | `The demon king's castle at night. Deep indigo and violet sky with a huge pale moon, a towering black gothic castle with orange lit windows, jagged mountains, broken stone pillars, dead trees and glowing purple crystals, a stone brick path.` |

### 手順2：同じチャットで「遠くだけの絵」を作る

完成図が出たら、続けてこれを送ります。

```
Edit this exact image: remove all the nearby objects (trees, trunks, ruins, pillars, walls, mushrooms, crystals, rocks, plants). Keep only the sky, the distant scenery and plain empty ground, in exactly the same position, colors and lighting. Naturally paint in whatever was hidden behind the removed objects.
```

できた**2枚**をダウンロードに置いて Claude Code に伝えれば、奥行きのある3層（空と遠景・中景・地面）に分けて組み込みます。

---

## ② 障害物・アイテム（2枚だけ）

剣士の画像を添付して、縦横比 **16:9** で1枚ずつ作ります。**1枚に何個も並んで出てくるのが正解**です。切り分けは Claude Code がやるので、ダウンロードに置いて伝えてください。

### 障害物（3個で1枚）

```
Create a sprite sheet of exactly 3 separate 2D game obstacles, in the same anime cel-shaded art style as the attached swordsman: clean dark outline, crisp shading. Do NOT draw the swordsman. Place them in one row from left to right with wide empty gaps, never touching or overlapping. Exact side view, each one complete and not cropped. The background is one flat solid pure green (#00FF00) everywhere. No green on the objects. No shadow, no floor, no glow spreading onto the background, no text, no borders.

LEFT: a trap of three sharp dark-iron spikes pointing up from a low wooden base, spike tips red hot. About as wide as it is tall.
CENTER: a tall narrow ancient stone golem totem standing upright, horned demon head on top with red eyes, a red rune carved on its body. Very slim, height about 2.5 times its width.
RIGHT: a heavy spiked black iron ball hanging at the bottom of a long straight vertical iron chain. The chain goes straight up and reaches the top edge of the image.
```

### アイテム（5個で1枚）

```
Create a sprite sheet of exactly 5 separate 2D game items, in the same anime cel-shaded art style as the attached swordsman: clean dark outline, crisp shading, glossy highlights. Do NOT draw the swordsman. Place them in one row from left to right, all the same size, with wide empty gaps, never touching. Seen from the front, each one complete and not cropped, simple shapes that are readable at very small size. The background is one flat solid pure green (#00FF00) everywhere. No green on the items. No shadow, no floor, no glow spreading onto the background, no text, no borders.

1: a shiny gold coin with a small sword emblem in the center.
2: a large brilliant-cut sapphire blue gem.
3: a round glass potion flask with a cork, completely filled with opaque bright red liquid.
4: a red horseshoe magnet with silver tips pointing down and a small blue lightning spark between the tips.
5: a golden star-shaped magic emblem with an orange orb in the center.
```

---

## ③ タイトルロゴ → `logo`（16:9）

日本語がくずれることがあるので、字が正しいものが出るまで作り直してください。

```
A game title logo with the Japanese text "蒼剣ダッシュ". Bold dynamic heroic lettering slanted to the right, "蒼剣" in glowing ice blue, "ダッシュ" in white, thick dark navy outline. A glowing blue sword crosses behind the letters, with a few small sharp blue lightning sparks and no soft glow around the logo. The background is one flat solid pure green (#00FF00), no green on the logo. Write the text exactly as given, no other text.
```

---

## ④ 落とし穴（ステージごとに1枚、計3枚）

**各ステージの「遠くだけの絵」（①の手順2でできた絵）を1枚ずつ添付**して、同じ文を送ります。ステージ1は「遠くだけの絵」が無いので、完成図（草原の絵）をそのまま添付します。穴が1つ空いた絵が出てくれば正解です。切り抜きは Claude Code がやります。

```
Edit this image. Open ONE wide deep pit in the ground, centered horizontally, about one third of the image width. The pit cuts completely through the ground, from the far edge of the path at the top all the way down to the bottom edge of the image, so there is no way to walk around it. The left and right sides of the pit are natural broken, crumbling edges made of the same material as the ground in this image (grass and soil with hanging roots, mossy stones, or cracked paving stones), seen from the front and slightly above. Inside, the rough walls fade quickly into pure black darkness, with no bottom visible. The ground on both sides stays flat and at exactly the same height. Keep the art style, colors, lighting, camera angle and everything else in the image exactly the same. No characters, no bridge, no water, no text.
```

---

## 動きを足す・作り直すとき（動画）

剣士の画像を添付します。**1本に複数の動きを入れても大丈夫**です（スタジオのフィルム帯をドラッグして切り分け）。

```
2D game character animation of the attached swordsman on a flat solid chroma key green background. Static locked-off camera, no zoom. He stays at the center of the frame, same size, always facing right. No dust, no sparks, no speed lines, no shadow, no text. He holds the glowing sword the whole time.

<動き>
```

| 動き | 入れる文 |
|---|---|
| 走る | `He runs in place on an invisible treadmill for the whole video, a fast perfectly repeating run cycle with a constant rhythm.` |
| ジャンプ | `In place: he springs up with knees tucked and scarf flying, then extends his legs and lands, returning to the running pose.` |
| スライド | `A long low baseball slide, feet first to the right, body leaning far back, held for 3 seconds while only the scarf flutters.` |

### スタジオで困ったとき

| 困ったこと | 直し方 |
|---|---|
| 足元に土煙が残る | 「足元の土煙を消す」にチェック |
| 火花などが散らばる | 「消すゴミの大きさ」を30%くらいに上げる |
| ふちに緑が残る | 「フチ削り」か「抜く強さ」を上げる |
| 体の一部が消える | 「抜く強さ」を下げる |
| キャラが左右に流れる / 勝手に跳ぶ | 「横ブレを止める」「縦の動きを止める」 |
| 速さが合わない | 「再生の速さ」を変える（動画の作り直しは不要） |
