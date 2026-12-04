import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const menuEl = $('menu');
const hintEl = $('hint');
const againBtn = $('again');

const isTouch = window.matchMedia('(hover: none)').matches;
hintEl.textContent = isTouch ? 'Tap the burger' : 'Click the burger';

/* ---------- renderer / scene ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  // No WebGL: just show the menu
  hintEl.style.display = 'none';
  menuEl.classList.add('show');
  document.body.classList.add('menu-open');
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.78;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

const key = new THREE.DirectionalLight(0xfff0dd, 1.9);
key.position.set(4, 7, 6);
scene.add(key);
const rim = new THREE.DirectionalLight(0xff9a4d, 1.6);
rim.position.set(-6, 2, -4);
scene.add(rim);
scene.add(new THREE.AmbientLight(0xffffff, 0.25));

/* ---------- burger parts ---------- */
const R = 2;
const burger = new THREE.Group(); // tilts with the mouse
const stack = new THREE.Group(); // holds the pieces
stack.position.y = -0.15;
burger.add(stack);
scene.add(burger);

const pieces = [];
function addPiece(obj, x, y, z, order) {
  obj.position.set(x, y, z);
  stack.add(obj);
  pieces.push({
    obj,
    home: obj.position.clone(),
    homeQ: obj.quaternion.clone(),
    order,
    introSpin: (Math.random() - 0.5) * 5,
    launched: false,
    vel: new THREE.Vector3(),
    spin: new THREE.Vector3(),
    delay: 0,
  });
}

function colorBun(geom, rimHex, farHex, height, fromTop) {
  const pos = geom.attributes.position;
  const c1 = new THREE.Color(rimHex);
  const c2 = new THREE.Color(farHex);
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.abs(pos.getY(i)) / height);
    const k = fromTop ? t * t : Math.pow(t, 1.5);
    c.copy(c1).lerp(c2, k);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// order 0: bottom bun
{
  const g = new THREE.SphereGeometry(R, 56, 28, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  g.scale(1, 0.42, 1);
  colorBun(g, '#d89238', '#a8651f', R * 0.42, false);
  const body = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  const capG = new THREE.CircleGeometry(R, 56);
  capG.rotateX(-Math.PI / 2);
  const cap = new THREE.Mesh(capG, new THREE.MeshStandardMaterial({ color: '#f0c987', roughness: 0.8 }));
  const bun = new THREE.Group();
  bun.add(body, cap);
  addPiece(bun, 0, -0.9, 0, 0);
}

// order 1: lettuce
{
  const rad = R * 1.12;
  const g = new THREE.RingGeometry(0.01, rad, 96, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const r = Math.hypot(x, y) / rad;
    const a = Math.atan2(y, x);
    const z = Math.sin(a * 11 + r * 3) * 0.11 * r * r + Math.sin(a * 5 - r * 2) * 0.05 * r;
    p.setZ(i, z);
  }
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#79c140', roughness: 0.5, side: THREE.DoubleSide }));
  addPiece(m, 0, -0.8, 0, 1);
}

// order 2: tomato slices (3)
for (let k = 0; k < 3; k++) {
  const grp = new THREE.Group();
  const skin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 0.14, 40),
    new THREE.MeshStandardMaterial({ color: '#d63a2a', roughness: 0.35 })
  );
  grp.add(skin);
  const pulpG = new THREE.CircleGeometry(0.64, 40);
  pulpG.rotateX(-Math.PI / 2);
  const pulpMat = new THREE.MeshStandardMaterial({ color: '#f0604c', roughness: 0.3 });
  const top = new THREE.Mesh(pulpG, pulpMat);
  top.position.y = 0.075;
  grp.add(top);
  const seedMat = new THREE.MeshStandardMaterial({ color: '#f7d98b', roughness: 0.5 });
  for (let s = 0; s < 6; s++) {
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), seedMat);
    seed.scale.set(1, 0.4, 1.6);
    const a = (s / 6) * Math.PI * 2;
    seed.position.set(Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36);
    seed.rotation.y = -a;
    grp.add(seed);
  }
  const a = (k / 3) * Math.PI * 2 + 0.5;
  addPiece(grp, Math.cos(a) * 1.2, -0.62, Math.sin(a) * 1.2, 2 + k * 0.01);
}

// order 3: patty
{
  const g = new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.5, 72, 6, false);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const n = 1 + Math.sin(a * 7 + y * 5) * 0.025 + Math.sin(a * 13 + y * 9) * 0.015;
    p.setX(i, x * n);
    p.setZ(i, z * n);
    const v = 0.85 + Math.random() * 0.3;
    c.set('#4d2b1a').multiplyScalar(v);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  addPiece(m, 0, -0.2, 0, 3);
}

// order 4: cheese (melting corners)
{
  const g = new THREE.PlaneGeometry(3.7, 3.7, 20, 20);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const c = Math.max(0, Math.hypot(x, z) - 1.5);
    p.setY(i, -(c * c) * 0.42 - c * 0.08 + Math.sin(x * 3) * Math.sin(z * 3) * 0.015);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffb61e', roughness: 0.35, side: THREE.DoubleSide }));
  m.rotation.y = Math.PI / 4;
  addPiece(m, 0, 0.12, 0, 4);
}

// order 5: top bun, order 6: sesame seeds
const TOP_Y = 0.2;
const TOP_R = R * 1.02;
const TOP_SQ = 0.9;
{
  const g = new THREE.SphereGeometry(TOP_R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, TOP_SQ, 1);
  colorBun(g, '#dc9a40', '#9a4d14', TOP_R * TOP_SQ, true);
  const body = new THREE.Mesh(
    g,
    new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 })
  );
  const capG = new THREE.CircleGeometry(TOP_R, 56);
  capG.rotateX(Math.PI / 2);
  const cap = new THREE.Mesh(capG, new THREE.MeshStandardMaterial({ color: '#f0c987', roughness: 0.8 }));
  const bun = new THREE.Group();
  bun.add(body, cap);
  addPiece(bun, 0, TOP_Y, 0, 5);

  const seedMat = new THREE.MeshStandardMaterial({ color: '#efdcb0', roughness: 0.6 });
  const seedGeo = new THREE.SphereGeometry(1, 10, 8);
  const N = 22;
  const up = new THREE.Vector3(0, 1, 0);
  const maxPhi = 1.12;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    const phi = Math.acos(1 - u * (1 - Math.cos(maxPhi)));
    const th = i * 2.39996;
    const sx = TOP_R * Math.sin(phi) * Math.cos(th);
    const sy = TOP_R * TOP_SQ * Math.cos(phi);
    const sz = TOP_R * Math.sin(phi) * Math.sin(th);
    const nrm = new THREE.Vector3(sx / (TOP_R * TOP_R), sy / (TOP_R * TOP_SQ * TOP_R * TOP_SQ), sz / (TOP_R * TOP_R)).normalize();
    const s = new THREE.Mesh(seedGeo, seedMat);
    s.scale.set(0.15, 0.07, 0.075);
    s.quaternion.setFromUnitVectors(up, nrm);
    s.rotateY(Math.random() * Math.PI * 2);
    addPiece(s, sx + nrm.x * 0.02, TOP_Y + sy + nrm.y * 0.02, sz + nrm.z * 0.02, 6 + i * 0.01);
  }
}

/* ---------- sizing ---------- */
let S = 1; // scale factor for scatter speeds
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dH = 3.9 / 0.6 / 2 / tan; // burger fills ~60% of height
  const dW = 5.2 / 0.82 / 2 / (tan * camera.aspect); // and ~82% of width
  const d = Math.max(dH, dW);
  camera.position.set(0, 0.35, d);
  camera.lookAt(0, -0.05, 0);
  camera.updateProjectionMatrix();
  S = (d * tan) / 3;
}
window.addEventListener('resize', resize);
resize();

/* ---------- pointer ---------- */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function hitTest(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1));
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(stack.children, true).length > 0;
}
let hovering = false;
window.addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  if (e.pointerType === 'mouse' && state === 'idle') {
    hovering = hitTest(e.clientX, e.clientY);
    canvas.style.cursor = hovering ? 'pointer' : 'default';
  }
});
document.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; });

/* ---------- sound (made with the Web Audio API, no files) ---------- */
let ac, master, noise;
function audio() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
    master = ac.createGain();
    master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp).connect(ac.destination);
    const len = Math.floor(ac.sampleRate * 0.7);
    noise = ac.createBuffer(1, len, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function burst(t, type, freq, q, dur, vol) {
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.playbackRate.value = 0.85 + Math.random() * 0.4;
  const f = ac.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.3);
  s.stop(t + dur + 0.05);
}
function tone(t, f0, f1, dur, vol) {
  const o = ac.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function eatSounds() {
  if (!audio()) return;
  const t0 = ac.currentTime + 0.02;
  [0, 0.34, 0.68, 1.02, 1.42].forEach((dt) => {
    const t = t0 + dt;
    burst(t, 'bandpass', 2200 + Math.random() * 1500, 0.9, 0.07, 0.55);
    burst(t + 0.03, 'bandpass', 3600, 1.6, 0.05, 0.35);
    burst(t + 0.06, 'highpass', 5200, 0.7, 0.04, 0.2);
    burst(t + 0.05, 'lowpass', 700, 0.8, 0.24, 0.3);
    tone(t, 150, 60, 0.09, 0.35);
  });
  const g = t0 + 1.9;
  tone(g, 260, 110, 0.24, 0.32);
  burst(g, 'lowpass', 500, 0.8, 0.2, 0.15);
  try { navigator.vibrate && navigator.vibrate([25, 70, 25, 70, 25, 70, 25]); } catch (e) { /* ignore */ }
}

/* ---------- state machine ---------- */
let state = 'intro';
let t0 = performance.now() / 1000;
let launchT = 0;
let rafId = 0;
let lastT = t0;
let spread = 0;
const Y = new THREE.Vector3(0, 1, 0);
const tmpQ = new THREE.Quaternion();
const tmpV = new THREE.Vector3();
const INTRO_STAGGER = 0.1;
const INTRO_DUR = 0.75;
const easeOutBack = (p) => {
  const c1 = 1.5, c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};

function resetBurger() {
  pieces.forEach((p) => {
    p.launched = false;
    p.obj.visible = true;
    p.obj.position.copy(p.home);
    p.obj.quaternion.copy(p.homeQ);
  });
  burger.rotation.set(0, 0, 0);
  state = 'intro';
  t0 = performance.now() / 1000;
  hintEl.classList.remove('gone');
}

function startEating() {
  if (state !== 'idle') return;
  state = 'exploding';
  canvas.style.cursor = 'default';
  hintEl.classList.add('gone');
  eatSounds();
  launchT = performance.now() / 1000;
  pieces.forEach((p) => {
    p.delay = Math.random() * 0.5;
    const dx = p.home.x * 0.7 + (Math.random() - 0.5) * 3;
    const dy = p.home.y * 0.5 + (Math.random() - 0.3) * 2.4;
    const dir = new THREE.Vector3(dx, dy, 0);
    if (dir.length() < 0.5) dir.set(Math.random() - 0.5, Math.random() - 0.3, 0);
    dir.normalize();
    const speed = (5 + Math.random() * 5) * S;
    p.vel.set(dir.x * speed * Math.max(1, camera.aspect * 0.7), dir.y * speed, (Math.random() - 0.5) * 1.2);
    p.spin.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    p.out = dir.clone();
  });
}

function offscreen(p) {
  p.obj.getWorldPosition(tmpV);
  tmpV.project(camera);
  return Math.abs(tmpV.x) > 1.45 || Math.abs(tmpV.y) > 1.45 || tmpV.z > 1;
}

function showMenu() {
  state = 'menu';
  menuEl.classList.add('show');
  menuEl.setAttribute('aria-hidden', 'false');
  menuEl.scrollTop = 0;
  document.body.classList.add('menu-open');
}

againBtn.addEventListener('click', () => {
  menuEl.classList.remove('show');
  menuEl.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('menu-open');
  resetBurger();
  lastT = performance.now() / 1000;
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
});

canvas.addEventListener('click', (e) => {
  if (state === 'idle' && hitTest(e.clientX, e.clientY)) startEating();
});

function loop() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, now - lastT);
  lastT = now;
  const t = now;

  // smooth cursor follow
  const k = 1 - Math.pow(0.0015, dt);
  mouse.x += (mouse.tx - mouse.x) * k;
  mouse.y += (mouse.ty - mouse.y) * k;

  if (state === 'intro' || state === 'idle') {
    const sway = Math.sin(t * 0.6) * 0.1;
    burger.rotation.y += (mouse.x * 0.65 + sway - burger.rotation.y) * k;
    burger.rotation.x += (0.28 - mouse.y * 0.35 - burger.rotation.x) * k;
    burger.position.y = Math.sin(t * 1.4) * 0.07;

    spread += ((hovering && state === 'idle' ? 1 : 0) - spread) * (1 - Math.pow(0.002, dt));

    let done = true;
    pieces.forEach((p) => {
      const local = (t - t0 - p.order * INTRO_STAGGER) / INTRO_DUR;
      const pr = Math.min(1, Math.max(0, local));
      if (pr < 1) done = false;
      const e = easeOutBack(pr);
      const drop = (1 - e) * 10 * S;
      const par = (p.order - 3) * mouse.x * 0.05;
      p.obj.position.set(p.home.x + par, p.home.y + (p.home.y - 0.2) * 0.1 * spread + drop, p.home.z);
      tmpQ.setFromAxisAngle(Y, (1 - e) * p.introSpin);
      p.obj.quaternion.copy(p.homeQ).premultiply(tmpQ);
      p.obj.visible = pr > 0;
    });
    if (state === 'intro' && done) state = 'idle';
  } else if (state === 'exploding') {
    let allGone = true;
    const el = t - launchT;
    pieces.forEach((p) => {
      if (!p.obj.visible) return;
      const ft = el - p.delay;
      if (ft < 0) { allGone = false; return; }
      p.launched = true;
      if (ft < 0.9) {
        p.vel.multiplyScalar(Math.pow(0.15, dt));
      } else {
        p.vel.x += p.out.x * 22 * S * dt;
        p.vel.y += p.out.y * 22 * S * dt - 6 * S * dt;
      }
      p.obj.position.addScaledVector(p.vel, dt);
      if (p.obj.position.z > 1.2) p.obj.position.z = 1.2;
      tmpV.copy(p.spin).multiplyScalar(dt);
      const ang = tmpV.length();
      if (ang > 0) {
        tmpQ.setFromAxisAngle(tmpV.normalize(), ang);
        p.obj.quaternion.premultiply(tmpQ);
      }
      if (ft > 1.0 && offscreen(p)) p.obj.visible = false;
      else allGone = false;
    });
    // burger keeps following the cursor a little while it flies apart
    burger.rotation.y += (mouse.x * 0.3 - burger.rotation.y) * k;
    burger.rotation.x += (0.28 - mouse.y * 0.2 - burger.rotation.x) * k;
    if (allGone || el > 6) {
      pieces.forEach((p) => { p.obj.visible = false; });
      renderer.render(scene, camera);
      showMenu();
      return; // stop drawing to save battery
    }
  }

  renderer.render(scene, camera);
  rafId = requestAnimationFrame(loop);
}
rafId = requestAnimationFrame(loop);
