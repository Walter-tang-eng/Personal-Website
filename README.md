# Walter · Game design & development

[English portfolio](https://walter-tang-eng.github.io/Personal-Website/?lang=en) · [中文主页](https://walter-tang-eng.github.io/Personal-Website/?lang=zh) · [Résumé](https://walter-tang-eng.github.io/Personal-Website/?lang=en#resume)

I built *PolyU Campus 3D* around the walk from Hung Hom Station into The Hong Kong Polytechnic University. Pick a stop to see a gameplay clip and read why I designed that moment the way I did.

- [Campus tour](https://walter-tang-eng.github.io/Personal-Website/?lang=en#work) — explore five stops. Compare daylight, sunset and rain at the footbridge, Innovation Tower and the outdoor pool. The résumé has an interactive gallery of 18 locations.
- [Black Room](https://walter-tang-eng.github.io/Personal-Website/lab/?lang=en) · [黑屋试玩](https://walter-tang-eng.github.io/Personal-Website/lab/?lang=zh) — move freely in a 3D room, switch weapons and test limb damage against the [Mad Fool](https://walter-tang-eng.github.io/Personal-Website/black-room/?lang=en&target=mad) or [Crawler](https://walter-tang-eng.github.io/Personal-Website/black-room/?lang=en&target=crawler). Contains blood, dismemberment and sudden attacks.
- [Gameplay](https://walter-tang-eng.github.io/Personal-Website/?lang=en&t=82) — jump to the sports hall. The full film includes English and Chinese scene captions. Use the player’s share button to link to any second.
- **Meet Yuan** — tap the guide robot for 28 bilingual lines across five stops and two weather changes.

## Media

[Full gameplay film](assets/campus-film.mp4) · [Bridge at sunset](assets/vista-gold.mp4) · [Social preview](assets/walter-preview.jpg)

The selected stop plays a short muted loop while in view. Visitors who prefer reduced motion or data saving see a still frame and can opt in with the play button. The horror encounter also starts muted. Select Sound to enable gunfire and reload effects.

Black Room is a standalone Godot WebGL 2 build. Only the encounter pages load the game files (around 64 MB before transfer compression). Use WASD to move, the mouse to look, E for the flashlight, left click to fire, right click to aim, 1 and 2 to switch weapons, R to reload, T to reset, Tab to open or close the controls guide and Esc to pause. On a phone, use the on-screen controls in landscape. [Godot license](black-room/godot-license.txt) · [Credits](black-room/godot-copyright.txt) · Concrete textures by Poly Haven.

## 维护

站点使用原生 HTML、CSS 和 JavaScript，无需构建。修改简历后，切换到对应语言，在浏览器中打印为 A4 PDF，关闭页眉页脚，更新 `assets/Walter-Portfolio-ZH.pdf` 和 `assets/Walter-Portfolio-EN.pdf`。

游戏演示及画面由 [Walter-tang-eng](https://github.com/Walter-tang-eng) 提供。仓库包含作品集、演示素材和黑屋的独立网页发行版。游戏完整工程保留在私有环境。
