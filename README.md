[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![Rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/piratedyan-02/makefun-spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![Reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/piratedyan-02/makefun-spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

# Twinlight Harbor

Entry for the make.fun bounty **"Make the best spot the difference game"**
($100, https://make.fun/bounty/best-spot-the-difference-game-20261215-0400),
by @piratedyan-02.

Two pictures, painted twice — but the copyist changed a few things. Three
hand-drawn scenes, each shown as an **original** and a **copy** side by
side: the **Harbor at Dusk** (7 differences), the **Lantern Market** (9),
and the **Starlit Fair** (11). A lighthouse beam goes out, the dock cat
slips away, oranges become plums, the moon fills in. Every house, boat,
stall and cat is drawn in code on canvas — no assets, no network, seeded
decoration, synthesised WebAudio.

The counter always tells you where you stand — **"3 of 7 found — 4
remain"** — with pips for each difference. Found spots are ringed with a
✓ on **both** pictures. A wrong click shakes the panel, stamps a red ✗,
and costs **+5 seconds** and 25 points. You get **3 hints** per scene
(−50 points each): a pulsing ring and a compass hint ("middle-centre").
Beat the par time for a time bonus and chase the **S grade**; each scene
ends with time, mistakes, hints, score and grade, and the campaign keeps
a running total.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server (it also works from
`file://`). No network request, no build step, keyboard and mouse only.

- **Click either picture** where they differ
- **Arrow keys + Enter/Space** — steer the crosshair (mirrored on the
  other picture) and mark; **Tab** switches picture, **Shift** moves fast
- **H** — hint · **R** — restart scene · **M** — mute · **1/2/3** — jump
  to a scene · **N** — next scene after a win

## Screenshots

1. Harbor at Dusk mid-game: 3 of 7 differences ringed on both pictures, 4 remain
2. Lantern Market: 4 of 9 found among the stalls, 5 remain
3. Starlit Fair: 5 of 11 found, a hint ring pulsing over the tree lights
4. Lantern Market complete: grade, time, mistakes and score over both pictures

## Verify

```sh
node test_spot.mjs        # scene/difference well-formedness, right-picture
                          # construction, hit-testing (moved props, found
                          # exclusion), scoring, grades, determinism
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

MIT licensed — see `LICENSE`.
