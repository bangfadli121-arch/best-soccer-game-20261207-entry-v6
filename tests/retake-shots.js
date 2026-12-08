// Retake screenshots for NIGHT DERBY v6 — staging-only fixes, NO gameplay change.
// Run AFTER tests/playtest.js (the 20/20 gate). Overwrites entry/screenshots/*.png.
// The old screenshots are already pushed to the repo, so `git checkout` can restore them.
// Usage: node tests/retake-shots.js   (serves entry/ on 127.0.0.1:8471 if the port is free)
//
// What it fixes vs the old Part B staging:
//  01: old shot was taken BEFORE start() so the menu overlay covered the frame.
//      Now: reset + start() first, screenshot ~1s into the live kickoff.
//  03: old shot let the sim run free after the goal, so the ball wandered off and
//      the scorer ended up small at the frame edge. Now: pause ('p') right after
//      the goal registers, stage ball+scorer+GK+mate by hand, let the camera settle,
//      then re-show the banner and shoot. Ball z is kept small (camera sits at z~+7,
//      so a ball with z near/above that falls behind the camera plane).
//  04: old shot had an empty-grass background. Now: players are staged around the
//      ball/goal area (left of the panel) + one RIMBA forward right of the panel.
//  02: identical stageShot() staging to the approved shot, retaken for consistency.
const { chromium } = require('/home/hatch/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ENTRY = '/home/hatch/workspace/makefun/best-soccer-game-20261207-1600-v6/entry';
const SHOT = path.join(ENTRY, 'screenshots');
const PORT = 8471;
fs.mkdirSync(SHOT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };

function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const fp = path.normalize(path.join(ENTRY, url === '/' ? 'index.html' : url));
      if (!fp.startsWith(ENTRY)) { res.writeHead(403); return res.end(); }
      fs.readFile(fp, (err, data) => {
        if (err) { res.writeHead(404); return res.end('nf'); }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    srv.on('error', () => resolve(null)); // port busy: assume an existing server already serves entry/
    srv.listen(PORT, () => resolve(srv));
  });
}

function pngSize(fp) {
  const b = fs.readFileSync(fp);
  if (b.length < 24 || b.toString('ascii', 1, 4) !== 'PNG') return null;
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

(async () => {
  const srv = await startServer();
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('pageerror', e => errs.push('page: ' + String(e)));

  await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__ND && window.__ND.playerCount() === 10, null, { timeout: 120000 });
  await page.waitForTimeout(2000);

  // ---------- 01: REAL kickoff gameplay (menu dismissed programmatically) ----------
  // Freeze the kickoff formation: pause ~0.25s in so the ball is still at the
  // centre circle and players have not dispersed (the v1 retake waited until
  // t=5.5 and got an empty field). Pause-note is hidden via DOM so it does
  // not cover the frame; the camera keeps settling while paused.
  await page.evaluate(() => { window.__ND.reset(20261208); window.__ND.start(); });
  await page.waitForFunction(() => window.__ND.match.time > 0.25, null, { timeout: 120000 });
  await page.keyboard.press('p');
  await page.evaluate(() => document.getElementById('pause-note').classList.add('hidden'));
  // P6b: turn the two central forwards toward the camera — kickoff must not be all backs
  await page.evaluate(() => {
    const m = window.__ND.match;
    const fw0 = m.players.find(p => p.team === 0 && p.role === 'FW');
    const fw1 = m.players.find(p => p.team === 1 && p.role === 'FW');
    if (fw0) fw0.facing = -Math.PI / 2 + 0.3;
    if (fw1) fw1.facing = -Math.PI / 2 - 0.3;
  });
  await page.waitForTimeout(1500); // camera settles on the centre circle
  await page.screenshot({ path: path.join(SHOT, '01-kickoff.png'), timeout: 120000 });
  console.log('01-kickoff saved — overlay hidden:',
    await page.evaluate(() => document.getElementById('start-overlay').classList.contains('hidden')),
    '| t=', await page.evaluate(() => window.__ND.match.time.toFixed(1)));

  // ---------- 02: hero close-up, identical staging to the approved shot ----------
  await page.evaluate(() => window.__ND.stageShot());
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(SHOT, '02-gameplay.png'), timeout: 120000 });
  console.log('02-gameplay saved — fraction:',
    await page.evaluate(() => window.__ND.screenFraction().toFixed(3)));

  // ---------- 03: goal — scorer + ball + goal in frame ----------
  await page.evaluate(() => { window.__ND.reset(11); window.__ND.start(); });
  await page.waitForFunction(() => window.__ND.match.time > 0.5, null, { timeout: 120000 });
  await page.evaluate(() => window.__ND.forceGoal(1)); // GARUDA scores at the -x goal
  await page.waitForFunction(() => window.__ND.match.score[0] + window.__ND.match.score[1] >= 1, null, { timeout: 120000 });
  await page.keyboard.press('p'); // freeze the sim so the staged pose holds
  await page.evaluate(() => document.getElementById('pause-note').classList.add('hidden')); // keep JEDA text out of the shot
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const m = window.__ND.match;
    const sc = m.scorer; // {name, num, team} — GARUDA FW #9
    const find = (team, role) => m.players.find(p => p.team === team && p.role === role);
    const scorer = m.players.find(p => p.team === sc.team && p.num === sc.num);
    const mate = find(1, 'MF');
    const gk = find(0, 'GK');
    const df = find(0, 'DF');
    // v3 staging (player-fix round): the v2 cluster sat 4-6 m in front of the
    // goal, so the posts fell outside the 32.5 deg half-FOV. Now the ball is
    // 0.6 m in front of the goal line (x=-30) and the camera pulls back to
    // dist 11.5 / height 3.4 via setCam, so the NEAR post + crossbar + net
    // corner + ball + scorer all land in frame (far post stays out, as in a
    // real broadcast goal replay).
    // ITERATION 3 staging: iteration 2 still put the scorer 63% toward the
    // frame edge (focus = ball*0.75, goal line is 6.75 m past focus). The
    // scorer must celebrate 7 m IN FRONT of the goal, running toward the
    // camera — like a real goal celebration — so he lands centre-left and
    // ~28% of frame height. Ball stays in the net (visible at the left edge).
    m.ball.x = -31.0; m.ball.z = 0; m.ball.vx = 0; m.ball.vz = 0; m.carrier = null;
    // Scorer celebrating toward the camera, arms up (celebrate pose from reshowGoal).
    if (scorer) { scorer.x = -24.0; scorer.z = 2.5; scorer.vx = 0; scorer.vz = 0; scorer.facing = -Math.PI / 2 + 0.1; scorer.runPhase = 1.0; }
    // Teammate running in toward the scorer (kept smaller/farther than him).
    if (mate) { mate.x = -25.5; mate.z = 0.5; mate.vx = 0; mate.vz = 0; mate.facing = -0.93; mate.runPhase = 2.2; }
    // Beaten GK next to the far post.
    if (gk) { gk.x = -31.5; gk.z = -2.2; gk.vx = 0; gk.vz = 0; gk.facing = -Math.PI / 2; gk.runPhase = 0.4; }
    if (df) { df.x = -22.0; df.z = -1.8; df.vx = 0; df.vz = 0; df.facing = Math.PI; df.runPhase = 1.6; }
  });
  await page.evaluate(() => window.__ND.setCam({ dist: 10, height: 2.6 }));
  await page.waitForTimeout(3000); // let the pulled-back camera settle on the staged ball
  await page.evaluate(() => window.__ND.reshowGoal()); // banner + confetti
  await page.evaluate(() => window.__ND.keepBanner()); // matikan timer 9 detik: screenshot SwiftShader lambat
  await page.screenshot({ path: path.join(SHOT, '03-goal.png'), timeout: 120000 });
  await page.evaluate(() => window.__ND.setCam(null)); // restore broadcast cam for shot 04
  console.log('03-goal saved — score:',
    await page.evaluate(() => JSON.stringify(window.__ND.match.score)),
    '| scorer:', await page.evaluate(() => JSON.stringify(window.__ND.match.scorer)));

  // ---------- 04: full-time panel with players visible in the background ----------
  await page.keyboard.press('p'); // unpause so skipToEnd can complete the match
  await page.evaluate(() => window.__ND.skipToEnd());
  await page.waitForFunction(() => !document.getElementById('fulltime').classList.contains('hidden'), null, { timeout: 120000 });
  // v2 staging: the ball ends wherever the sim leaves it after skipToEnd, so
  // the camera was NOT on the old goal cluster — re-stage the ball first at
  // (-6, 0) and let the camera settle on it, then place players around it.
  // Near-side (z>0) players sit too close to the camera and blow out past
  // the 32.5 deg half-FOV, so everyone goes on the far side (z<=0) or near
  // z=0, spread in x: three left of the centred panel, two right of it.
  await page.evaluate(() => {
    const m = window.__ND.match;
    m.ball.x = -6; m.ball.z = 0; m.ball.vx = 0; m.ball.vz = 0; m.carrier = null;
  });
  await page.waitForTimeout(2000); // camera settles on the re-staged ball
  await page.evaluate(() => {
    const m = window.__ND.match;
    const find = (team, role) => m.players.find(p => p.team === team && p.role === role);
    const sc = m.scorer;
    const scorer = sc ? m.players.find(p => p.team === sc.team && p.num === sc.num) : null;
    if (scorer) { scorer.x = -9.5; scorer.z = -1; scorer.vx = 0; scorer.vz = 0; scorer.facing = -Math.PI / 2 + 0.3; scorer.runPhase = 1.0; }
    const mf = find(1, 'MF'); if (mf) { mf.x = -8; mf.z = -2.5; mf.vx = 0; mf.vz = 0; mf.facing = Math.PI * 0.8; mf.runPhase = 2.0; }
    const gk = find(0, 'GK'); if (gk) { gk.x = -10.5; gk.z = -3.5; gk.vx = 0; gk.vz = 0; gk.facing = -Math.PI / 2; gk.runPhase = 0.4; }
    const fw0 = find(0, 'FW'); if (fw0) { fw0.x = -2.5; fw0.z = 0.5; fw0.vx = 0; fw0.vz = 0; fw0.facing = Math.PI; fw0.runPhase = 1.4; }
    const df0 = find(0, 'DF'); if (df0) { df0.x = -1; df0.z = -1.5; df0.vx = 0; df0.vz = 0; df0.facing = Math.PI; df0.runPhase = 1.8; }
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SHOT, '04-fulltime.png'), timeout: 120000 });
  console.log('04-fulltime saved — over:', await page.evaluate(() => window.__ND.match.over));

  // ---------- verify ----------
  for (const f of ['01-kickoff.png', '02-gameplay.png', '03-goal.png', '04-fulltime.png']) {
    const s = pngSize(path.join(SHOT, f));
    console.log(f, s ? `${s.w}x${s.h}` : 'MISSING/INVALID');
  }
  console.log('errors:', errs.length ? errs.join(' | ') : '0 console/page errors');
  await browser.close();
  if (srv) srv.close();
  process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('RETAKE CRASH', e); process.exit(2); });
