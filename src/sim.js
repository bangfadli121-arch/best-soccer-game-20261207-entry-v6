// NIGHT DERBY — pure 2D match simulation (no DOM, no Three.js).
// Field: x = length axis (goals at x = +/-HALF_L), z = width axis.
// Teams: 0 = RIMBA FC (red, attacks +x), 1 = GARUDA FC (blue, attacks -x).
// Deterministic with a seed so headless balance sims are reproducible.

export const FIELD = { L: 60, W: 40, GOAL_W: 6, GOAL_H: 2.4, MATCH_LEN: 120 };
export const TEAM_NAMES = ['RIMBA FC', 'GARUDA FC'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = ['Budi', 'Agus', 'Rizky', 'Dedi', 'Fajar', 'Andi', 'Yoga', 'Rian', 'Eko', 'Made', 'Putra', 'Joko'];
const LAST_NAMES = ['Santoso', 'Pratama', 'Wijaya', 'Kusuma', 'Saputra', 'Hidayat', 'Nugroho', 'Setiawan', 'Gunawan', 'Ramadhan', 'Firmansyah', 'Maulana'];
const SKIN_TONES = [0xc68e5e, 0x8d5524, 0xa06b3f, 0xd9a066, 0x6f3f1d, 0xb57a45];
const HAIR_STYLES = ['short', 'buzz', 'fade', 'curly', 'spiky', 'mohawk'];

function makePlayers(rng) {
  const roles = ['GK', 'DF', 'DF', 'MF', 'FW'];
  const nums = [1, 4, 5, 8, 9];
  const players = [];
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      const skin = SKIN_TONES[Math.floor(rng() * SKIN_TONES.length)];
      players.push({
        team, role: roles[i], num: nums[i],
        name: FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)] + ' ' + LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)],
        skin, hair: HAIR_STYLES[Math.floor(rng() * HAIR_STYLES.length)],
        hairColor: ['#14100c', '#241a12', '#0d0d0d', '#3a2415'][Math.floor(rng() * 4)],
        x: 0, z: 0, vx: 0, vz: 0, speed: 6.4 + rng() * 1.6,
        home: { x: 0, z: 0 }, facing: team === 0 ? 0 : Math.PI,
        runPhase: rng() * Math.PI * 2, kickT: 0, hasBall: false,
        aiT: rng() * 0.2, tx: 0, tz: 0, // current AI target
      });
    }
  }
  return players;
}

function formationSpot(team, role, idx) {
  // Home positions (team 0 defends -x goal, attacks +x). Mirror for team 1.
  const s = team === 0 ? 1 : -1;
  const spots = {
    GK: { x: -27, z: 0 }, DF: { x: -16, z: idx === 1 ? -9 : 9 },
    MF: { x: -4, z: 0 }, FW: { x: 8, z: 0 },
  };
  const p = spots[role];
  return { x: p.x * s, z: p.z };
}

export function createMatch(seed = 1) {
  const rng = mulberry32(seed);
  const players = makePlayers(rng);
  for (const p of players) {
    const h = formationSpot(p.team, p.role, p.num);
    p.home = h; p.x = h.x; p.z = h.z; p.tx = h.x; p.tz = h.z;
  }
  const m = {
    seed, rng, time: 0, over: false, phase: 'kickoff', phaseT: 0,
    score: [0, 0], ball: { x: 0, z: 0, vx: 0, vz: 0 },
    players, carrier: null, lastTouch: 0, kickoffTeam: 0,
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0], possession: [0, 0], goals: [0, 0] },
    events: [], goalFlash: 0, scorer: null,
  };
  resetKickoff(m, 0);
  return m;
}

function resetKickoff(m, team) {
  m.phase = 'kickoff'; m.phaseT = 0;
  m.ball.x = 0; m.ball.z = 0; m.ball.vx = 0; m.ball.vz = 0;
  for (const p of m.players) {
    const h = formationSpot(p.team, p.role, p.num);
    // FW of kickoff team starts at centre spot
    if (p.team === team && p.role === 'FW') { p.x = -1.2; p.z = 0; }
    else if (p.team !== team && p.role === 'FW') { p.x = 3.5; p.z = 0; }
    else { p.x = h.x; p.z = h.z; }
    p.vx = 0; p.vz = 0; p.hasBall = false; p.tx = p.x; p.tz = p.z;
  }
  m.carrier = null; m.kickoffTeam = team;
  m.goalFlash = 0;
}

export function nearestToBall(m, team) {
  let best = null, bd = 1e9;
  for (const p of m.players) {
    if (team !== undefined && p.team !== team) continue;
    const d = (p.x - m.ball.x) ** 2 + (p.z - m.ball.z) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function goalX(team) { return team === 0 ? FIELD.L / 2 : -FIELD.L / 2; } // goal a team attacks
function ownGoalX(team) { return team === 0 ? -FIELD.L / 2 : FIELD.L / 2; }

function dist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

function shootAt(m, p, power, targetZ) {
  const gx = goalX(p.team);
  const dx = gx - m.ball.x, dz = targetZ - m.ball.z;
  const d = Math.hypot(dx, dz) || 1;
  const sp = power;
  m.ball.vx = (dx / d) * sp; m.ball.vz = (dz / d) * sp;
  m.stats.shots[p.team]++;
  m.lastTouch = p.team;
  p.kickT = 0.45; p.hasBall = false; m.carrier = null;
}

function passTo(m, p, mate) {
  const dx = mate.x - m.ball.x, dz = mate.z - m.ball.z;
  const d = Math.hypot(dx, dz) || 1;
  const sp = Math.min(13, 5 + d * 0.45);
  m.ball.vx = (dx / d) * sp; m.ball.vz = (dz / d) * sp;
  m.stats.passes[p.team]++;
  m.lastTouch = p.team;
  p.kickT = 0.35; p.hasBall = false; m.carrier = null;
}

function aiDecide(m, p, dt) {
  p.aiT -= dt;
  if (p.aiT > 0) return;
  p.aiT = 0.12 + m.rng() * 0.08;
  const ball = m.ball;
  const gx = goalX(p.team), ogx = ownGoalX(p.team);
  const goalDist = Math.hypot(gx - p.x, 0 - p.z);
  const isCarrier = m.carrier === p;

  if (isCarrier) {
    // Carrier: shoot if in range, pass if pressured, else dribble to goal.
    const opp = m.players.filter(q => q.team !== p.team);
    const nearestOpp = opp.reduce((a, b) => dist(a, ball) < dist(b, ball) ? a : b);
    const pressure = dist(nearestOpp, ball);
    const shootRange = p.role === 'FW' ? 20 : p.role === 'MF' ? 16 : 12;
    if (goalDist < shootRange && m.rng() < 0.75) {
      const tz = (m.rng() * 2 - 1) * (FIELD.GOAL_W / 2 - 0.6);
      shootAt(m, p, 15 + m.rng() * 5, tz);
      return;
    }
    if (pressure < 2.2 && m.rng() < 0.6) {
      const mates = m.players.filter(q => q.team === p.team && q !== p && q.role !== 'GK');
      const mate = mates[Math.floor(m.rng() * mates.length)];
      passTo(m, p, mate);
      return;
    }
    // Dribble: toward goal, veer away from nearest defender.
    let tx = gx - Math.sign(gx) * 2, tz = 0;
    if (pressure < 4) tz = (nearestOpp.z < p.z ? 1 : -1) * 3;
    else tz = p.z * 0.3;
    p.tx = tx; p.tz = tz;
    return;
  }

  if (m.carrier && m.carrier.team === p.team) {
    // Support run: spread out ahead of the ball.
    if (p.role === 'GK') { p.tx = ogx + (p.team === 0 ? 2.5 : -2.5); p.tz = ball.z * 0.25; return; }
    const fwd = p.team === 0 ? 1 : -1;
    p.tx = Math.max(-26, Math.min(26, ball.x + fwd * (6 + p.num)));
    p.tz = Math.max(-16, Math.min(16, (p.role === 'DF' ? -8 : p.role === 'FW' ? 6 : 0) + (p.num % 2 ? 7 : -7)));
    return;
  }

  if (m.carrier && m.carrier.team !== p.team) {
    // Defending: closest chases ball, others goal-side.
    const chaser = m.players.filter(q => q.team === p.team && q.role !== 'GK')
      .reduce((a, b) => dist(a, ball) < dist(b, ball) ? a : b);
    if (p === chaser) { p.tx = ball.x; p.tz = ball.z; return; }
    if (p.role === 'GK') { p.tx = ogx + (p.team === 0 ? 2.2 : -2.2); p.tz = Math.max(-3, Math.min(3, ball.z * 0.35)); return; }
    const fwd = p.team === 0 ? 1 : -1;
    p.tx = Math.max(-26, Math.min(26, ball.x - fwd * 3 + (p.num % 2 ? 4 : -4)));
    p.tz = Math.max(-15, Math.min(15, ball.z * 0.6 + (p.num % 2 ? 5 : -5)));
    return;
  }

  // Loose ball: nearest player of each team goes for it.
  const chaser = m.players.filter(q => q.team === p.team)
    .reduce((a, b) => dist(a, ball) < dist(b, ball) ? a : b);
  if (p === chaser) { p.tx = ball.x + ball.vx * 0.2; p.tz = ball.z + ball.vz * 0.2; return; }
  if (p.role === 'GK') { p.tx = ogx + (p.team === 0 ? 2.2 : -2.2); p.tz = ball.z * 0.3; return; }
  p.tx = p.home.x; p.tz = p.home.z;
}

export function step(m, dt, human) {
  if (m.over) return;
  m.time += dt;
  if (m.phase === 'kickoff') {
    m.phaseT += dt;
    if (m.phaseT > 0.6) { m.phase = 'play'; }
  }
  if (m.time >= FIELD.MATCH_LEN) {
    m.over = true; m.phase = 'fulltime';
    m.events.push({ t: m.time, type: 'fulltime', score: [...m.score] });
    return;
  }
  if (m.goalFlash > 0) m.goalFlash -= dt;

  const ball = m.ball;
  // Possession clock
  if (m.carrier) m.stats.possession[m.carrier.team] += dt;

  // --- AI + movement ---
  for (const p of m.players) {
    const isHuman = human && p === human;
    if (!isHuman) aiDecide(m, p, dt);
    let tx = p.tx, tz = p.tz, wantSpeed = p.speed;
    if (isHuman) { tx = human.tx; tz = human.tz; wantSpeed = human.speed; }
    // Carrier dribbles slower; chaser sprints.
    if (m.carrier === p) wantSpeed *= 0.82;
    const dx = tx - p.x, dz = tz - p.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.15) {
      const ax = (dx / d) * wantSpeed * 3.2, az = (dz / d) * wantSpeed * 3.2;
      p.vx += ax * dt; p.vz += az * dt;
      const sp = Math.hypot(p.vx, p.vz), max = wantSpeed;
      if (sp > max) { p.vx *= max / sp; p.vz *= max / sp; }
      p.facing = Math.atan2(-dz, dx); // facing angle in world (x right, z toward camera)
    } else {
      p.vx *= Math.max(0, 1 - dt * 6); p.vz *= Math.max(0, 1 - dt * 6);
    }
    p.x += p.vx * dt; p.z += p.vz * dt;
    p.x = Math.max(-FIELD.L / 2 - 2, Math.min(FIELD.L / 2 + 2, p.x));
    p.z = Math.max(-FIELD.W / 2 - 2, Math.min(FIELD.W / 2 + 2, p.z));
    const spd = Math.hypot(p.vx, p.vz);
    p.runPhase += dt * (4 + spd * 1.6);
    if (p.kickT > 0) p.kickT -= dt;
  }

  // --- Ball ---
  if (m.carrier) {
    const c = m.carrier;
    const fx = Math.cos(c.facing), fz = -Math.sin(c.facing);
    ball.x = c.x + fx * 0.55; ball.z = c.z + fz * 0.55;
    ball.vx = 0; ball.vz = 0;
  } else {
    ball.x += ball.vx * dt; ball.z += ball.vz * dt;
    const fr = Math.max(0, 1 - dt * 0.9);
    ball.vx *= fr; ball.vz *= fr;
    if (Math.hypot(ball.vx, ball.vz) < 0.05) { ball.vx = 0; ball.vz = 0; }
  }

  // Ball out of bounds (sidelines): soft bounce back in, keeps play flowing.
  if (Math.abs(ball.z) > FIELD.W / 2) {
    ball.z = Math.sign(ball.z) * FIELD.W / 2;
    ball.vz = -ball.vz * 0.45;
  }
  // Behind goal line but outside goal mouth: bounce off the end line.
  if (Math.abs(ball.x) > FIELD.L / 2 && Math.abs(ball.z) > FIELD.GOAL_W / 2) {
    ball.x = Math.sign(ball.x) * FIELD.L / 2;
    ball.vx = -ball.vx * 0.45;
  }

  // Goal check
  if (Math.abs(ball.x) >= FIELD.L / 2 && Math.abs(ball.z) < FIELD.GOAL_W / 2 - 0.15) {
    const scorerTeam = ball.x > 0 ? 0 : 1; // ball in +x goal => team 0 (attacks +x) scores
    onGoal(m, scorerTeam);
    return;
  }

  // --- Ball pickup / tackle ---
  if (!m.carrier) {
    let best = null, bd = 1e9;
    for (const p of m.players) {
      const d = Math.hypot(p.x - ball.x, p.z - ball.z);
      if (d < bd) { bd = d; best = p; }
    }
    const ballSpeed = Math.hypot(ball.vx, ball.vz);
    if (best && bd < 0.55) {
      // GK save: fast shot near goal has a save chance.
      if (best.role === 'GK' && ballSpeed > 9 && m.rng() < 0.45) {
        ball.vx = -ball.vx * 0.35 + (m.rng() - 0.5) * 6;
        ball.vz = (m.rng() - 0.5) * 8;
        m.stats.tackles[best.team]++;
        m.events.push({ t: m.time, type: 'save', team: best.team, name: best.name });
        return;
      }
      if (ballSpeed < 12 || best.role !== 'GK') {
        best.hasBall = true; m.carrier = best; m.lastTouch = best.team;
        ball.vx = 0; ball.vz = 0;
      }
    }
  } else {
    // Tackle: opponent close to carrier steals.
    const c = m.carrier;
    for (const q of m.players) {
      if (q.team === c.team) continue;
      const d = Math.hypot(q.x - c.x, q.z - c.z);
      if (d < 0.6 && m.rng() < dt * 1.1) {
        c.hasBall = false; m.carrier = null;
        q.hasBall = true; m.carrier = q; m.lastTouch = q.team;
        m.stats.tackles[q.team]++;
        ball.vx = 0; ball.vz = 0;
        m.events.push({ t: m.time, type: 'tackle', team: q.team, name: q.name });
        break;
      }
    }
  }
}

function onGoal(m, team) {
  m.score[team]++;
  m.stats.goals[team]++;
  const scorer = m.carrier || nearestToBall(m, team);
  m.scorer = scorer ? { name: scorer.name, num: scorer.num, team } : null;
  m.events.push({ t: m.time, type: 'goal', team, score: [...m.score], scorer: m.scorer });
  m.goalFlash = 3.2;
  m.phase = 'goal'; m.phaseT = 0;
  resetKickoff(m, 1 - team);
}

export function humanKick(m, p) {
  if (m.carrier !== p || m.phase !== 'play') return false;
  const gx = goalX(p.team);
  const goalDist = Math.hypot(gx - m.ball.x, 0 - m.ball.z);
  if (goalDist < 22) {
    const tz = (m.rng() * 2 - 1) * (FIELD.GOAL_W / 2 - 0.6);
    shootAt(m, p, 16 + m.rng() * 4, tz);
  } else {
    // Pass forward to best-positioned mate.
    const mates = m.players.filter(q => q.team === p.team && q !== p && q.role !== 'GK');
    mates.sort((a, b) => Math.abs(goalX(p.team) - b.x) - Math.abs(goalX(p.team) - a.x));
    passTo(m, p, mates[0]);
  }
  return true;
}

// Headless full-match run used by the balance test.
export function runMatch(seed) {
  const m = createMatch(seed);
  const dt = 1 / 60;
  let guard = 0;
  while (!m.over && guard++ < 20000) step(m, dt, null);
  return m;
}
