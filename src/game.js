// NIGHT DERBY — WebGL render + game shell. Three.js r160 vendored locally.
// Player anatomy is built from LatheGeometry muscle profiles with real joints;
// faces are painted canvas textures; jerseys carry fabric + number texture.
import * as THREE from '../vendor/three.module.js';
import { createMatch, step, nearestToBall, humanKick, FIELD, TEAM_NAMES } from './sim.js';

const $ = id => document.getElementById(id);
const TEAM_COLOR = [0xb00018, 0x0a4fd6];       // RIMBA red / GARUDA blue
const TEAM_COLOR_CSS = ['#c8102e', '#0a5ae0'];
const SHORTS_COLOR = [0xffffff, 0x0a1e46];
const SOCK_COLOR = [0xb00018, 0x0a4fd6];

// ---------------- canvas texture helpers ----------------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noiseOver(ctx, w, h, n, alpha, light) {
  for (let i = 0; i < n; i++) {
    const g = Math.floor(Math.random() * 60);
    ctx.fillStyle = light ? `rgba(255,255,255,${Math.random() * alpha})` : `rgba(0,0,0,${Math.random() * alpha})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

function skinTexture(tone) {
  const base = '#' + tone.toString(16).padStart(6, '0');
  return canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    // subtle mottling so skin is never one flat plastic orange
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.03)' : 'rgba(255,220,180,0.04)';
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 0, 7); ctx.fill();
    }
    // faint cheek warmth
    const g = ctx.createRadialGradient(30, 70, 4, 30, 70, 40);
    g.addColorStop(0, 'rgba(180,60,40,0.10)'); g.addColorStop(1, 'rgba(180,60,40,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function faceTexture(tone, style) {
  // Painted on a partial sphere facing +z: eyes, brows, nose shadow, mouth.
  const base = '#' + tone.toString(16).padStart(6, '0');
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    noiseOver(ctx, w, h, 300, 0.03, false);
    // soft shading: darker at edges, warm light from upper left
    const g = ctx.createRadialGradient(90, 60, 10, 128, 128, 190);
    g.addColorStop(0, 'rgba(255,235,200,0.20)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // nose: shadow + highlight ridge (strong, reads at broadcast distance)
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.moveTo(128, 106); ctx.lineTo(118, 158); ctx.lineTo(138, 158); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,200,0.45)';
    ctx.beginPath(); ctx.moveTo(130, 104); ctx.lineTo(125, 150); ctx.lineTo(135, 150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(121, 162, 6.5, 4.5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(135, 162, 6.5, 4.5, 0, 0, 7); ctx.fill();
    // cheekbone shadows: soft shading under the cheekbones
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(70, 150, 14, 8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(186, 150, 14, 8, 0, 0, 7); ctx.fill();
    // eyes — BIG: at 5-7 m a 15px eye is 4px on screen, invisible. 30px reads.
    for (const ex of [92, 164]) {
      ctx.fillStyle = '#f5efe6';
      ctx.beginPath(); ctx.ellipse(ex, 94, 30, 15, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a1a0e';
      ctx.beginPath(); ctx.arc(ex, 94, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(ex, 94, 4.5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(ex + 4, 90, 3, 0, 7); ctx.fill();
      // upper lid line
      ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(ex - 30, 90); ctx.quadraticCurveTo(ex, 80, ex + 30, 90); ctx.stroke();
    }
    // brows (style varies) — thick, high contrast
    ctx.strokeStyle = 'rgba(20,12,6,0.9)'; ctx.lineWidth = style === 'spiky' ? 10 : 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(70, 73); ctx.quadraticCurveTo(92, 63, 114, 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(142, 72); ctx.quadraticCurveTo(164, 63, 186, 73); ctx.stroke();
    // mouth — wide, dark, reads at distance
    ctx.strokeStyle = 'rgba(90,30,20,0.95)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(96, 196); ctx.quadraticCurveTo(128, 204, 160, 196); ctx.stroke();
    ctx.fillStyle = 'rgba(120,40,28,0.8)';
    ctx.beginPath(); ctx.moveTo(96, 196); ctx.quadraticCurveTo(128, 212, 160, 196); ctx.quadraticCurveTo(128, 201, 96, 196); ctx.fill();
    // jaw shading
    const jg = ctx.createLinearGradient(0, 210, 0, 256);
    jg.addColorStop(0, 'rgba(0,0,0,0)'); jg.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = jg; ctx.fillRect(0, 210, w, 46);
  });
}

function jerseyTexture(baseHex, num, isBack) {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, w, h);
    // fabric weave noise
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    // cloth folds: soft vertical shading bands
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * w;
      const g = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 18, 0, 36, h);
    }
    // chest shadow band: gives the torso volume instead of a flat red tube
    const chest = ctx.createLinearGradient(0, 300, 0, 340);
    chest.addColorStop(0, 'rgba(0,0,0,0)'); chest.addColorStop(0.5, 'rgba(0,0,0,0.12)'); chest.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = chest; ctx.fillRect(0, 300, w, 40);
    // diagonal sash stripes
    ctx.save(); ctx.globalAlpha = 0.20; ctx.fillStyle = '#ffffff';
    ctx.translate(w / 2, h / 2); ctx.rotate(-0.5);
    ctx.fillRect(-w, -14, w * 2, 10); ctx.fillRect(-w, 8, w * 2, 5);
    ctx.restore();
    // collar shadow at top
    const cg = ctx.createLinearGradient(0, 0, 0, 46);
    cg.addColorStop(0, 'rgba(0,0,0,0.35)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, w, 46);
    ctx.font = 'bold 210px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (isBack) {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 6;
      ctx.strokeText(String(num), w / 2, h / 2 + 10);
      ctx.fillText(String(num), w / 2, h / 2 + 10);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 44px Arial';
      ctx.fillText('NIGHT DERBY', w / 2, h * 0.42);
      ctx.font = 'bold 30px Arial'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('RIMBA  •  GARUDA', w / 2, h * 0.52);
    }
  });
}

function grassTexture() {
  return canvasTex(2048, 2048, (ctx, w, h) => {
    ctx.fillStyle = '#18391f'; ctx.fillRect(0, 0, w, h);
    // 10 mowing stripes across the length
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(i * (w / 10), 0, w / 10, h);
    }
    // grass blade noise
    for (let i = 0; i < 26000; i++) {
      const v = Math.random();
      ctx.fillStyle = v < 0.5 ? 'rgba(0,0,0,0.10)' : (v < 0.8 ? 'rgba(60,140,70,0.12)' : 'rgba(200,230,160,0.07)');
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 3 + Math.random() * 5);
    }
    // worn patches near centre + goals
    for (const [cx, cy, r] of [[1024, 1024, 260], [120, 1024, 180], [1928, 1024, 180]]) {
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
      g.addColorStop(0, 'rgba(120,110,60,0.16)'); g.addColorStop(1, 'rgba(120,110,60,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }, [8, 5]);
}

function crowdTexture() {
  return canvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#46536b'; ctx.fillRect(0, 0, w, h);
    // dense BRIGHT crowd dots — a readable mass, never neon pins
    const palette = ['#c9a184', '#d8cdb8', '#e0d6c0', '#b0b8c8', '#d8b060', '#a85048', '#5a7ab0', '#8a9a7a', '#c08070', '#e8e0d0'];
    for (let i = 0; i < 6500; i++) {
      ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
      const x = Math.random() * w, y = Math.random() * h;
      ctx.beginPath(); ctx.arc(x, y, 3 + Math.random() * 3, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x - 2, y + 2, 4, 4);
    }
    // shirt flashes (visible but desaturated)
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = ['rgba(190,60,60,0.65)', 'rgba(60,90,190,0.65)', 'rgba(210,190,90,0.65)', 'rgba(230,230,230,0.6)'][i % 4];
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 3.5, 0, 7); ctx.fill();
    }
  }, [6, 2]);
}

function ledTexture(text) {
  return canvasTex(1024, 128, (ctx, w, h) => {
    ctx.fillStyle = '#b00000'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 0, w, 10); ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}

function ballTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4f2ec'; ctx.fillRect(0, 0, w, h);
    // classic panel pattern: dark pentagons + red/blue accents
    const pent = (cx, cy, r, fill) => {
      ctx.fillStyle = fill; ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    };
    pent(90, 70, 42, '#151515'); pent(260, 150, 46, '#151515'); pent(430, 60, 40, '#151515');
    pent(170, 210, 34, '#b00018'); pent(360, 210, 34, '#0a4fd6'); pent(510, 150, 30, '#151515'); pent(10, 170, 30, '#151515');
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64 + 40, h); ctx.stroke(); }
    noiseOver(ctx, w, h, 800, 0.04, false);
  });
}

// ---------------- player builder ----------------
// Lathe profile helper: pts = [[radius, y], ...] from bottom (y=0) to top.
function lathe(pts, mat, seg = 14) {
  const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
  const g = new THREE.LatheGeometry(v, seg);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

function buildPlayer(p) {
  const team = p.team;
  const roughJit = ((p.num * 7 + p.team * 3) % 5) * 0.03; // 0..0.12: no two players share the same plastic sheen
  const skinMat = new THREE.MeshStandardMaterial({ map: skinTexture(p.skin), roughness: 0.75 + roughJit * 0.5, metalness: 0.0 });
  const skinMat2 = new THREE.MeshStandardMaterial({ map: skinTexture(p.skin), roughness: 0.80 + roughJit * 0.5, metalness: 0.0 });
  const jerseyFront = new THREE.MeshStandardMaterial({ map: jerseyTexture(TEAM_COLOR_CSS[team], p.num, false), roughness: 0.78 });
  const jerseyBack = new THREE.MeshStandardMaterial({ map: jerseyTexture(TEAM_COLOR_CSS[team], p.num, true), roughness: 0.78 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: SHORTS_COLOR[team], roughness: 0.85 });
  const sockMat = new THREE.MeshStandardMaterial({ color: SOCK_COLOR[team], roughness: 0.8 });
  const bootMat = new THREE.MeshStandardMaterial({ color: p.num % 2 === 0 ? (team === 0 ? 0x1a1a1a : 0x8f0f0f) : (team === 0 ? 0xe8e8e8 : 0x1a1a1a), roughness: 0.35, metalness: 0.25 });
  const hairMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.hairColor), roughness: 0.95 });
  if ((p.num + p.team) % 3 === 0) hairMat.color.lerp(new THREE.Color(0xc8a860), 0.7); // render-side blonde variation

  const root = new THREE.Group();
  const body = new THREE.Group(); // bobs / leans
  root.add(body);

  // ---- torso: lathe, wide chest tapering to waist, scaled elliptical ----
  // y: 0 (waist, 0.85 world) .. 0.62 (shoulders, 1.47 world)
  const torso = lathe([[0.115, 0], [0.135, 0.10], [0.155, 0.30], [0.175, 0.46], [0.155, 0.56], [0.10, 0.62]], jerseyFront, 18);
  torso.scale.set(1.35, 1, 0.85);
  torso.position.y = 0.85;
  body.add(torso);
  // back number plate: thin curved panel on the back so the number reads from behind
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.165, 0.42, 16, 1, true, Math.PI * 0.72, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({ map: jerseyTexture(TEAM_COLOR_CSS[team], p.num, true), roughness: 0.78, side: THREE.DoubleSide }));
  plate.scale.set(1.35, 1, 0.85);
  plate.position.y = 1.14;
  body.add(plate);
  // collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.006, 8, 16), new THREE.MeshStandardMaterial({ color: TEAM_COLOR[team], roughness: 0.7 }));
  collar.rotation.x = Math.PI / 2; collar.position.y = 1.468; collar.scale.set(1.2, 0.9, 1);
  body.add(collar);

  // ---- neck + head ----
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.09, 12), skinMat2);
  neck.position.y = 1.51; neck.castShadow = true; body.add(neck);
  const headG = new THREE.Group(); headG.position.y = 1.65; body.add(headG);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.092, 24, 18), skinMat);
  skull.scale.set(1.06, 1.30, 1.10); skull.castShadow = true; headG.add(skull);
  // jaw/chin taper
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), skinMat2);
  jaw.scale.set(1.0, 0.9, 1.0); jaw.position.set(0, -0.055, 0.012); headG.add(jaw);
  // painted face: partial sphere slightly proud of the skull, front (+z).
  // NOTE: three.js SphereGeometry phi=PI/2 is +z, so the band must centre there.
  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.0995, 24, 18, Math.PI / 2 - 0.85, 1.7, Math.PI * 0.24, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ map: faceTexture(p.skin, p.hair), transparent: true, roughness: 0.6 }));
  face.scale.set(1, 1.25, 1.05);
  headG.add(face);
  // 3D nose: gives the face a silhouette so it reads as a face, not a flat mask
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 8), skinMat2);
  nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.012, 0.1); headG.add(nose);
  // ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), skinMat2);
    ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.092, 0, 0); headG.add(ear);
  }
  // hair cap: covers the crown only (theta 0..~68 deg) so the painted face
  // below the hairline stays visible; tilted slightly back.
  const hairTop = 0.34;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.096, 20, 12, 0, Math.PI * 2, 0, Math.PI * hairTop), hairMat);
  hair.scale.set(1.02, 1.27, 1.07); hair.position.set(0, 0.006, -0.008); hair.rotation.x = p.hair === 'fade' ? -0.18 : -0.15;
  hair.castShadow = true; headG.add(hair);
  if (p.hair === 'mohawk') {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.16), hairMat);
    strip.position.set(0, 0.115, 0); headG.add(strip);
  } else if (p.hair === 'short' || p.hair === 'buzz' || p.hair === 'spiky') {
    // fringe: 3 flat tufts over the forehead so hair reads as volume, not a helmet
    for (const fx of [-0.05, 0, 0.05]) {
      const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), hairMat);
      fringe.scale.set(1, 0.6, 0.8); fringe.position.set(fx, 0.055, 0.078); headG.add(fringe);
    }
  } else if (p.hair === 'curly') {
    for (let i = 0; i < 9; i++) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), hairMat);
      curl.position.set((Math.random() - 0.5) * 0.12, 0.105 + Math.random() * 0.02, (Math.random() - 0.5) * 0.08 - 0.01);
      headG.add(curl);
    }
  }

  // ---- shorts: waistband + TWO separate legs, dark centre gap ----
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.09, 16), shortsMat);
  waist.scale.set(1.25, 1, 0.85); waist.position.y = 0.90; waist.castShadow = true; body.add(waist);
  const gap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.16), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 1 }));
  gap.position.y = 0.78; body.add(gap);

  // ---- arms: shoulder pivot -> upper arm lathe -> elbow pivot -> forearm lathe -> hand ----
  function buildArm(side) { // side: -1 left, +1 right
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 1.43, 0);
    // deltoid cap (jersey sleeve over the shoulder): reads as a shoulder joint,
    // not a capsule glued to the torso
    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10),
      new THREE.MeshStandardMaterial({ color: TEAM_COLOR[team], roughness: 0.8 }));
    delt.scale.set(0.85, 0.75, 0.9); delt.position.set(0, -0.045, 0); shoulder.add(delt);
    const bicep = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
    bicep.scale.set(1.2, 1, 1); bicep.position.set(0, -0.14, 0.03); shoulder.add(bicep);
    const upper = lathe([[0.080, 0], [0.095, 0.10], [0.100, 0.20], [0.085, 0.30], [0.070, 0.31]], skinMat, 12);
    upper.position.y = -0.31; // hangs down from pivot
    shoulder.add(upper);
    // sleeve cuff
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: TEAM_COLOR[team], roughness: 0.8 }));
    sleeve.position.y = -0.06; shoulder.add(sleeve);
    const elbow = new THREE.Group(); elbow.position.y = -0.31; shoulder.add(elbow);
    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), skinMat2);
    elbow.add(elbowBall);
    const fore = lathe([[0.072, 0], [0.080, 0.10], [0.082, 0.18], [0.070, 0.27], [0.058, 0.28]], skinMat2, 12);
    fore.position.y = -0.28; elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat2);
    hand.scale.set(0.8, 1.25, 0.9); hand.position.y = -0.315; elbow.add(hand);
    body.add(shoulder);
    return { shoulder, elbow };
  }
  const armL = buildArm(-1), armR = buildArm(1);

  // ---- legs: hip pivot -> thigh lathe -> knee pivot -> calf lathe (+striped sock) -> boot ----
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.085, 0.86, 0);
    // shorts leg: short cylinder, clearly separate per leg
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.20, 12), shortsMat);
    shortLeg.position.y = -0.10; shortLeg.castShadow = true; hip.add(shortLeg);
    const thigh = lathe([[0.082, 0], [0.09, 0.12], [0.095, 0.24], [0.085, 0.34], [0.068, 0.42], [0.062, 0.43]], skinMat, 14);
    thigh.position.y = -0.43; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.43; hip.add(knee);
    const calf = lathe([[0.062, 0], [0.072, 0.10], [0.08, 0.20], [0.068, 0.32], [0.05, 0.40], [0.042, 0.42]], sockMat, 14);
    calf.position.y = -0.42; knee.add(calf);
    // sock stripes: two thin white bands
    for (const sy of [-0.10, -0.16]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 6, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
      band.rotation.x = Math.PI / 2; band.position.y = sy; knee.add(band);
    }
    // boot: elongated box + toe, pointing +z (forward)
    const boot = new THREE.Group(); boot.position.y = -0.44; knee.add(boot);
    const bootBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.27), bootMat);
    bootBody.position.set(0, 0.035, 0.05); bootBody.castShadow = true; boot.add(bootBody);
    for (const lz of [0.02, 0.08]) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.02), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
      lace.position.set(0, 0.075, lz); boot.add(lace);
    }
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), bootMat);
    toe.scale.set(1, 0.65, 1.2); toe.position.set(0, 0.03, 0.17); boot.add(toe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.015, 0.26), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.6 }));
    sole.position.set(0, 0.008, 0.05); boot.add(sole);
    body.add(hip);
    return { hip, knee };
  }
  const legL = buildLeg(-1), legR = buildLeg(1);

  // contact shadow blob
  const blobTex = canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.35, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.015;
  root.add(blob);

  // (number sprites removed: floating pills read as UI bugs; the back plate
  // already carries the shirt number)

  root.userData = { body, headG, armL, armR, legL, legR, p };
  return root;
}

function animatePlayer(mesh, dt, t) {
  const u = mesh.userData, p = u.p;
  const spd = Math.hypot(p.vx, p.vz);
  const run = Math.min(1, spd / 5);
  const ph = p.runPhase;
  const swing = Math.sin(ph) * 0.65 * run;
  const swing2 = Math.sin(ph + Math.PI) * 0.65 * run;
  // legs
  u.legL.hip.rotation.x = swing;
  u.legR.hip.rotation.x = swing2;
  u.legL.knee.rotation.x = Math.max(0, -Math.sin(ph + 0.6)) * 0.9 * run + 0.18;
  u.legR.knee.rotation.x = Math.max(0, -Math.sin(ph + Math.PI + 0.6)) * 0.9 * run + 0.18;
  // arms counter-swing, elbows bent, arms held slightly away from the torso
  u.armL.shoulder.rotation.x = swing2 * 0.8 + 0.20;
  u.armR.shoulder.rotation.x = swing * 0.8 + 0.20;
  u.armL.shoulder.rotation.z = 0.16; u.armR.shoulder.rotation.z = -0.16;
  u.armL.elbow.rotation.x = -1.15 - run * 0.2;
  u.armR.elbow.rotation.x = -1.15 - run * 0.2;
  // goal celebration: scorer raises both arms (overrides the swing above)
  if (p.celebrate > 0) {
    p.celebrate -= dt;
    u.armL.shoulder.rotation.x = -2.4; u.armR.shoulder.rotation.x = -2.4;
    u.armL.elbow.rotation.x = -0.4; u.armR.elbow.rotation.x = -0.4;
  }
  // kick animation overrides kicking leg
  if (p.kickT > 0) {
    const k = p.kickT / 0.45; // 1 -> 0
    const leg = u.legR;
    leg.hip.rotation.x = -1.1 * Math.sin(k * Math.PI * 0.9);
    leg.knee.rotation.x = 0.25;
    u.armL.shoulder.rotation.x = -0.9; u.armR.shoulder.rotation.x = 0.6;
  }
  // torso lean + bob
  u.body.rotation.x = 0.12 + run * 0.10;
  u.headG.rotation.x = 0.08; // head slightly bowed forward, athletic
  u.body.position.y = Math.abs(Math.sin(ph)) * 0.035 * run;
  // head looks toward facing
  u.headG.rotation.y = 0;
}

// ---------------- scene ----------------
const canvasWrap = $('game');
const LOWFX = new URLSearchParams(location.search).has('lowfx');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(LOWFX ? 0.6 : Math.min(window.devicePixelRatio, 2));
renderer.debug.checkShaderErrors = false; // production: SwiftShader logs empty VALIDATE_STATUS false-positives for programs that render fine
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
canvasWrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060812);
scene.fog = new THREE.FogExp2(0x060812, 0.012);

const camera = new THREE.PerspectiveCamera(39.5, window.innerWidth / window.innerHeight, 0.05, 180);

// Lighting: warm night floodlights + long shadows
scene.add(new THREE.HemisphereLight(0x8fa8c8, 0x1d120b, 0.52));
const dirLight = new THREE.DirectionalLight(0xffd9b0, 1.6);
dirLight.position.set(-28, 16, -18);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(LOWFX ? 1024 : 2048, LOWFX ? 1024 : 2048);
dirLight.shadow.camera.left = -40; dirLight.shadow.camera.right = 40;
dirLight.shadow.camera.top = 30; dirLight.shadow.camera.bottom = -30;
dirLight.shadow.camera.far = 90; dirLight.shadow.bias = -0.0004;
scene.add(dirLight);
// Fill light from the broadcast-camera side: the key light comes from behind
// the far stands, so camera-facing surfaces (faces, far-stand fronts) were
// lit by hemisphere only and read near-black. This lifts them without
// killing the night mood (no shadows, warm, moderate intensity).
const fillLight = new THREE.DirectionalLight(0xcfd8ff, 0.7);
fillLight.position.set(10, 20, 36);
fillLight.target.position.set(0, 0, -12);
scene.add(fillLight, fillLight.target);
function flood(x, z, castShadow) {
  const s = new THREE.SpotLight(0xffd2a2, 1800, 60, 0.62, 0.45, 1.8);
  s.position.set(x, 18, z);
  s.target.position.set(x * 0.3, 0, z * 0.3);
  if (castShadow) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); }
  scene.add(s, s.target);
  return s;
}
flood(-24, -14, !LOWFX); flood(24, 14, false); flood(-24, 14, false); flood(24, -14, false);

// Floodlight pylons with glowing heads
const pylonMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.6, metalness: 0.7 });
const lampMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2cf, emissiveIntensity: 2.2 });
for (const [x, z] of [[-26, -16], [26, 16], [-26, 16], [26, -16]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 18, 8), pylonMat);
  pole.position.set(x, 9, z); scene.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.4), lampMat);
  head.position.set(x, 18.2, z); head.lookAt(0, 0, 0); scene.add(head);
}

// Grass
const grass = new THREE.Mesh(new THREE.PlaneGeometry(76, 52),
  new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.96, metalness: 0 }));
grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);

// Pitch lines (thin white planes, slightly above grass)
const lineMat = new THREE.MeshBasicMaterial({ color: 0xf2f6ee });
function pitchLine(w, d, x, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); scene.add(m);
}
pitchLine(FIELD.L, 0.12, 0, -FIELD.W / 2); pitchLine(FIELD.L, 0.12, 0, FIELD.W / 2);
pitchLine(0.12, FIELD.W, -FIELD.L / 2, 0); pitchLine(0.12, FIELD.W, FIELD.L / 2, 0);
pitchLine(0.12, FIELD.W, 0, 0);
const centreCircle = new THREE.Mesh(new THREE.RingGeometry(5.9, 6.05, 48), lineMat);
centreCircle.rotation.x = -Math.PI / 2; centreCircle.position.y = 0.02; scene.add(centreCircle);
const centreSpot = new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), lineMat);
centreSpot.rotation.x = -Math.PI / 2; centreSpot.position.y = 0.02; scene.add(centreSpot);
for (const s of [-1, 1]) { // penalty boxes
  pitchLine(11, 0.12, s * (FIELD.L / 2 - 5.5), -9); pitchLine(11, 0.12, s * (FIELD.L / 2 - 5.5), 9);
  pitchLine(0.12, 18, s * (FIELD.L / 2 - 11), 0);
  pitchLine(5.5, 0.12, s * (FIELD.L / 2 - 2.75), -4.5); pitchLine(5.5, 0.12, s * (FIELD.L / 2 - 2.75), 4.5);
  pitchLine(0.12, 9, s * (FIELD.L / 2 - 5.5), 0);
}

// Goals: posts + crossbar + net
function buildGoal(s) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.3 });
  for (const z of [-FIELD.GOAL_W / 2, FIELD.GOAL_W / 2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, FIELD.GOAL_H, 10), postMat);
    post.position.set(0, FIELD.GOAL_H / 2, z); post.castShadow = true; g.add(post);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, FIELD.GOAL_W, 10), postMat);
  bar.rotation.x = Math.PI / 2; bar.position.set(0, FIELD.GOAL_H, 0); g.add(bar);
  const netTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(i * 16, 0); ctx.lineTo(i * 16, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * 16); ctx.lineTo(w, i * 16); ctx.stroke(); }
  }, [4, 2]);
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.GOAL_W, FIELD.GOAL_H), netMat);
  back.position.set(s * 1.4, FIELD.GOAL_H / 2, 0); back.rotation.y = Math.PI / 2; g.add(back);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1.4, FIELD.GOAL_W), netMat);
  top.rotation.x = -Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.set(s * 0.7, FIELD.GOAL_H, 0); g.add(top);
  for (const z of [-FIELD.GOAL_W / 2, FIELD.GOAL_W / 2]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(1.4, FIELD.GOAL_H), netMat);
    side.rotation.y = Math.PI / 2; side.position.set(s * 0.7, FIELD.GOAL_H / 2, z); g.add(side);
  }
  g.position.set(s * FIELD.L / 2, 0, 0);
  scene.add(g);
}
buildGoal(-1); buildGoal(1);

// LED boards around the pitch (solid red, white bold text)
const ledTexts = ['NIGHT DERBY', 'RIMBA  •  GARUDA', 'MAKE.FUN', 'GOOOL!'];
function ledBoard(w, x, z, ry, text) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.12),
    new THREE.MeshStandardMaterial({ map: ledTexture(text), emissive: 0xffffff, emissiveMap: ledTexture(text), emissiveIntensity: 0.55, roughness: 0.5 }));
  m.position.set(x, 0.55, z); m.rotation.y = ry; scene.add(m);
}
ledBoard(30, 0, -FIELD.W / 2 - 1.6, 0, ledTexts[0]);
ledBoard(30, 0, FIELD.W / 2 + 1.6, Math.PI, ledTexts[1]);
ledBoard(20, -FIELD.L / 2 - 1.6, 0, Math.PI / 2, ledTexts[2]);
ledBoard(20, FIELD.L / 2 + 1.6, 0, -Math.PI / 2, ledTexts[3]);

// Stands: tiered rings with dark crowd-mass texture + instanced silhouette crowd
const crowdTex = crowdTexture();
const standMat = new THREE.MeshStandardMaterial({ map: crowdTex, roughness: 0.95 });
function stand(w, d, x, y, z, rx) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, 1.2), standMat);
  m.position.set(x, y, z); m.rotation.x = rx || 0; scene.add(m);
}
for (let tier = 0; tier < 3; tier++) {
  const y = 2.2 + tier * 3.2, off = FIELD.W / 2 + 5 + tier * 2.6;
  stand(FIELD.L + 22, 3.4, 0, y, -off, -0.25);
  stand(FIELD.L + 22, 3.4, 0, y, off, 0.25);
  const xo = FIELD.L / 2 + 5 + tier * 2.6;
  const a = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.4, FIELD.W + 10), standMat);
  a.position.set(-xo, y, 0); scene.add(a);
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.4, FIELD.W + 10), standMat);
  b.position.set(xo, y, 0); scene.add(b);
}
// roof rim + big screen
const rim = new THREE.Mesh(new THREE.BoxGeometry(FIELD.L + 30, 1.2, FIELD.W + 26),
  new THREE.MeshStandardMaterial({ color: 0x1c2333, roughness: 0.7, metalness: 0.5, side: THREE.BackSide }));
rim.position.y = 12; scene.add(rim);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.5),
  new THREE.MeshStandardMaterial({ map: ledTexture('NIGHT DERBY  0 - 0'), emissive: 0xffffff, emissiveMap: ledTexture('NIGHT DERBY  0 - 0'), emissiveIntensity: 0.7 }));
screen.position.set(0, 13.5, -FIELD.W / 2 - 8); scene.add(screen);

// Instanced crowd silhouettes in the front rows (muted, blurred mass)
{
  const geo = new THREE.CapsuleGeometry(0.22, 0.55, 3, 6);
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
  const count = 1100;
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  const palette = [0x8a90a0, 0xa89888, 0x707a90, 0x9a8078, 0x807890, 0xa89a78, 0xc0b090, 0x7a8ab0];
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const along = (Math.random() - 0.5) * (FIELD.L + 16);
    const row = Math.floor(Math.random() * 3);
    dummy.position.set(along, 1.6 + row * 3.2, side * (FIELD.W / 2 + 3.6 + row * 2.6));
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.scale.setScalar(0.9 + Math.random() * 0.3);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, col.setHex(palette[i % palette.length]));
  }
  inst.instanceMatrix.needsUpdate = true;
  scene.add(inst);
}

// Ball (real size: r = 0.11 m)
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18),
  new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.45 }));
ballMesh.castShadow = true; scene.add(ballMesh);
const ballBlob = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
ballBlob.rotation.x = -Math.PI / 2; ballBlob.position.y = 0.012; scene.add(ballBlob);

// Players
let match = createMatch(20261208);
const playerMeshes = new Map();
for (const p of match.players) {
  const mesh = buildPlayer(p);
  scene.add(mesh);
  playerMeshes.set(p, mesh);
}

// ---------------- HUD / UI ----------------
const hud = $('hud'), banner = $('goal-banner'), panel = $('fulltime'), overlay = $('start-overlay');
const scoreBug = $('score-bug'), clockEl = $('clock'), confettiCv = $('confetti');
const ctx2d = confettiCv.getContext('2d');
let confetti = [];
let started = false, paused = false, kickoffAt = 0, lastGoalTeam = 0, lastGoalAt = 0;

function fmtClock(t) {
  const s = Math.min(Math.floor(t), FIELD.MATCH_LEN);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function updateHUD() {
  scoreBug.innerHTML = `<b style="color:#ff5a6e">RIMBA</b> ${match.score[0]} — ${match.score[1]} <b style="color:#6ea8ff">GARUDA</b>`;
  clockEl.textContent = fmtClock(match.time);
  const poss = match.stats.possession;
  const tot = poss[0] + poss[1] || 1;
  $('poss').textContent = `Possession ${Math.round(poss[0] / tot * 100)}% — ${Math.round(poss[1] / tot * 100)}%`;
}
let bannerTimer = null;
function showGoal(team) {
  lastGoalTeam = team; lastGoalAt = Date.now();
  const sc = match.scorer;
  if (sc) {
    const scorer = match.players.find(p => p.team === sc.team && p.num === sc.num);
    if (scorer) scorer.celebrate = 3; // render-side only, not a sim rule
  }
  banner.innerHTML = `<div class="goal-big">GOOOL!</div><div class="goal-sub">${TEAM_NAMES[team]}${sc ? ` — #${sc.num} ${sc.name}` : ''}</div><div class="goal-score">${match.score[0]} — ${match.score[1]}</div>`;
  banner.classList.add('show');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.remove('show'), 9000);
  launchConfetti(team);
  updateHUD();
}
function launchConfetti(team) {
  confettiCv.width = window.innerWidth; confettiCv.height = window.innerHeight;
  const colors = team === 0 ? ['#ff2a3c', '#ffffff', '#ffd23e'] : ['#2a6bff', '#ffffff', '#ffd23e'];
  for (let i = 0; i < 220; i++) {
    confetti.push({ x: window.innerWidth / 2 + (Math.random() - 0.5) * 300, y: window.innerHeight * 0.35, vx: (Math.random() - 0.5) * 7, vy: -4 - Math.random() * 7, s: 4 + Math.random() * 6, c: colors[i % 3], r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3 });
  }
}
function showFulltime() {
  const s = match.stats;
  const poss = s.possession, tot = poss[0] + poss[1] || 1;
  const winner = match.score[0] > match.score[1] ? 'RIMBA FC MENANG!' : match.score[1] > match.score[0] ? 'GARUDA FC MENANG!' : 'IMBANG!';
  $('ft-title').textContent = 'FULL-TIME — ' + winner;
  $('ft-score').textContent = `RIMBA FC ${match.score[0]} — ${match.score[1]} GARUDA FC`;
  $('ft-stats').innerHTML = `
    <tr><td>Tembakan</td><td>${s.shots[0]}</td><td>${s.shots[1]}</td></tr>
    <tr><td>Umpan</td><td>${s.passes[0]}</td><td>${s.passes[1]}</td></tr>
    <tr><td>Tackle</td><td>${s.tackles[0]}</td><td>${s.tackles[1]}</td></tr>
    <tr><td>Penguasaan bola</td><td>${Math.round(poss[0] / tot * 100)}%</td><td>${Math.round(poss[1] / tot * 100)}%</td></tr>`;
  panel.classList.remove('hidden');
  updateHUD();
}
function resetMatch(seed) {
  paused = false; $('pause-note').classList.add('hidden');
  match = createMatch(seed === undefined ? (Date.now() % 100000) : seed);
  playerMeshes.clear();
  for (const m of [...scene.children]) { if (m.userData && m.userData.p) scene.remove(m); }
  for (const p of match.players) {
    const mesh = buildPlayer(p);
    scene.add(mesh); playerMeshes.set(p, mesh);
  }
  panel.classList.add('hidden');
  banner.classList.remove('show');
  updateHUD();
}

// ---------------- input ----------------
const keys = {};
let humanPlayer = null;
window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  if (e.key === ' ' && started && !paused && humanPlayer) humanKick(match, humanPlayer);
  if (e.key.toLowerCase() === 'p' && started) { paused = !paused; $('pause-note').classList.toggle('hidden', !paused); }
  if (e.key.toLowerCase() === 'r') { resetMatch(); }
  if (e.key === 'Enter' && !started) startGame();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function startGame() {
  started = true; overlay.classList.add('hidden');
  kickoffAt = performance.now();
}
$('start-btn').addEventListener('click', startGame);
$('again-btn').addEventListener('click', () => { resetMatch(); panel.classList.add('hidden'); });
$('watch-btn').addEventListener('click', () => { resetMatch(); started = true; overlay.classList.add('hidden'); autoMode = true; });

let autoMode = false;
function humanControl(dt) {
  if (!started || paused) return null;
  if (autoMode) return null;
  humanPlayer = nearestToBall(match, 0);
  if (!humanPlayer) return null;
  let mx = 0, mz = 0;
  if (keys['w'] || keys['arrowup']) mz -= 1;
  if (keys['s'] || keys['arrowdown']) mz += 1;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  const len = Math.hypot(mx, mz) || 1;
  // Camera looks from +z toward -z, so screen-up = -z = toward far goal line... map: up = -z, right = +x
  humanPlayer.tx = humanPlayer.x + (mx / len) * 6;
  humanPlayer.tz = humanPlayer.z + (mz / len) * 6;
  humanPlayer.speed = 7.6;
  if (mx || mz) humanPlayer.facing = Math.atan2(-(mz / len), mx / len);
  return humanPlayer;
}

// ---------------- camera ----------------
let camOverride = null; // test hook: {dist, height} for staged shots (goal close-up)
const camTarget = new THREE.Vector3(0, 1.05, 0);
const camPos = new THREE.Vector3(0, 2.6, 8.0);
function updateCamera(dt) {
  const focusX = match.ball.x * 0.75 + (match.carrier ? match.carrier.x * 0.25 : 0);
  const focusZ = match.ball.z * 0.75 + (match.carrier ? match.carrier.z * 0.25 : 0);
  const ballSpeed = Math.hypot(match.ball.vx, match.ball.vz);
  const dist = camOverride && camOverride.dist ? camOverride.dist : Math.max(5.2, Math.min(11.5, 5.9 + ballSpeed * 0.12 + Math.abs(focusX) * 0.04));
  const height = camOverride && camOverride.height ? camOverride.height : 2.2;
  const desired = new THREE.Vector3(focusX * 0.85, height, dist);
  const look = new THREE.Vector3(focusX, 1.15, focusZ * 0.6);
  const k = 1 - Math.exp(-dt * 3.2);
  camPos.lerp(desired, k);
  camTarget.lerp(look, k);
  camera.position.copy(camPos);
  camera.lookAt(camTarget);
}

// ---------------- main loop ----------------
let lastT = performance.now();
let lastGoalCount = 0;
let hudAcc = 1;
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.5, (now - lastT) / 1000); lastT = now;
  const dt = Math.min(0.05, rawDt);
  if (started && !paused && !match.over) {
    const human = humanControl(dt);
    const prevScore = match.score[0] + match.score[1];
    // substep the sim so match time tracks real time even at low frame rates
    let simLeft = rawDt;
    while (simLeft > 0 && !match.over) {
      const sdt = Math.min(simLeft, 1 / 60);
      step(match, sdt, human);
      simLeft -= sdt;
    }
    if (match.score[0] + match.score[1] > prevScore) {
      const ev = match.events[match.events.length - 1];
      if (ev && ev.type === 'goal') showGoal(ev.team);
    }
    if (match.over) showFulltime();
  }
  // sync meshes
  for (const p of match.players) {
    const mesh = playerMeshes.get(p);
    if (!mesh) continue;
    mesh.position.set(p.x, 0, p.z);
    mesh.rotation.y = p.facing + Math.PI / 2;
    animatePlayer(mesh, dt, now / 1000);
  }
  ballMesh.position.set(match.ball.x, 0.11, match.ball.z);
  ballMesh.rotation.x += match.ball.vz * dt * 4;
  ballMesh.rotation.z -= match.ball.vx * dt * 4;
  ballBlob.position.set(match.ball.x, 0.012, match.ball.z);
  updateCamera(rawDt);
  // confetti
  if (confetti.length) {
    ctx2d.clearRect(0, 0, confettiCv.width, confettiCv.height);
    confetti = confetti.filter(c => c.y < confettiCv.height + 20);
    for (const c of confetti) {
      c.vy += 0.12; c.x += c.vx; c.y += c.vy; c.r += c.vr;
      ctx2d.save(); ctx2d.translate(c.x, c.y); ctx2d.rotate(c.r);
      ctx2d.fillStyle = c.c; ctx2d.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx2d.restore();
    }
    if (!confetti.length) ctx2d.clearRect(0, 0, confettiCv.width, confettiCv.height);
  }
  hudAcc += rawDt;
  if (hudAcc > 0.25) { hudAcc = 0; updateHUD(); }
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
updateHUD();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Debug / test hooks (used by the headless playtest, not by gameplay).
window.__ND = {
  get match() { return match; },
  get started() { return started; },
  get paused() { return paused; },
  start: startGame,
  reset: resetMatch,
  setAuto: v => { autoMode = v; },
  forceGoal(team) {
    match.ball.x = team === 0 ? FIELD.L / 2 - 0.3 : -FIELD.L / 2 + 0.3;
    match.ball.z = 0; match.ball.vx = team === 0 ? 12 : -12; match.ball.vz = 0;
    match.carrier = null;
  },
  skipToEnd() { match.time = FIELD.MATCH_LEN - 0.5; },
  press(key, down) { keys[key] = down; },
  kick() { if (humanPlayer) humanKick(match, humanPlayer); },
  playerCount() { return match.players.length; },
  stageShot() {
    // Freeze a face-visible hero frame for screenshots: two forwards near the
    // ball, RIMBA forward turned toward the camera, GARUDA pressing.
    started = true; paused = true; overlay.classList.add('hidden');
    const fw0 = match.players.find(p => p.team === 0 && p.role === 'FW');
    const fw1 = match.players.find(p => p.team === 1 && p.role === 'FW');
    const mf0 = match.players.find(p => p.team === 0 && p.role === 'MF');
    if (fw0) { fw0.x = -0.9; fw0.z = 1.2; fw0.vx = 0; fw0.vz = 0; fw0.facing = -Math.PI / 2 + 0.35; fw0.runPhase = 0.9; fw0.kickT = 0; }
    if (fw1) { fw1.x = 1.1; fw1.z = -0.4; fw1.vx = 0; fw1.vz = 0; fw1.facing = Math.PI - 0.5; fw1.runPhase = 2.4; }
    if (mf0) { mf0.x = -3.2; mf0.z = -1.6; mf0.vx = 0; mf0.vz = 0; mf0.facing = -Math.PI / 2 - 0.3; mf0.runPhase = 1.2; }
    match.ball.x = 0.1; match.ball.z = 0.3; match.ball.vx = 0; match.ball.vz = 0;
    match.carrier = fw0 || null;
  },
  reshowGoal() { if (lastGoalAt) showGoal(lastGoalTeam); },
  keepBanner() { if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; } },
  setCam(o) { camOverride = o; }, // staged-shot camera override; setCam(null) restores broadcast cam
  get lastGoalAt() { return lastGoalAt; },
  screenFraction() {
    // nearest player height fraction of screen height
    const p = nearestToBall(match);
    if (!p) return 0;
    const d = camera.position.distanceTo(new THREE.Vector3(p.x, 1, p.z));
    return 1.78 / (2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  },
};
console.log('[NIGHT DERBY] ready — 5v5, 2-minute match, WebGL local Three.js r160');
