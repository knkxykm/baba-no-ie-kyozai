// ばぁば（こけし）と、毛玉。どちらも、球と円柱だけで作る。
import * as T from 'three';
import { pushOut, floorAt } from './room.js';

const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const put = (g, geo, m, x, y, z, s = [1, 1, 1]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(...s); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function makeBaba(scene) {
  const g = new T.Group(), skin = mat(0xffe6cf), hair = mat(0xdcdce4), kimono = mat(0x5d5a86), apron = mat(0xfaf6ec), ink = mat(0x3a2a24);
  put(g, new T.LatheGeometry([[0, 0], [0.27, 0], [0.25, 0.3], [0.2, 0.62], [0.17, 0.86], [0.09, 0.98], [0, 1.0]].map((p) => new T.Vector2(...p)), 40), kimono, 0, 0, 0);
  put(g, new T.LatheGeometry([[0.275, 0.12], [0.256, 0.32], [0.208, 0.63], [0.178, 0.84]].map((p) => new T.Vector2(...p)), 40, -1.05, 2.1), new T.MeshStandardMaterial({ color: 0xfaf6ec, roughness: 0.9, side: T.DoubleSide }), 0, 0, 0);
  put(g, new T.SphereGeometry(0.2, 32, 24), skin, 0, 1.12, 0); put(g, new T.SphereGeometry(0.212, 32, 24, 0, Math.PI * 2, 0, 1.45), hair, 0, 1.135, -0.02).rotation.x = -0.45; put(g, new T.SphereGeometry(0.09, 20, 16), hair, 0, 1.36, -0.09);
  for (const s of [-1, 1]) { put(g, new T.TorusGeometry(0.03, 0.006, 8, 16, Math.PI), ink, s * 0.075, 1.12, 0.187).rotation.y = s * 0.36; put(g, new T.SphereGeometry(0.026, 12, 10), mat(0xffb3a0), s * 0.115, 1.065, 0.165, [1, 0.6, 0.4]); put(g, new T.CapsuleGeometry(0.055, 0.24, 6, 12), kimono, s * 0.2, 0.72, 0.09).rotation.set(-0.9, 0, s * 0.25); put(g, new T.SphereGeometry(0.045, 14, 12), skin, s * 0.17, 0.62, 0.22); }
  put(g, new T.TorusGeometry(0.03, 0.005, 8, 16, Math.PI), ink, 0, 1.055, 0.187).rotation.z = Math.PI; put(g, new T.TorusGeometry(0.19, 0.012, 8, 32), apron, 0, 0.8, 0).rotation.x = Math.PI / 2;
  g.visible = false; scene.add(g);
  const b = { g, state: 'away', yaw: 0, t: 0, seen: 0 };
  // state: away（いない）→ chase（さがす・追う）→ hug（だっこ）→ leave（帰る）
  b.come = () => { if (b.state === 'chase' || b.state === 'hug') return; b.state = 'chase'; b.seen = 0; if (!g.visible) g.position.set(2.2, 0, 1.9); g.visible = true; };
  b.update = (dt, hero, S, onCatch, onHigh) => {
    b.t += dt; if (b.state === 'away') return; const p = g.position, home = b.state === 'leave', tx = home ? 2.2 : hero.x, tz = home ? 1.95 : hero.z, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1;
    const speed = home ? 0.9 : S.inKotatsu ? 0.25 : 0.75 + S.stars * 0.12, stop = home ? 0.1 : 0.42;
    if (d > stop && b.state !== 'hug') { p.x += dx / d * speed * dt; p.z += dz / d * speed * dt; b.yaw = turn(b.yaw, Math.atan2(dx, dz), Math.min(1, 8 * dt)); }
    pushOut(p, 0.24, 0); // 家具をよける計算は、主人公と同じ物を使う
    g.rotation.set(0, b.yaw, Math.sin(b.t * 9) * 0.035 * (d > stop ? 1 : 0)); p.y = b.state === 'hug' ? 0 : Math.abs(Math.sin(b.t * 9)) * 0.012;
    if (home) { if (d < 0.35 || p.x > 2.0 && p.z > 1.7) { b.state = 'away'; g.visible = false; } return; }
    if (b.state !== 'chase') return;
    if (S.inKotatsu) { b.seen += dt; if (b.seen > 7) { S.stars = 0; b.state = 'leave'; } } // かくれていると、あきらめる
    else if (d < 0.55 && hero.y > 0.7) { b.high = (b.high || 0) - dt; if (b.high <= 0) { b.high = 6; onHigh(); } }
    else if (d < 0.5 && hero.y < 0.5) { b.state = 'hug'; onCatch(); }
  };
  b.leave = () => { if (b.state !== 'away') b.state = 'leave'; };
  b.reset = () => { Object.assign(b, { state: 'away', yaw: 0, seen: 0, high: 0 }); g.visible = false; };
  return b;
}

export function makeKedama(scene) { // 毛玉：ときどき跳ねて動く
  const g = new T.Group(), fur = mat(0xfffaf2, { roughness: 1 }), dark = mat(0x2a201c);
  put(g, new T.SphereGeometry(0.13, 32, 24), fur, 0, 0.12, 0, [1, 0.9, 1]); for (const s of [-1, 1]) { put(g, new T.ConeGeometry(0.045, 0.1, 16), fur, s * 0.065, 0.245, -0.01).rotation.z = -s * 0.25; put(g, new T.SphereGeometry(0.013, 10, 8), dark, s * 0.045, 0.14, 0.118); } put(g, new T.SphereGeometry(0.01, 10, 8), mat(0xe58f86), 0, 0.115, 0.13); put(g, new T.SphereGeometry(0.06, 16, 12), fur, 0, 0.13, -0.15);
  scene.add(g); const k = { g, to: new T.Vector3(), t: 0, wait: 2, happy: 0 };
  k.reset = () => { g.position.set(-1.1, 0, 1.2); k.to.copy(g.position); k.wait = 2; k.happy = 0; }; k.reset();
  k.update = (dt, still) => {
    k.t += dt; k.happy = Math.max(0, k.happy - dt); const p = g.position, dx = k.to.x - p.x, dz = k.to.z - p.z, d = Math.hypot(dx, dz);
    if (still || d < 0.05) { p.y = floorAt(p.x, p.z, 0) + (k.happy > 0 ? Math.abs(Math.sin(k.t * 12)) * 0.05 : 0); if (!still && (k.wait -= dt) < 0) { k.wait = 1.5 + Math.random() * 3; k.to.set((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 3.2); } }
    else { p.x += dx / d * 0.7 * dt; p.z += dz / d * 0.7 * dt; p.y = Math.abs(Math.sin(k.t * 9)) * 0.09; g.rotation.y = turn(g.rotation.y, Math.atan2(dx, dz), Math.min(1, 8 * dt)); const bx = p.x, bz = p.z; pushOut(p, 0.14, 0); if (Math.hypot(p.x - bx, p.z - bz) > 0.002) k.to.set(p.x, 0, p.z); }
    g.scale.y = 1 + Math.sin(k.t * 3) * 0.02;
  };
  return k;
}
