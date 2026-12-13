# best-turn-based-tactics-game-20261213
[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/backburner036-prog/best-turn-based-tactics-game-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/backburner036-prog/best-turn-based-tactics-game-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Gong Tempo — 12 Unit Classes, 6 Maps, 36 Abilities, One Archipelago Campaign.**
Turn-based tactics across Borobudur's stone terraces, Bromo's ash fields, Bali's rice
terraces, Lake Toba, the Komodo coast and the Batik Gate. Every action fills the
Resonance meter — the 4th action strikes the great Gong, healing and hastening your
war-band and stunning the nearest foe. Delay units to time the strike. 12 classes,
36 abilities, 8 terrains, 8 status effects, 3 enemy behaviours, 18 campaign upgrades.

## Run it
```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in a desktop browser
```

---
<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

## How to play

- Click a unit (or press **Tab**): blue tiles are its move range (terrain-cost BFS),
  red dashed tiles its attack range.
- Click a foe to see the **damage preview** (damage, hit %, crit %, terrain reasons),
  click again or press **Enter** to strike, **Esc** to cancel.
- Keys **1–3** arm abilities, **Space** ends the turn, **WASD/arrows** move the grid
  cursor. **Delay** reshuffles the turn-order ribbon so the Gong strike lands when
  you want it.
- Win by defeating every foe (or the Gate Warden boss, or reaching the temple gate)
  before the round limit. Medals, XP/levels and upgrade points persist in
  `localStorage` between missions.

## Features, by the numbers

- **12** unit classes — kris duelist, tombak spearman, panah archer, gamelan bard,
  dukun healer, dalang shadow, barong guardian, prau sailor, meriam cannon, kuda
  rider, silat monk, garuda sky-rider — each with its own stats, silhouette and icon.
- **6** campaign maps/missions with different layouts, objectives and enemy forces,
  ending in a two-phase boss at the Batik Gate.
- **36** named abilities (3 per class, active + passive) with combos: mark → bonus
  damage, push into volcanic ash, heal + shield, stun → crit.
- **8** terrains with real effects: plain, jungle (+evade), hill (+range/hit), rice
  terrace (slow), river (blocks, except flyers/swimmers), bridge, volcanic ash
  (burns), temple stone (+defence).
- **18** between-mission upgrades, plus XP/levels and per-mission medals.
- 8 status effects (burn, poison, stun, slow, shield, haste, blind, root), 3 enemy
  AI behaviours (charger, range-keeping skirmisher, two-phase boss), a codex,
  a battle log, and synthesized gamelan audio (WebAudio, no audio files).
- Fully offline static files under `game/` — no network requests, no libraries,
  hand-drawn canvas 2D. `?shot=1..4` renders deterministic screenshot states and
  `?autotest=1` runs an automated play-test.
