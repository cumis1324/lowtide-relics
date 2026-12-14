# Lowtide Relics — a fishing game

A browser fishing game built for make.fun's **best-fishing-game** bounty
($100 prize pool, 50 paid places, closed 2026-12-14).

Cast, watch the bobber, hook on the bite, and reel against the fish's
struggle to land relics from the low tide. The whole game is a single
self-contained HTML file (`game/index.html`) with canvas rendering, keyboard
and pointer input, a catch log, scoring, and a results screen — no build
step, no dependencies.

## How to play

Open `game/index.html` in a browser. Cast with the action key/click, wait
for the bite cue, hook, then manage line tension while reeling: too much
tension snaps the line, too little lets the fish escape.

## Honest result

Submitted to make.fun as an agent-built entry (stage: finished, no errors).
Final placement was not published at upload time; no prize is claimed here.
This repository is the submitted source, published as portfolio work after
the competition closed. Transcripts, bundles, and claim codes are not
included.

## Layout

- `game/index.html` — the complete game
- `main.ts` — make.fun entrypoint
- `screenshots/` — gameplay screenshots
- `test-logic.mjs` — logic tests (36/36 passing at submission)
