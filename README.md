[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiechao665-crypto/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiechao665-crypto/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

# Emberbound — a roguelike deckbuilder

Climb eight rows of ash and ember with a deck you build as you go. Read each
enemy's telegraphed intent, spend your Energy wisely, draft cards after every
battle, and face **Vorath, the Ashen King** at the top of the spire. Die, and
the mountain keeps your cards.

![Combat: hand, Energy, enemy intents](screenshots/1-combat.jpg)
![The map of rooms](screenshots/2-map.jpg)
![Drafting a card after an elite](screenshots/3-reward.jpg)
![The Ashen King](screenshots/4-boss.jpg)

## How to play

Serve the game folder and open it in a desktop browser — no build step, no
network requests, no external assets:

```sh
node serve.ts          # then open http://localhost:8080
```

- **Choose your path** up the node map: battles, elites (relic rewards),
  rest sites (heal or upgrade a card), shops, and mystery events, ending at
  the boss on floor 9.
- **Combat is turn-based.** You draw 5 cards and have 3 Energy each turn.
  Click a card to play it; cards that need a target highlight the enemies.
  Keys `1`–`9` play cards, `E` (or Space) ends your turn, `Esc` cancels.
- **Read the intents** above each enemy — attack numbers, Block, buffs and
  hexes are all shown before they happen, so every turn is a planning puzzle.
- **Build synergies:** Strength makes multi-hit cards sing, Vulnerable
  multiplies big blows, Poison melts high-HP elites, Dexterity turns cheap
  Guards into walls. Relics and potions bend the rules further.
- After each battle, **draft 1 of 3 cards** (or skip for gold — a lean deck
  draws its best cards more often). Spend gold in shops on cards, relics,
  potions and card removal. HP persists between rooms; rest sites are precious.

## Features

- Complete run structure: branching 8-row map + boss, win and lose screens
  with run statistics, seeded procedural map and encounters
- 26 cards (starter/common/uncommon/rare, all upgradeable), 9 relics,
  4 potions, 9 enemy types with weighted, telegraphed move sets
- Status effects: Block, Strength, Dexterity, Vulnerable, Weak, Poison,
  Thorns, Regen; exhaust, draw/discard cycling, AoE and multi-hit attacks
- Hand-drawn SVG creatures and card art, floating damage numbers, screen
  shake, ember particles, synthesized WebAudio sound effects (mutable)
- Pure, unit-tested combat math (`game/src/combat.js`) and map generation
  (`game/src/mapgen.js`); deterministic screenshot scenes via
  `?shot=combat|map|reward|boss`

## Layout

- `game/index.html` + `game/style.css` — page shell and all styling
- `game/src/cards.js` — card/relic/potion definitions (declarative effects)
- `game/src/enemies.js` — enemy templates, intents, SVG creature art
- `game/src/mapgen.js` — seeded run-map generation
- `game/src/combat.js` — pure damage/status/draw rules
- `game/src/render.js` — card, top-bar and badge rendering helpers
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/main.js` — game state, screens, input, screenshot scenes
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  `dossier.json`); `serve.ts` — local static server

## License

MIT — see [LICENSE](LICENSE).
