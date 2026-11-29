# Dusk Rooftop Duel

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lcx20040229-rgb/dusk-rooftop-duel/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lcx20040229-rgb/dusk-rooftop-duel/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that runs offline in a desktop browser
from its own static files — no network, no libraries, no external art or
sound. Built for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/c/best-two-player-fighting-game-20261129-1200).

## The game

**Ren, the Crimson Fist**, versus **Aoi, the Azure Blade**, on a rooftop at
dusk. Best of three rounds, 60 seconds a round. Every fighter, the stage and
every sound is drawn and synthesized in code.

- **Moves with distinct reach and recovery:** a jab is fast and short (2
  frames of recovery); a heavy strike reaches far but takes 12 frames to
  recover — whiff it and eat a punish. Jump kicks cross over low attacks.
- **Low sweep:** crouching leg sweep that beats a standing guard (crouch
  to block it) but takes 16 frames to recover — whiff it and eat a punish.
- **Throw:** a close-range grab that beats every guard; whiff it and the
  24-frame recovery leaves you wide open.
- **Super meter:** landing hits, taking hits and blocking all build meter;
  a full meter unlocks the Dusk Breaker super (26 damage, full-screen
  flash, long hitstop, slow-motion finish).
- **Blocking reads:** hold away from your opponent (or hold H / /) to block;
  a blocked heavy still chips 1 HP, and a blocked attack leaves its user
  open.
- **Feel:** graded hitstop and screen shake (light / heavy / super),
  hit sparks, floating damage numbers, knockback, a slow-motion K.O. and
  a winner's pose.
- **Sound:** all effects are synthesized with WebAudio — no audio files.

## Controls

| | Player 1 (Ren) | Player 2 (Aoi) |
| --- | --- | --- |
| Move | A / D | Arrow keys |
| Jump | W | Arrow Up |
| Crouch | S | Arrow Down |
| Jab | F | , (comma) |
| Heavy | G | . (period) |
| Low sweep | C | M |
| Throw | T | Right Shift |
| Super (full meter) | R | Enter |
| Block | H, or hold away | /, or hold away |
| Dash | double-tap A / D | double-tap Arrow Left / Right |

Click or press Enter to start and to rematch.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page and canvas
- `game/src/main.js` — boot, the 60 fps loop, round flow, hit resolution
- `game/src/fighter.js` — one fighter's state machine
- `game/src/moves.js` — the move table (reach, speed, recovery, damage)
- `game/src/input.js` — two players, one keyboard
- `game/src/physics.js` — gravity, stage bounds, hit boxes
- `game/src/render.js` — the dusk rooftop stage and vector fighters
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/ui.js` — health bars, timer, round pips, banners, title screen
- `main.ts` — the make.fun entry program (copies `game/` + `screenshots/`,
  writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's library, unchanged

## Screenshots

The four images in `screenshots/` are real renders of this game's own code
in headless Chrome, staged with `?shot=start|low|throw|ko` (see
`shots.json`): the cover face-off, a low sweep landing, a throw, and the
K.O.

## License

MIT — see `LICENSE`.
