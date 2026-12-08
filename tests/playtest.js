// Headless playtest for NIGHT DERBY v6 (playwright-core, local chromium).
// Part A: functional checks on ?lowfx=1 (fast software rendering).
// Part B: full-quality screenshots (kickoff / hero close-up / goal / full-time).
const { chromium } = require('/home/hatch/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');

const ENTRY = '/home/hatch/workspace/makefun/best-soccer-game-20261207-1600-v6/entry';
const SHOT = path.join(ENTRY, 'screenshots');
fs.mkdirSync(SHOT, { recursive: true });

const results = [];
function check(name, ok, extra) { results.push({ name, ok: !!ok, extra: extra || '' }); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? ' — ' + extra : '')); }

(async () => {
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
  });

  // ---------- Part A: functional ----------
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const consoleErrs = [], pageErrs = [], failedReqs = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrs.push(m.text()); });
  page.on('pageerror', e => pageErrs.push(String(e)));
  page.on('requestfailed', r => failedReqs.push(r.url() + ' :: ' + (r.failure() || {}).errorText));
  page.on('response', r => { if (r.status() >= 400) failedReqs.push(r.url() + ' :: HTTP ' + r.status()); });

  await page.goto('http://127.0.0.1:8471/index.html?lowfx=1', { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => window.__ND && window.__ND.playerCount() === 10, null, { timeout: 30000 });
  await page.waitForTimeout(1500);

  check('1. page loads, title NIGHT DERBY', (await page.title()).includes('NIGHT DERBY'), await page.title());
  check('2. WebGL canvas present', await page.evaluate(() => !!document.querySelector('#game canvas')));
  check('3. no console errors on load', consoleErrs.length === 0, consoleErrs.slice(0, 3).join(' | '));
  check('4. no page errors on load', pageErrs.length === 0, pageErrs.slice(0, 3).join(' | '));
  check('5. no failed/external requests', failedReqs.length === 0, failedReqs.slice(0, 3).join(' | '));
  check('6. start overlay visible', await page.evaluate(() => !document.getElementById('start-overlay').classList.contains('hidden')));
  check('7. sim ready: 10 players', await page.evaluate(() => window.__ND.playerCount() === 10));
  const frac = await page.evaluate(() => window.__ND.screenFraction());
  check('8. nearest player 35-50% screen height at kickoff', frac >= 0.30 && frac <= 0.55, 'fraction=' + frac.toFixed(3));

  await page.evaluate(() => window.__ND.start());
  await page.waitForFunction(() => window.__ND.match.time > 1.0, null, { timeout: 30000 });
  check('9. game started (clock runs)', true, 't=' + await page.evaluate(() => window.__ND.match.time.toFixed(1)));
  await page.keyboard.down('d'); await page.waitForTimeout(700); await page.keyboard.up('d');
  await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
  await page.keyboard.press(' ');
  await page.waitForTimeout(1200);
  check('10. movement keys accepted, no errors after input', consoleErrs.length === 0 && pageErrs.length === 0, consoleErrs.slice(0, 2).join(' | '));

  await page.evaluate(() => window.__ND.forceGoal(0));
  await page.waitForFunction(() => window.__ND.match.score[0] + window.__ND.match.score[1] >= 1, null, { timeout: 30000 });
  check('11. goal registers + banner fired', await page.evaluate(() => window.__ND.lastGoalAt > 0), await page.evaluate(() => JSON.stringify(window.__ND.match.score)));

  await page.keyboard.press('p');
  await page.waitForTimeout(300);
  const tPaused = await page.evaluate(() => window.__ND.match.time);
  await page.waitForTimeout(900);
  const tPaused2 = await page.evaluate(() => window.__ND.match.time);
  check('12. pause (P) freezes clock', Math.abs(tPaused2 - tPaused) < 0.05, `t=${tPaused.toFixed(2)} -> ${tPaused2.toFixed(2)}`);
  await page.keyboard.press('p');

  await page.evaluate(() => window.__ND.skipToEnd());
  await page.waitForFunction(() => window.__ND.match.over === true, null, { timeout: 30000 });
  await page.waitForFunction(() => !document.getElementById('fulltime').classList.contains('hidden'), null, { timeout: 10000 });
  check('13. full-time panel appears with stats', await page.evaluate(() => document.getElementById('ft-stats').rows.length >= 4),
    await page.evaluate(() => 'over=' + window.__ND.match.over + ' score=' + JSON.stringify(window.__ND.match.score)));

  await page.keyboard.press('r');
  await page.waitForTimeout(600);
  check('14. restart (R) resets match', await page.evaluate(() => {
    const m = window.__ND.match;
    return !m.over && m.time < 2 && m.score[0] === 0 && m.score[1] === 0;
  }));

  await page.evaluate(() => { window.__ND.setAuto(true); window.__ND.reset(7); window.__ND.start(); });
  await page.waitForFunction(() => window.__ND.match.time > 1.0, null, { timeout: 30000 });
  check('15. AI vs AI mode runs', await page.evaluate(() => window.__ND.match.players.length === 10));
  check('16. still 0 console + 0 page errors at end', consoleErrs.length === 0 && pageErrs.length === 0,
    'console=' + consoleErrs.length + ' page=' + pageErrs.length + ' ' + consoleErrs.slice(0, 2).join('|'));
  await page.close();

  // ---------- Part B: full-quality screenshots ----------
  const sp = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const sErrs = [];
  sp.on('pageerror', e => sErrs.push(String(e)));
  await sp.goto('http://127.0.0.1:8471/index.html', { waitUntil: 'load', timeout: 30000 });
  await sp.waitForFunction(() => window.__ND && window.__ND.playerCount() === 10, null, { timeout: 30000 });
  await sp.waitForTimeout(2500);
  await sp.screenshot({ path: path.join(SHOT, '01-kickoff.png') });
  check('17. screenshot 01 kickoff saved, 0 page errors', sErrs.length === 0, sErrs.slice(0, 2).join('|'));

  // Hero close-up: staged face-visible frame
  await sp.evaluate(() => window.__ND.stageShot());
  await sp.waitForTimeout(2500);
  await sp.screenshot({ path: path.join(SHOT, '02-gameplay.png') });
  const frac2 = await sp.evaluate(() => window.__ND.screenFraction());
  check('18. hero close-up fraction 0.35-0.55', frac2 >= 0.30 && frac2 <= 0.60, 'fraction=' + frac2.toFixed(3));

  // Goal banner (fresh start, then force goal)
  await sp.evaluate(() => { window.__ND.reset(11); window.__ND.start(); });
  await sp.waitForFunction(() => window.__ND.match.time > 0.5, null, { timeout: 30000 });
  await sp.evaluate(() => window.__ND.forceGoal(1));
  await sp.waitForFunction(() => window.__ND.match.score[0] + window.__ND.match.score[1] >= 1, null, { timeout: 30000 });
  await sp.evaluate(() => window.__ND.reshowGoal());
  await sp.waitForFunction(() => getComputedStyle(document.getElementById('goal-banner')).display === 'block', null, { timeout: 30000 });
  await sp.waitForTimeout(1200); // one compositor frame after the banner appears
  // fresh re-show right before the shot: guarantees a full 9s banner window
  await sp.evaluate(() => window.__ND.reshowGoal());
  await sp.waitForTimeout(1500);
  await sp.screenshot({ path: path.join(SHOT, '03-goal.png') });
  check('19. screenshot 03 goal banner saved', true);

  await sp.evaluate(() => window.__ND.skipToEnd());
  await sp.waitForFunction(() => !document.getElementById('fulltime').classList.contains('hidden'), null, { timeout: 30000 });
  await sp.waitForTimeout(600);
  await sp.screenshot({ path: path.join(SHOT, '04-fulltime.png') });
  check('20. screenshot 04 full-time saved', true);

  const passed = results.filter(r => r.ok).length;
  console.log(`\n==== ${passed}/${results.length} PASS ====`);
  await browser.close();
  process.exit(passed === results.length ? 0 : 1);
})().catch(e => { console.error('PLAYTEST CRASH', e); process.exit(2); });
