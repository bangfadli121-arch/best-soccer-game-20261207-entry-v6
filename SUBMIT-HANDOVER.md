# SUBMIT HANDOVER — NIGHT DERBY v6 (best-soccer-game-20261207-1600)

**Repo:** https://github.com/bangfadli121-arch/best-soccer-game-20261207-entry-v6 (public)
**Competition:** make.fun `best-soccer-game-20261207-1600` — submit deadline 8 Des 2026 23:00 WIB
**Status: BUILT + VERIFIED. NOT SUBMITTED (per brief — submit is the parent's call).**

## HEAD (code, verified by playtest)

- `59afb3156912b8fe867743ccdd7af969293b53a7` — "v6: add screenshots/04-fulltime.png"
  (10 commits, one per file, all via `github_api.py put-file`; local workdir
  `git fetch origin && git reset --hard origin/main` clean at this HEAD.)
- This handover file itself is pushed as a later commit; the game code HEAD
  above is the exact code that passed the 20/20 playtest below.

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

## Honest visual assessment vs ref-efootball

- **Kena:** siluet manusia (bukan kapsul), wajah bertekstur yang kebaca di
  close-up, jersey ada lipatan + nomor punggung, celana pendek DUA kaki
  terpisah dengan celah gelap, bola panel ukuran benar, kamera dekat
  (35–37% tinggi layar), suasana malam hangat + bayangan panjang, rumput
  garis potong, LED merah teks putih utuh, crowd massa blur tanpa pin neon.
- **Masih kurang:** bukan fotoreal — wajah masih lukisan sederhana (mata/
  alis/bayangan hidung/mulut, tanpa detail kulit halus), lengan dari
  belakang masih relatif lurus saat idle, rumput di beberapa frame masih
  agak terang/olive dibanding hijau pekat ref. Stylised human, bukan boneka
  plastik — ini perbaikan terbesar vs v5.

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
