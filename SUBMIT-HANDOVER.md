# SUBMIT HANDOVER — NIGHT DERBY v6 (best-soccer-game-20261207-1600)

**Repo:** https://github.com/bangfadli121-arch/best-soccer-game-20261207-entry-v6 (public)
**Competition:** make.fun `best-soccer-game-20261207-1600` — submit deadline 8 Des 2026 23:00 WIB
**Status: BUILT + VERIFIED + RETAKE DONE + PLAYER REBUILD TOTAL DONE. NOT SUBMITTED (per brief — submit is the parent's call).**

## TOTAL PLAYER REBUILD (8 Des 2026 ~19:32–20:05 WIB — fadli rejected round 2: "sumpah dah jelek bngt", "padahal bola gini paling banyak game nya")

Fadli's point: soccer is the most-made game genre — just copy how real
soccer games build players. This round REBUILT the player from scratch
instead of polishing the doll again (3 iterations, all in `src/game.js` +
`tests/retake-shots.js` only; `sim.js` untouched).

**Iteration 1 — full rebuild:** face texture redone (eyes 30px goggles →
14×7 natural eyes, iris 4.5, thin short brows, soft nose wedge, small
mouth, cheek blobs removed); skin de-oranged render-side (SKIN_REMAP, 6
tones); skull smaller/rounder (r 0.092→0.088, scale y 1.30→1.18), nose
smaller; hair cap moved back (theta 0.30π, sits on the crown, never a
forehead helmet) + blonde/brown render-side variation; torso slimmed
(chest 0.175→0.145, waist taper clear, scale x 1.35→1.28) + back number
plate made FLUSH (old plate stuck out 5 cm like a separate shell);
arms rebuilt slim (upper r 0.10→0.058, forearm 0.082→0.048, no bicep
balloon, deltoid flattened r 0.058, jersey sleeve over the shoulder,
shorter limbs — wrist now reaches mid-thigh, not the knee); legs slimmed
(thigh 0.095→0.078, calf 0.08→0.062); GK kit green (reads instantly);
elbows hang naturally (−1.15→−0.55); celebration adds a jump;
crowd rebuilt (instanced capsules = pills → 2000 heads + 2000 shoulders +
380 raised arms, rows on all 4 stands, skin/shirt palettes); crowd
texture brightened (heads + shirts, not noise dots); lighting brightened
(hemi 0.52→0.75, dir 1.6→1.9, fill 0.7→0.9, exposure 1.06→1.18, floods
1800→2400, grass base brighter). Shot 03 re-staged (ball IN the net,
scorer clear of the post, cam 8.5/2.4). Playtest 20/20, retake 0 errors.
Wowo's review of iteration 1: crowd FIXED (reads as a real crowd),
lighting/skin/eyes FIXED — BUT fringe read as a headband, brows merged
into a dark band, forearms still jutted like sticks, sleeve caps read as
handles, and shot 03 STILL hid the scorer behind the near post (camera
focus = ball×0.75, goal line 6.75 m past focus).

**Iteration 2 — targeted fixes:** fringe tufts REMOVED (hair cap forms the
hairline); brows shortened + lightened, lid lines removed; elbow
−0.55→−0.40, shoulder forward tilt 0.12→0.05; shoulders inward
(±0.20→±0.185, flush with torso), deltoid/sleeve smaller; torso slimmer
+ folds stronger. Shot 03 re-staged AGAIN (scorer between goal and camera).
Playtest 20/20, retake 0 errors. Wowo's review: shot 03 scorer STILL at
63% toward the frame edge (small, half behind the post) — the focus math
was the problem, not the staging distance.

**Iteration 3 — shot 03 root fix:** scorer celebrates 7 m IN FRONT of the
goal, running toward the camera (like a real celebration) — lands
centre-left, ~28% of frame height, both arms up, ball visible in the net
at the left edge, GK green in goal. Jersey front text shrunk (44→30px) so
it no longer wraps onto players' backs. Retake run 1 crashed on a
screenshot TimeoutError (SwiftShader slowness, heavier crowd scene) —
fixed by `timeout: 120000` on all 4 screenshot calls + killing orphan
Chromium processes; re-run clean. **Playtest re-run: 20/20 PASS**, 0
console/page errors. **Retake re-run: 0 errors**, 4 PNGs 1280×720, scorer
Rian Pratama #9, score [0,1].
**Honest verdict (wowo viewed all 4 final shots vs Sociable Soccer):**
the grotesque doll signals are GONE — no goggles, no orange plastic, no
sausage arms, no pill crowd, no murky darkness, scorer big + celebrating
+ ball in net. BUT the players are still simple stylised low-poly
footballers, NOT Sociable-level: faces are blank eggs at broadcast
distance, torsos are smooth barrels, idle poses are stiff. The stadium,
crowd, lighting, ball and presentation (banner/confetti/panel) are
genuinely good. **Layak submit as a clean stylised entry** — presentable,
no longer "jelek bngt" — but it will not win on player-model beauty.
Fadli decides.
- Pushed via `github_api.py put-file`: `src/game.js` +
  `tests/retake-shots.js` + 4 screenshots + this handover; verified with
  `git fetch origin && git reset --hard origin/main` (HEAD + blob sha below).

## Player-fix round 2 (8 Des 2026 ~19:00–19:30 WIB — fadli approved "gas" + "semua gua acc selagi menghasilkan duit")

Fadli rejected the round-1 look ("makin jelek") and ordered: study other
soccer games. A reference researcher collected 10 gameplay screenshots
(`entry/refs-new/`, target `sociable-soccer-lowpoly-goal.jpg`) + wrote
`refs-new/VISUAL-DIRECTION.md`. Key findings: the camera was NOT the main
problem — the MODEL was (plain oval head, capsule arms without elbows, flat
orange skin, barrel torso, stiff pose); Sociable Soccer proves low-poly can
read human (exaggerated face features, always-bent elbows/knees, big back
numbers, 4+ skin tones, low camera); the thick white collar was a traitor
(drew the eye to the neck, head read as a mask). Execution followed
`~/workspace/soccer-v6-round2-plan.md` priorities 1–7 (P8 name labels skipped
— >20 min, low priority), 2 iterations:

**Iteration 1 (P1–P7):** face features enlarged ~1.5× (eyes 21×11→30×15,
iris 9→12, brows 7–8→11, mouth wider, cheekbone shadows, nose contrast up);
collar thinned (tube 0.018→0.006); head slightly bigger; hair fringe tufts
for short/buzz/spiky + 9 curls + render-side blonde variation; arms
thickened (upper r 0.09→0.10, forearm 0.076→0.082, bicep ball added,
elbow 0.056→0.062, hand 0.048→0.055, delt 0.07→0.078); elbows always bent
(−1.15), shoulders closer (z 0.28→0.16), knees bent idle 0.06→0.18, body
lean 0.06→0.12, head bowed 0.08; jersey folds stronger (alpha 0.16→0.28,
12 bands) + chest shadow + number font 150→210px + plate taller (0.34→0.42)
+ boots bigger with laces + odd-number boot colour variation; skin matte
(roughness 0.58→0.75, 0.66→0.80); lights cooler (dir 0xffc28a 1.8 →
0xffd9b0 1.6, fill warm 0.85 → cool blue 0xcfd8ff 0.7); camera closer/lower
(dist base 6.4→5.9, height 2.6→2.2, look y 1.05→1.15); scorer celebration
(`showGoal` sets `scorer.celebrate = 3`, both arms raised in
`animatePlayer` — render-side only); shot 01 FWs turned to camera, shot 03
cam 11.5/3.4 → 10.5/3.0; contact blobs bigger (1.3×0.9, opacity 0.35).
Playtest 20/20 PASS. Wowo's zoom review of iteration 1 found: faces
readable + collar fixed + arms bent — BUT skin mottling read as dirt/camo
print, eyes read as black sunglasses, the white collar ring was STILL
visible as a necklace, neck too long/thin, and the celebrating scorer was
hidden behind the goalpost.

**Iteration 2 (targeted fixes):** skin mottling softened hard (dark alpha
0.08→0.03, arcs 2–8px→1–3px, 900→500; face noise 500→300, 0.05→0.03);
iris 12→9, pupil 6→4.5, brows 11→9 and slightly higher (no more
sunglasses/angry merge); collar colour white → jersey colour
(TEAM_COLOR[team] — the ring is gone); neck thicker (r 0.042→0.052) +
head lowered 1.665→1.65; shot 03 scorer nudged out from behind the post
((-29.2,−0.2)→(−28.6,0.8)) so both raised arms are visible.
**Playtest re-run after iteration 2: 20/20 PASS**, 0 console/page errors.
Retake re-run: 0 errors, 4 PNGs 1280×720, scorer Rian Pratama #9.
Wowo viewed all 4 final shots vs Sociable Soccer: skin is smooth and
varied, faces readable without the sunglasses look, no collar ring, arms
bent with visible hands, celebration reads (both arms up in shot 03),
players grounded with firm shadows. Remaining nits (honest): faces are
still simple/cartoonish at close range (not Sociable-level polish), hair is
still a simple cap (fringe barely reads), shot 01's right-edge player is
half out of frame. Stylised humans now, not dolls.
- Pushed via `github_api.py put-file`: `src/game.js` +
  `tests/retake-shots.js` + 4 screenshots + this handover; verified with
  `git fetch origin && git reset --hard origin/main` (HEAD + blob sha below).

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
  players, nearest-player screen fraction **0.404** (target 0.35–0.50,
  re-verified after round-2 edits), clock runs, keys, forced goal + banner,
  pause freezes clock, full-time panel + 4-row stats, restart resets,
  AI-vs-AI runs, hero close-up fraction 0.379.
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
- **Masih kurang (setelah ronde 2):** bukan fotoreal — wajah masih kartun
  sederhana di close-up (mata/alis/mulut kebaca, tapi ekspresi datar dan
  rambut masih topi sederhana); shot 01 pemain kanan terpotong setengah
  frame. Stylised humans, bukan boneka — kulit halus bervariasi, wajah
  kebaca, lengan tertekuk, tidak ada cincin kerah putih, selebrasi gol
  kebaca (dua lengan terangkat di shot 03). Ini perbaikan terbesar vs v5
  dan vs ronde 1 (yang kulitnya masih belang kotor + mata kacamata hitam).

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
