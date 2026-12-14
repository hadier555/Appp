# Cube Master

An offline-first mobile puzzle & arcade game suite built with HTML5 Canvas 2D, SVG, CSS gradients, Web Audio API, and an Android WebView wrapper implementing the `window.GameBridge` ads contract.

## Game Modes & Tiered Shop

Each mode includes **5 escalating skin/weapon tiers** (`STARTER`, `PRO`, `ELITE`, `MYTHIC`, `LEGEND`) plus an in-game **Shop / Armory** shortcut so players can unlock and equip upgrades using earned Coins:

1. **Classic Sort** — Glass tubes, 3D marbles, and 5 escalating themes.
2. **Water Sort (Liquid Pour)** — Neon lab & juice pouring with liquid physics.
3. **Mystery Sort** — Hidden `?` gems & starfield themes revealed on top-layer flips.
4. **Time Rush** — Synthwave countdown speed-sorting with `+3s` tube combos.
5. **Screw Sort (1000 Levels)** — Layered translucent plates, bolts, and chain-drain toolboxes.
6. **Candy Match (500 Levels)** — 8x8 jelly match-3 with Striped/Wrapped/Color Bombs & Lollipop Hammer.
7. **Block Blast (1000 Levels)** — 8x8 block fitting & multi-line combos with 3x3 Bomb & Refresh Tray.
8. **Color Link (1000 Levels)** — 5x5–8x8 luminous Hamiltonian neon pipe puzzles.
9. **Ludo Arena** — Classic 2–4 player board combat with smart AI bots & 2x Fast mode.
10. **Cube 2048** — 4x4 tactical merging with responsive swipe controls & Smash Cube booster.
11. **State War (1000 Levels)** — Drag-to-conquer territory strategy sending all spare troops while keeping `1` garrison.
12. **Snake Arena (1000 Levels)** — Slither-style segmented 3D serpent arena with **Boost Dash**, **head-to-body crash loot dissolves**, and edge bot respawns.
13. **Gun Blaster (1000 Levels)** — *Shoot the Box*-inspired tactical shooter featuring **6 power-scaled weapons** (including the **Crown Neon AK-47**), **7 crate types** (`wood`, `steel`, `starvault`, `chest`, `tnt`, `?` mystery, `boss`), dotted aim ray + reticle, magazine ammo & auto-reload, `COMBO X{N}`, and coin bursts.

## GitHub Actions APK Builds & Save Backup

- Open **Settings** inside the app to configure your GitHub repository URL (default `https://github.com/hadier555/Appp`), jump directly to **GitHub Actions** to download built Debug APKs, or copy a full JSON backup of your progress.
- Automated Android Debug APK builds run via `.github/workflows/`.

## `window.GameBridge` & Configuration

- Web bridge & timeout-guarded mock/native wrapper: `app/src/main/assets/js/bridge.js`
- Android WebView main-thread bridge & ad overlays: `app/src/main/java/com/example/MainActivity.kt`
- Tunable economy, skin/weapon prices, upgrades, and levels: `app/src/main/assets/config.js`
