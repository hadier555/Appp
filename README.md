# Color Sort Mania

An offline-first mobile color-sorting puzzle game built with HTML5 Canvas 2D, SVG, CSS gradients, Web Audio API, and an Android WebView wrapper implementing the `window.GameBridge` ads contract.

## Game Modes & Skins

1. **Classic Sort**
   - *Glossy Marbles*: Clear glass tubes with 3D specular marbles on a deep navy backdrop.
   - *Candy Pop*: Rounded candy jars with swirled candy balls on a pastel pink and mint backdrop.
2. **Water Sort (Liquid Pour)**
   - *Neon Lab*: Glowing test tubes with rising bubbles and neon liquid layers.
   - *Fresh Juice*: Tapered juice glasses with fruity liquid layers and wavy surfaces.
3. **Mystery Sort**
   - *Royal Gems*: Faceted cut gemstones on purple velvet with hidden `?` items that flip open as they reach the top.
   - *Galaxy Orbs*: Glowing ringed planet orbs against an animated starfield.
4. **Time Rush**
   - *Arcade Neon*: Synthwave perspective grid, sunset glow, and neon energy tubes with a countdown bar and tube-completion time combos (`+3s`).
   - *Gold Rush*: Gold-rimmed vault tubes and jewel-centered coin medallions.
5. **Screw Sort (Featured: BEST GAME — 1000 Levels)**
   - *Workshop Steel*: Brushed steel pegboard, 3D beveled toolboxes, glossy anodized screws, and translucent extruded plates.
   - *Warm Timber*: Oak wood board and bright craft bolts. Unscrew matching bolts into toolboxes, chain-drain buffer holes, and drop plates to clear layers.
6. **Candy Match (Featured: HOT 500 — 500 Levels)**
   - *Sugar Kingdom*: 8x8 glossy jelly match-3 board with Striped Candies, Wrapped Bombs, Color Bombs, combo cascades, frosted jelly tiles, and Lollipop Hammer / +5 Moves boosters.
   - *Choco Factory*: Rich cocoa board and golden caramel sweets.
7. **Block Blast (Featured: NEW GAME — 1000 Levels)**
   - *Crystal Neon*: 8x8 glowing jewel block-fitting & line-clearing puzzle with drag-and-drop & tap placement, multi-line combos, 3x3 Bomb, Hint, and Refresh Tray boosters.
   - *Woodcraft*: Warm walnut board and bright toy blocks.
8. **Color Link (Featured: NEW GAME — 1000 Levels)**
   - *Cyber Pipes*: 5x5–8x8 luminous neon pipe-connecting puzzle with full-board Hamiltonian solvability, drag-to-connect & cut pipes, Undo, and Smart Hint.
   - *Candy Trails*: Velvet grid and bright frosted icing ribbons.

## `window.GameBridge` Usage

- Web bridge & browser mock fallback: `app/src/main/assets/js/bridge.js`
- Game UI integration (banner, interstitial gating on Win `NEXT`, rewarded actions, `gamebridge:back`, `gamebridge:pause`, `gamebridge:resume`, `gamebridge:banner`): `app/src/main/assets/js/main.js`
- Android WebView native bridge injection & test ad overlays: `app/src/main/java/com/example/MainActivity.kt`

Replace the test ad calls inside `MainActivity.kt` (`NativeJsBridge` / `ActiveNativeAd` handlers) with Google AdMob SDK calls when ready for production release.

## Configuration (`config.js`)

All tunable settings live in `app/src/main/assets/config.js`:
- `GAME_NAME`, `APP_VERSION`, `PRIVACY_URL`
- `ITEM_COLORS` (12 high-contrast colors + color-blind symbol shapes)
- `DIFFICULTY_TABLE` (level ranges to color counts & empty tubes)
- `COIN_PRICES` (action costs, skin unlock cost, win/daily rewards)
- `AD_DEFAULTS` (`adsEnabled`, `interstitialEvery`, `interstitialMinGapSec`, `firstInterstitialLevel`)
