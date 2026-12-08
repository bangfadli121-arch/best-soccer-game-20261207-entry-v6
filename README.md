# NIGHT DERBY — RIMBA FC vs GARUDA FC

5v5 night soccer game for the make.fun competition **best-soccer-game-20261207-1600**.
Built from scratch (v6 — no code reused from v1–v5).

## Play

Open `index.html` in a browser (or serve the folder with any static server).
No build step, no external requests — Three.js r160 is vendored in `vendor/`.

- **WASD / Arrow keys** — move the RIMBA player nearest the ball
- **Space** — shoot (near goal) or pass forward (far from goal)
- **P** — pause, **R** — restart, **Enter** — start
- **TONTON AI vs AI** — watch a full AI-vs-AI match

Match length: 2 minutes. Full-time panel shows shots, passes, tackles and
possession for both teams.

## What is inside

- `src/sim.js` — pure 2D match simulation (deterministic, seeded): AI
  dribbling / passing / shooting, tackles, GK saves, kickoffs, full-time.
  Runnable in Node for balance testing (`node` import of `runMatch`).
- `src/game.js` — WebGL render + game shell (Three.js r160, local only).
- `vendor/three.module.js` — Three.js r160.
- `tests/playtest.js` — headless Playwright playtest (20 checks).
- `screenshots/` — 1280×720 captures: kickoff, gameplay close-up, goal banner,
  full-time.

## Player realism (the v6 priority)

Players are built from `LatheGeometry` muscle profiles, not plain capsules:
thigh/calf taper to knee/ankle, forearms taper to the wrist, real shoulder /
elbow / hip / knee pivots that rotate while running and kicking, a shaped
torso (wide chest → waist) with a fabric-fold + shirt-number canvas jersey,
neck, sphere head with a painted face (eyes, brows, nose shadow, mouth) under
a hair cap, varied skin tones with mottled (non-uniform) roughness, two
separate shorts legs with a dark centre gap, striped socks and elongated
boots. Ball radius is the real 0.11 m.

Broadcast camera: low and close (nearest player ≈ 35–37% of screen height,
FOV 39.5, damped follow `1-exp(-dt*3.2)`). Warm night floodlights with long
PCFSoft shadows, ACES tone mapping, dark textured crowd mass, mowing-stripe
grass, solid-red LED boards with white text.

## Verification (8 Dec 2026)

- Headless playtest: **20/20 PASS**, 0 console errors, 0 page errors,
  0 failed requests (Playwright + local Chromium, SwiftShader).
- Balance sim: **100 seeds** — RIMBA 222 goals vs GARUDA 258 (avg 4.8
  goals/match, 15 draws, 0 goalless; 36-goal gap over 480 is inside noise,
  no big bias).
- Screenshots reviewed against the eFootball reference: players read as
  stylised humans — sculpted limbs, real faces, two-leg shorts, panel ball;
  not photoreal, but no longer plastic dolls.
