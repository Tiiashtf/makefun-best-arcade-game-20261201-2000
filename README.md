# makefun-best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Tiiashtf/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Tiiashtf/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**EMBERLINE** — you are Lumen, the last lantern-keeper, a little moth carrying the
last light through a storm of gloom. Shoot the wisps, darters, weavers and bulwarks
out of the sky, catch the sparks they drop, graze the dark to build your combo, and
spend a full surge meter on a nova that clears the screen. Three lanterns stand
between you and the dark. One rule learned in ten seconds, a hundred waves to master.

- Move with arrows / WASD / mouse, shoot with space / click, surge with shift / X, pause with P, mute with M.
- Score at the top, wave at the top-left, lantern lives at the top-right, surge meter at the bottom.
- Every sprite is drawn from canvas paths and every sound is synthesized with WebAudio — no assets, no network.

## Run it

```sh
node --experimental-strip-types serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Or serve `game/` with any static server and open `game/index.html`. `main.ts`
(Node 22) hands the game in: it copies `game/` and `screenshots/` to `/output`
and writes `/output/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=635rx196&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
