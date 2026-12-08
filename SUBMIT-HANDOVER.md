# SUBMIT HANDOVER — NIGHT DERBY v6 (best-soccer-game-20261207-1600)

**Repo:** https://github.com/bangfadli121-arch/best-soccer-game-20261207-entry-v6 (public)
**Competition:** make.fun `best-soccer-game-20261207-1600` — submit deadline 8 Des 2026 23:00 WIB
**Status: BUILT + VERIFIED + RETAKE DONE + PLAYER-FIX ROUND DONE. NOT SUBMITTED (per brief — submit is the parent's call).**

## Player-fix round (8 Des 2026 ~18:40 WIB — fadli chose option 2, "jalanin dulu")

Wowo reviewed the 4 retake screenshots vs `ref-efootball.jpg` and found 3
real defects; one fix round was run (1 iteration of 2 allowed):

- **Deltoid balls (FIXED):** the jersey deltoid caps (sphere r=0.088, scale
  1/1.15/1) read as red balloons on the shoulders at close range — shrunk
  to r=0.07, flattened scale 0.85/0.75/0.9, tucked to y=-0.045. Verified
  by zoom crop: shoulders now read as a normal jersey shoulder line.
- **GOOOL! banner missing in shot 03 (FIXED — root cause found):** the
  banner DOM was `display:block` but the page runs at ~0.5–1 fps under
  headless SwiftShader, so every Playwright call takes seconds and the
  9 s banner auto-hide timer always expired before the screenshot was
  captured (probe proved it: screenshot CDP call alone took 32 s).
  Fix: new debug hook `window.__ND.keepBanner()` (clears the 9 s timer;
  gameplay unchanged — banner still auto-hides after 9 s in real play)
  + retake calls `reshowGoal()` then `keepBanner()` right before the
  screenshot. Shot 03 now shows GOOOL! + "GARUDA FC — #9 Rian Pratama,
  0—1" + confetti with goal, net, scorer, GK and ball all in frame.
- **Crowd (kept, verified):** bright palette + fill light from round 1 —
  stands read as a dense crowd mass in all 4 shots, no wash-out.
- **Face (kept, verified by zoom):** eyes/brows/nose shadow/mouth all
  readable at close-up; skin roughness jitter per player.
- **Retake timeouts:** `tests/retake-shots.js` waits bumped 30 s → 120 s
  (init alone takes ~36 s under SwiftShader; first re-run crashed on the
  old 30 s timeout — infra flakiness, not a game bug).
- **Playtest re-run after edits: 20/20 PASS**, 0 console/page errors.
  Retake re-run: 0 errors, 4 PNGs 1280×720, scorer Rian Pratama #9.
- Pushed via `github_api.py put-file`: `src/game.js` +
  `tests/retake-shots.js` + 4 screenshots + this handover; verified with
  `git fetch origin && git reset --hard origin/main` (HEAD + blob sha below).

## HEAD (code, verified by playtest)

- `59afb3156912b8fe867743ccdd7af969293b53a7` — "v6: add screenshots/04-fulltime.png"
  (10 commits, one per file, all via `github_api.py put-file`; local workdir
  `git fetch origin && git reset --hard origin/main` clean at this HEAD.)
- This handover file itself is pushed as a later commit; the game code HEAD
  above is the exact code that passed the 20/20 playtest below.
- **Retake (8 Des 2026 ~17:30 WIB, fadli approved steps 1–3):** `src/game.js`
  crowdTexture brightened (base `#171c2a`→`#252c3d`, palette brightened —
  stands now read as a crowd mass, NOT wash-out, no revert needed) +
  `tests/retake-shots.js` (new) + all 4 screenshots re-staged and re-pushed.
  See "Retake" section below. Code HEAD after retake push is verified by
  `git fetch origin && git reset --hard origin/main` + blob sha (see below).

## What was built (from scratch — no v1–v5 code opened or copied)

`NIGHT DERBY`, 5v5 night match, RIMBA FC (red) vs GARUDA FC (blue), 2-minute
match, sim 2D terpisah dari render, WebGL + Three.js r160 vendored locally
(`vendor/three.module.js`), **zero external requests**.

- `index.html` — page + HUD (TV score bug, clock, possession, goal banner,
  full-time panel, start overlay).
- `src/sim.js` — pure deterministic 2D sim (seeded RNG): AI dribble/pass/
  shoot, tackles, GK saves, kickoffs, goals, full-time, stats. Node-runnable.
- `src/game.js` — render + shell: LatheGeometry muscle-profile players with
  real shoulder/elbow/hip/knee pivots, painted canvas faces (eyes, brows,
  nose shadow, mouth) under hair caps, fabric-fold jersey textures with back
  numbers, two separate shorts legs, striped socks, elongated boots; ball
  r = 0.11 m; broadcast camera FOV 39.5, damped follow; warm floodlights +
  PCFSoft long shadows; crowd-mass stands; mowing-stripe grass; solid-red LED
  boards, white text.
- Controls: WASD/arrows move, Space shoot/pass, P pause, R restart.
  "TONTON AI vs AI" mode on the start overlay.

## Verification (8 Des 2026, headless Playwright + local Chromium/SwiftShader)

- **Playtest `tests/playtest.js`: 20/20 PASS** — 0 console errors, 0 page
  errors, 0 failed/external requests. Covers: load, canvas, overlay, 10
  players, nearest-player screen fraction **0.370** (target 0.35–0.50),
  clock runs, keys, forced goal + banner, pause freezes clock, full-time
  panel + 4-row stats, restart resets, AI-vs-AI runs, hero close-up
  fraction 0.349.
- **Balance sim, 100 seeds (Node, `runMatch`)**: RIMBA 222 gol vs GARUDA
  258 gol, rata-rata 4,8 gol/match, 15 seri, 0 match tanpa gol. Selisih 36
  dari 480 gol (~7,5%, di dalam noise) — tidak ada bias besar.
- **Screenshots** (`screenshots/`, 1280×720, dilihat satu per satu vs
  `ref-efootball.jpg`): `01-kickoff.png`, `02-gameplay.png` (close-up, wajah
  kelihatan, celana dua kaki, kaos kaki bergaris), `03-goal.png` (banner
  GOOOL! + confetti + nama pencetak gol), `04-fulltime.png` (panel statistik).

## Retake (8 Des 2026 ~17:30 WIB — fadli approved "1 2 3")

The 4 screenshots from the first build had staging defects (01 was the menu
overlay, 03 had the scorer small at the edge with ball/goal out of frame,
04 was empty grass). A retake agent re-staged all 4 via
`tests/retake-shots.js` (staging only, through the existing `window.__ND`
hook — no sim/gameplay change) and re-verified by looking at each frame:

- **Playtest re-run after the crowd edit: 20/20 PASS**, 0 console/page
  errors (`node tests/playtest.js`, server 127.0.0.1:8471).
- **Retake run: 0 console/page errors**, all 4 PNGs 1280×720.
- **01-kickoff (v2): FIXED** — frozen at t≈0.25 s, kickoff formation at the
  centre circle, ball at the carrier's feet, 4 players + LED board in frame,
  no menu, no empty grass.
- **02-gameplay: unchanged staging** (approved shot), fraction 0.349.
- **03-goal (v2): FIXED** — banner GOOOL! + confetti + "GARUDA FC — #9 Rian
  Pratama, 0—1" with NO pause-text overlap; ball visible at the goal line,
  scorer facing the camera, GK + mate (#8) + defender in frame. Root cause
  of v1: the near-side (z>0) cluster sat ~35° off the broadcast camera axis
  (camera looks at 0.75×ball.x), outside the 32.5° half-FOV — v2 stages the
  whole cluster on the far side (z<0), where the frustum is wider.
- **04-fulltime (v2): FIXED** — panel + stats + MAIN LAGI + confetti with
  5 players visible (3 left of the panel, 2 right). Root cause of v1:
  `skipToEnd()` leaves the ball wherever the sim ends, so the camera was
  not on the old goal cluster — v2 re-stages the ball at (-6, 0), lets the
  camera settle, then places the players.
- **Crowd (step 3): kept, NOT reverted** — base `#252c3d` + brighter palette
  reads as a crowd mass now; no wash-out in any shot.
- Pushed via `github_api.py put-file`: 4 screenshots + `src/game.js` +
  `tests/retake-shots.js` + this handover; verified with
  `git fetch origin && git reset --hard origin/main` (HEAD + blob sha below).

## Honest visual assessment vs ref-efootball

- **Kena:** siluet manusia (bukan kapsul), wajah bertekstur yang kebaca di
  close-up, jersey ada lipatan + nomor punggung, celana pendek DUA kaki
  terpisah dengan celah gelap, bola panel ukuran benar, kamera dekat
  (35–37% tinggi layar), suasana malam hangat + bayangan panjang, rumput
  garis potong, LED merah teks putih utuh, crowd massa blur tanpa pin neon.
- **Masih kurang:** bukan fotoreal — wajah masih lukisan sederhana (mata/
  alis/bayangan hidung/mulut, tanpa detail kulit halus) dengan ekspresi agak
  kaget di close-up; lengan masih kapsul tipis saat idle (sendi siku cuma
  kebaca dari dekat); shot 01 kebanyakan punggung pemain (framing kickoff);
  baris depan tribun masih kebaca deret kapsul, massa di belakangnya yang
  kebaca kerumunan. Stylised human, bukan boneka plastik — ini perbaikan
  terbesar vs v5. Ronde ke-2 tidak dijalankan: gain marginal vs risiko
  makan waktu submit (deadline 23:00 WIB).

## Bugs found & fixed during verification

1. Face texture dipetakan di BELAKANG kepala (phiStart salah) + hair cap
   menutupi seluruh wajah — diperbaiki: phiStart berpusat di +z, hair cap
   cuma mahkota (theta ~68°) sehingga wajah kelihatan.
2. Banner GOOOL! tidak muncul di screenshot headless: toggle `opacity`
   tidak ter-paint oleh compositor SwiftShader — diganti ke toggle
   `display:none/block` (banner kini muncul; terverifikasi di screenshot).
3. Jam HUD tidak update saat main — `updateHUD()` kini dipanggil tiap 0,25 dtk.
4. SwiftShader melog false-positive `VALIDATE_STATUS` untuk program yang
   render-nya benar — `renderer.debug.checkShaderErrors = false` (setting
   produksi standar Three.js); render terverifikasi lewat screenshot.
5. `resetMatch()` tidak mereset `paused` — diperbaiki (playtest sempat
   timeout karena ini).

## Builder session (for re-querying muse.db usage)

- Builder subagent session: `a84d931a-c125-450c-830c-b7ef6aa0f371`
  (label `c5785907-ef49-4c1f-a03d-b32dc754ac6f`, parent orchestrator
  `aef6dde8-1d9f-4f6f-b91c-e6d4f054724a`).
- Playtest command: `node tests/playtest.js` (needs local server on
  127.0.0.1:8471 + `playwright-core` + Chromium 1255, `--no-sandbox`).
  Balance sim: `node --input-type=module -e "import {runMatch} ..."` on
  `src/sim.js` (100 seeds ≈ 2 dtk).

## Submit checklist for the parent

- [ ] Repo publik + About + topics `makefun,game,soccer,threejs,webgl,
      javascript,football,indonesia` — DONE (edit-repo 200).
- [ ] Bundle + check via make.fun kit CLI, then submit — **BELUM** (di luar
      brief builder; butuh kit + sesi parent).
- [ ] Deadline: 8 Des 2026 23:00 WIB.
