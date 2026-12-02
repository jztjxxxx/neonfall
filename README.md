# NEONFALL

An entry for the [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty **best-arcade-game-20261201-2000**: make the best arcade game.

[![best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jztjxxxx/neonfall/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jztjxxxx/neonfall/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**NEONFALL** is an original neon arcade shooter. You pilot the last skiff on
the defence line at the bottom of the void while waves of geometric drift
shards rain down: orange **drifters**, swaying purple **weavers**, tough red
**bulwarks**, and green **splitters** that break into minis. Blast them before
they cross the line — each one that slips past burns your score, and a direct
hit or a shard bolt costs one of your three lives.
From wave 3 the shards shoot back. Downed shards drop power cores: upgrade
your gun to a twin and then a triple blaster, raise a shield that eats one
hit, or win a life back. Score at the top, lives in the corner, a wave banner
every round, and a game-over screen with your final score.

## Play it

The game is plain static files under `game/` — no build step, no network.
Serve the folder with any static server, or run the bundled dev server:

```
node serve.ts
```

then open http://localhost:8080.

- **Move:** arrow keys, A/D, or the mouse
- **Fire:** hold Space, Z, or the mouse button
- **Pause:** P or Esc · **Mute:** M
- **Start / restart:** Enter or click

## How it is built

- `game/` — the game itself: `index.html` plus ES modules under `game/src/`
  (`config` tuning, `random` seeded RNG, `world` the fixed-step simulation,
  `render` canvas drawing, `input`, `audio` synthesized WebAudio sounds,
  `shots` the deterministic `?shot=start|play|end` scenes the screenshots
  were staged with).
- `main.ts` — the handover program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — make.fun's dossier library, copied byte for byte
  from the competition kit.
- `screenshots/` — real captures of the game running in a browser; the first
  by name is the cover.

## License

MIT — see `LICENSE`.
