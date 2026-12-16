# spot-the-difference-game

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/sanqiy/spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/sanqiy/spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twin Lanterns** — a spot-the-difference game in three hand-painted scenes.
Two near-identical pictures hang side by side, an ORIGINAL and its TWIN;
the twin hides a handful of quiet lies — a moon that lost a bite, a cat
that wandered off the pier, a lucky cat missing its bell. Ring them all
before the lantern-light runs out.

- **Three scenes**: Harbor Dusk (8 differences), Bamboo Tea House (8) and
  Night Market (9), each painted twice from the same code so the panels
  differ only at the authored spots.
- **Click either picture** to ring a difference on both panels, with a
  check badge, sparkles and a pentatonic chime that climbs with your streak.
- **Magnifier lens** follows the mouse at 1.9× zoom; wrong clicks melt
  five seconds off the clock.
- **Hints** (3 per scene) pulse one unfound spot; the counter always shows
  how many remain, with progress pips below.
- **Keyboard play**: arrow keys move a cursor ring, Enter marks, Tab
  switches panels, H hint, P pause, R restart, 1–3 jump between scenes.
- Timed scoring with streaks, completion bonus, S–D grades and a saved
  best score per scene. Synthesized WebAudio sound, zero network requests,
  no assets — every lantern, koi and steamer basket is drawn in code.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.

Hand in the entry (copies `game/` + `screenshots/` and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged deterministically with
`game/index.html?shot=play|garden|market|start` (see `shots.json`): the
clock freezes and a few differences come pre-found, markers showing, so
each frame is exactly what play looks like.

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
