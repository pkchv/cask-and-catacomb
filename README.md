# Cask & Catacomb — Descent to -10

A dark fantasy pixel-art roguelike that starts in a tavern with two cats. Fight through nine procedurally generated floors, steal the Clockwork Astral Reliquary from the vault on Floor -10, and climb back to the Tavern. The return trip brings faster shadow respawns and a 5,000-coin bounty if you make it home.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Joystick |
| Attack | Space or J, hold to repeat | Hold ATK |
| Dash | Shift or K | DASH |
| Interact | E or Enter | USE |
| Swap weapons | Q | SWAP |

Each floor unlocks after its original wardens die. Shadow respawns and summoned minions do not relock the stairs. Bats follow the open corridors, and embedded enemies recover to a valid floor position.

The barkeep heals you, and cats offer health or coins. Red arrows point toward a defender needed to open the stairs. The gold arrow leads down or to the Reliquary, and the cyan arrow leads up during the escape. High scores stay in the current browser.

## Arms and encounters

Eleven weapons include the Ice Hammer, which freezes enemies and creates slippery ground, Mud Mud Sahur, which applies a non-stacking slow, and the healing Vampire Blade. Mud Mud Sahur is introduced on Floor -1, the Ice Hammer on -2, and the Vampire Blade on -4. The Katana attacks faster, and the Flame Sword burns for 60 seconds and illuminates the area during darkness effects.

Eighteen enemy types include Grave Arbalists with telegraphed bolts, Plague Crawlers with slowing venom, Ash Wraiths that blink and then materialize, and Cinder Acolytes that mark the ground before a curse strikes.

## Run locally

Serve this folder over HTTP and open [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The game uses native JavaScript modules, Canvas and Web Audio. No build or package installation is required. For GitHub Pages, publish the root of `main`. All runtime file links are relative to the project root.

Run the progression regression checks with `node --test tests/progression.test.mjs`. They cover seeded floor reachability, bat navigation through corridors, recovery from solid tiles, and clearing the last warden while shadow enemies remain.

## Add content

| File | Where to work |
| --- | --- |
| `src/content.js` | Weapon and gear stats, magic bonuses, enemy types and starting depths |
| `src/world.js` | Tavern layout, floor generation, encounter and loot placement |
| `src/sprites.js` | Pixel art and palettes. Use the named sprite in the corresponding content definition. |
| `src/audio.js` | Synthesized combat, loot and ambience cues |
| `src/combat.js` | Weapon effects and enemy behaviors. Reuse an existing AI or add a behavior for a new archetype. |
| `src/render.js` | Tile art, effects, lighting and direction indicators |
| `src/game.js` | Run state, floor transitions, interactions and HUD |
