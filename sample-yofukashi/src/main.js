// まとめ役。読みこむ → 毎コマ動かす → 決まり（rules.js）に聞いて、画面に出す。
import * as T from 'three';
import { ASSETS } from './assets.js';
import { WORDS } from './words.js';
import { newState, tick, mischief, hugged, clockText, dawnAmount } from './rules.js';
import { buildRoom, floorAt, pushOut, KOTATSU, SNACK } from './room.js';
import { loadHero } from './hero.js';
import { makeBaba, makeKedama } from './folk.js';
import { makeCamera } from './camera.js';
import { startSound, toggleMute, sound } from './sound.js';

const $ = (q) => document.querySelector(q), any = (a) => a[Math.random() * a.length | 0];
const dev = import.meta.env.DEV; // npm start の時だけ true。書き出した物では false になり、検査用の入口ごと消える
const manual = dev && new URLSearchParams(location.search).has('manual'); // ?manual を付けると、検査のために手動で時間を進められる

// ---- 画面を用意する
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); // 細かすぎる画面では、ここを下げると軽くなる
$('#app').append(renderer.domElement);
const scene = new T.Scene(); scene.background = new T.Color(0x120d0a); const eye = new T.PerspectiveCamera(50, 1, 0.05, 40);
const resize = () => { renderer.setSize(innerWidth, innerHeight); eye.aspect = innerWidth / innerHeight; eye.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
$('#title h1').textContent = document.title = WORDS.title; $('#title .lead').textContent = WORDS.lead; for (const e of document.querySelectorAll('.how')) e.textContent = WORDS.how;

const room = buildRoom(scene), baba = makeBaba(scene), kedama = makeKedama(scene), cam = makeCamera(eye);
const hero = await loadHero(ASSETS.hero, ASSETS.heroHeight); scene.add(hero.root);

// ---- 状態。S = 遊びの状態（rules.js）、H = 主人公の体
let S = newState(); const H = {};
const RADIUS = 0.15, SIT = KOTATSU.half + 0.28;
function place() { Object.assign(H, { p: new T.Vector3(-0.6, 0, 1.5), vy: 0, yaw: Math.PI, speed: 0, ground: true, pose: 'stand', act: null, hold: 0, locked: false, holding: false }); cam.yaw = 0.25; cam.pitch = 0.42; cam.fresh = true; baba.reset(); kedama.reset(); room.ice.visible = true; } // 遊び直す時は、ここで全部を初めへ戻す
place();

// ---- キー
const keys = new Set(), hits = new Set();
addEventListener('keydown', (e) => { if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat) hits.add(e.code); keys.add(e.code); startSound(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (S.mode === 'play' && !manual) pause(true); });
$('#start').onclick = () => { startSound(); begin(); };
let drag = null; renderer.domElement.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; }; addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', (e) => { if (!drag) return; cam.yaw -= (e.clientX - drag[0]) * 0.006; cam.pitch = Math.min(1.1, Math.max(0.05, cam.pitch + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; });

// ---- 時間で動く予約（ゲームの中の秒で数える。ひとやすみ中は止まる）
let later = []; const after = (sec, fn) => later.push({ sec, fn });
let toastN = 0; function toast(text, sec = 3) { const n = ++toastN, e = $('#toast'); e.textContent = text; e.classList.add('on'); after(sec, () => { if (n === toastN) e.classList.remove('on'); }); }

function begin() { if (S.mode !== 'title' && S.mode !== 'end') return; S = newState(); S.mode = 'play'; later = []; place(); $('#title').hidden = $('#end').hidden = true; $('#hud').hidden = false; $('#fade').style.opacity = 0; hud(); toast(WORDS.start); }
function pause(on) { if (on && S.mode === 'play') { S.mode = 'pause'; $('#pause').hidden = false; } else if (!on && S.mode === 'pause') { S.mode = 'play'; $('#pause').hidden = true; } }
function hud() { $('#clock').textContent = clockText(S); $('#sleep i').style.width = `${S.sleep * 100}%`; [...$('#stars').children].forEach((e, i) => e.classList.toggle('on', i < S.stars)); const h = Object.entries(WORDS.list).map(([k, v]) => `<li class="${S.n[k] ? 'on' : ''}">${S.n[k] ? '◆' : '◇'} ${v}</li>`).join(''); if ($('#list').innerHTML !== h) $('#list').innerHTML = h; }

// ---- できること。near = 今できるか / sec = 長押しの秒 / run = 起きること
const flat = (x, z) => Math.hypot(H.p.x - x, H.p.z - z);
const ACTS = [
  { id: 'ice', sec: 1.2, near: () => S.inKotatsu && room.ice.visible, run() { mischief(S, 'ice'); sound.eat(); room.ice.visible = false; after(14, () => { room.ice.visible = true; }); called(); } },
  { id: 'pet', sec: 1.0, near: () => !S.inKotatsu && H.p.y < 0.2 && Math.hypot(H.p.x - kedama.g.position.x, H.p.z - kedama.g.position.z) < 0.55 && kedama.happy <= 0, run() { mischief(S, 'pet'); sound.pet(); kedama.happy = 5; called(); } },
  { id: 'snack', sec: 1.4, near: () => H.p.y > 1 && flat(SNACK.x, SNACK.z) < 0.6 && S.snackRest <= 0, run() { mischief(S, 'snack'); sound.eat(); called(); } },
  { id: 'kotatsu', sec: 0.25, near: () => !S.inKotatsu && H.ground && H.p.y < 0.1 && Math.max(Math.abs(H.p.x - KOTATSU.x), Math.abs(H.p.z - KOTATSU.z)) < 1.15, run: enterKotatsu },
];
function called() { sound.star(); baba.come(); if (!S.told.star) { S.told.star = true; after(1, () => toast(WORDS.star)); } }
function enterKotatsu() { // いちばん近い辺に、まん中を向いて座る
  const dx = H.p.x - KOTATSU.x, dz = H.p.z - KOTATSU.z, side = Math.abs(dx) > Math.abs(dz), sx = Math.sign(dx) || 1, sz = Math.sign(dz) || 1;
  H.p.set(side ? KOTATSU.x + sx * SIT : KOTATSU.x + Math.max(-0.25, Math.min(0.25, dx)), 0, side ? KOTATSU.z + Math.max(-0.25, Math.min(0.25, dz)) : KOTATSU.z + sz * SIT);
  H.yaw = side ? -sx * Math.PI / 2 : sz > 0 ? Math.PI : 0; H.vy = 0; S.inKotatsu = true;
}
function leaveKotatsu() { S.inKotatsu = false; H.p.x -= Math.sin(H.yaw) * 0.12; H.p.z -= Math.cos(H.yaw) * 0.12; }

function caught() { // ばぁばの甘やかし。暗くも怖くもしない
  S.mode = 'scene'; sound.hug(); toast(any(WORDS.hug), 2.6); H.yaw = Math.atan2(baba.g.position.x - H.p.x, baba.g.position.z - H.p.z);
  after(2.6, () => { hugged(S); S.mode = 'play'; baba.leave(); });
}
function theEnd() { const [h, p] = WORDS.end[S.ending]; S.inKotatsu = false; baba.leave(); let a = 0; const step = () => { a = Math.min(1, a + 0.05); $('#fade').style.opacity = a * 0.3; if (a < 1) after(0.05, step); else { $('#end h1').textContent = h; $('#end .lead').textContent = p; $('#end').hidden = false; $('#hud').hidden = true; } }; step(); }

// ---- 主人公を動かす
function moveHero(dt) {
  const ax = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), az = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
  if (keys.has('ArrowLeft')) cam.yaw += 1.8 * dt; if (keys.has('ArrowRight')) cam.yaw -= 1.8 * dt; if (keys.has('ArrowUp')) cam.pitch = Math.max(0.05, cam.pitch - dt); if (keys.has('ArrowDown')) cam.pitch = Math.min(1.1, cam.pitch + dt);
  if (S.inKotatsu) { H.speed = 0; if (hits.has('Space') || ((ax || az) && !keys.has('KeyE'))) leaveKotatsu(); return; }
  const len = Math.hypot(ax, az), want = len && !H.holding ? (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.1 : 1.15) : 0;
  H.speed += (want - H.speed) * (1 - Math.exp(-10 * dt));
  if (len && want) { // カメラから見た向きに直して歩く
    const a = Math.atan2(ax, az) + cam.yaw, d = Math.atan2(Math.sin(a - H.yaw), Math.cos(a - H.yaw)); H.yaw += d * (1 - Math.exp(-12 * dt));
  }
  H.p.x += Math.sin(H.yaw) * H.speed * dt; H.p.z += Math.cos(H.yaw) * H.speed * dt; pushOut(H.p, RADIUS);
  if (H.ground && hits.has('Space')) { H.vy = 3.1; H.ground = false; sound.jump(); }
  const floor = floorAt(H.p.x, H.p.z, H.p.y); H.vy -= 9.8 * dt; H.p.y += H.vy * dt;
  if (H.p.y <= floor) { H.p.y = floor; H.vy = 0; H.ground = true; } else if (H.p.y > floor + 0.02) H.ground = false;
}

function acts(dt) {
  const a = S.mode === 'play' ? ACTS.find((x) => x.near()) : null, box = $('#prompt'); box.hidden = !a; H.holding = false;
  if (!a) { H.hold = 0; return; }
  if (H.act !== a.id) { H.act = a.id; H.hold = 0; H.locked = keys.has('KeyE'); box.children[1].textContent = WORDS.prompt[a.id]; } // 押しっぱなしで、次のことまで始まらないように
  if (!keys.has('KeyE')) { H.locked = false; H.hold = 0; } else if (!H.locked) { H.holding = true; H.hold += dt; if (H.hold >= a.sec) { H.hold = 0; H.locked = true; a.run(); } }
  box.children[2].style.width = `${H.hold / a.sec * 100}%`;
}

// ---- 1コマ分
let time = 0;
function frame(dt) {
  if (hits.has('KeyP')) pause(S.mode === 'play'); if (hits.has('KeyM')) toast(toggleMute() ? '音をけした' : '音をつけた', 1.2);
  if (hits.has('Enter') && ((S.mode === 'title' && ready) || (S.mode === 'end' && !$('#end').hidden))) begin();
  if (S.mode !== 'pause') {
    time += dt; for (const k of later.slice()) if ((k.sec -= dt) <= 0) { later.splice(later.indexOf(k), 1); k.fn(); }
    for (const e of tick(S, dt)) { if (e === 'midnight') { sound.bell(); toast(WORDS.midnight, 4); } if (e === 'almostDawn') toast(WORDS.dawn, 4); if (e === 'end') theEnd(); }
    if (S.mode === 'play') moveHero(dt); else H.speed = 0; acts(dt);
    baba.update(dt, H.p, S, caught, () => toast(WORDS.high)); kedama.update(dt, H.act === 'pet' && H.hold > 0);
    H.pose = S.mode === 'end' && S.ending === 'sleep' || S.inKotatsu ? 'sit' : !H.ground ? 'air' : H.hold > 0 && H.act === 'pet' ? 'crouch' : H.hold > 0 ? 'reach' : 'stand';
    if (H.hold > 0 && H.act === 'pet') H.yaw = Math.atan2(kedama.g.position.x - H.p.x, kedama.g.position.z - H.p.z);
    hero.root.position.copy(H.p); hero.root.rotation.y = H.yaw; hero.update(dt, H.pose, H.speed, () => H.ground && sound.step());
    cam.update(dt, H.p, hero.height * (H.pose === 'sit' || H.pose === 'crouch' ? 0.45 : 0.75)); room.update(time, dawnAmount(S)); if (!$('#hud').hidden) hud();
  }
  hits.clear();
}

let ready = false; $('#load').hidden = true; $('#start').hidden = false; ready = true;
const draw = () => renderer.render(scene, eye); let last = performance.now();
if (!manual) renderer.setAnimationLoop((now) => { frame(Math.min(0.05, (now - last) / 1000)); last = now; draw(); });
// 検査のための入口。__game.sim(秒) で早送りできる。書き出した物には入らない
if (dev) window.__game = { get S() { return S; }, H, hero, baba, kedama, cam, keys, hits, begin, draw, renderer, sim(sec, dt = 1 / 60) { for (let t = 0; t < sec; t += dt) frame(dt); draw(); } };
