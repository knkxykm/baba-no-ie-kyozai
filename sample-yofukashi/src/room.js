// 部屋と家具。箱・円柱・球だけで作る。
// solids は「当たりの箱」。見た目と別に持つので、見た目を替えても遊びはこわれない。
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ROOM = { x: 2.6, z: 2.2, h: 2.4 }; // 部屋の半分の幅・半分の奥行き・高さ
export const KOTATSU = { x: 0, z: 0.1, half: 0.5, top: 0.4 };
export const SNACK = { x: 2.02, z: -1.85, y: 1.2 }; // 箪笥のてっぺんの重箱

export const solids = [
  // x,z = まん中 / w,d = 幅と奥行き / top = 上の面の高さ / stand = 上に乗れるか
  { name: 'kotatsu', x: KOTATSU.x, z: KOTATSU.z, w: 1.0, d: 1.0, top: 0.42, stand: true },
  { name: 'dan1', x: 0.98, z: -1.85, w: 0.52, d: 0.6, top: 0.4, stand: true },
  { name: 'dan2', x: 1.5, z: -1.85, w: 0.52, d: 0.6, top: 0.8, stand: true },
  { name: 'dan3', x: 2.12, z: -1.85, w: 0.72, d: 0.6, top: 1.2, stand: true },
  // ストーブ：上に乗れない物は stand:false。高さも大きくして、上からも通さない
  { name: 'stove', x: -2.1, z: -1.7, w: 0.55, d: 0.5, top: 9, stand: false },
];

const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.85, ...o });

function box(g, w, h, d, x, y, z, m, r = 0.02) {
  const o = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}

export function buildRoom(scene) {
  const g = new T.Group(); scene.add(g);
  const wood = mat(0x8a5a36), dark = mat(0x5b3823), wall = mat(0xd9c7a4), paper = mat(0xfff3dc, { emissive: 0xffe2b0, emissiveIntensity: 0.12 });

  // 畳：6枚。1枚ずつ色を少し変える
  for (let i = 0; i < 6; i++) {
    const w = ROOM.x * 2 / 3, d = ROOM.z, x = -ROOM.x + w * (i % 3 + 0.5), z = i < 3 ? -d / 2 : d / 2;
    box(g, w - 0.02, 0.06, d - 0.02, x, -0.03, z, mat([0xa9a86a, 0xb0ae70, 0xa3a266][i % 3]), 0.005);
    box(g, 0.05, 0.062, d - 0.02, x - w / 2 + 0.035, -0.029, z, mat(0x2f4a3a), 0.004);
  }
  // 手前の壁と天井は、内側からだけ見える板。カメラが外へ出ても、じゃまにならない
  const front = new T.Mesh(new T.PlaneGeometry(ROOM.x * 2, ROOM.h), wall); front.position.set(0, ROOM.h / 2, ROOM.z); front.rotation.y = Math.PI; front.receiveShadow = true;
  const ceiling = new T.Mesh(new T.PlaneGeometry(ROOM.x * 2, ROOM.z * 2), wood); ceiling.position.y = ROOM.h; ceiling.rotation.x = Math.PI / 2; g.add(front, ceiling);
  box(g, ROOM.x * 2, ROOM.h, 0.1, 0, ROOM.h / 2, -ROOM.z - 0.05, wall);
  box(g, 0.1, ROOM.h, ROOM.z * 2, ROOM.x + 0.05, ROOM.h / 2, 0, wall);
  for (const x of [-1.7, 0, 1.7]) box(g, 0.09, ROOM.h, 0.06, x, ROOM.h / 2, -ROOM.z + 0.02, dark);

  // 左は大きな窓。外は雪
  const sky = new T.Mesh(new T.PlaneGeometry(9, 5), new T.MeshBasicMaterial({ color: 0x0b1530 }));
  sky.position.set(-ROOM.x - 1.6, 1.4, 0); sky.rotation.y = Math.PI / 2; g.add(sky);
  box(g, 0.08, 0.4, ROOM.z * 2, -ROOM.x - 0.04, 0.2, 0, wood); box(g, 0.08, 0.35, ROOM.z * 2, -ROOM.x - 0.04, ROOM.h - 0.175, 0, wood);
  for (let i = 0; i <= 4; i++) box(g, 0.06, ROOM.h, 0.06, -ROOM.x - 0.03, ROOM.h / 2, -ROOM.z + i * ROOM.z / 2, dark);
  const snowPos = new Float32Array(240 * 3).map((_, i) => [-ROOM.x - 0.3 - Math.random(), Math.random() * 3, (Math.random() - 0.5) * 6][i % 3]);
  const snow = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(snowPos, 3)), new T.PointsMaterial({ color: 0xffffff, size: 0.03 }));
  g.add(snow);
  // 右の壁の障子
  for (let i = 0; i < 2; i++) { box(g, 0.03, 1.6, 0.9, ROOM.x - 0.02, 0.85, 0.2 + i * 0.95, paper, 0.005); for (let k = 0; k < 4; k++) box(g, 0.04, 0.02, 0.9, ROOM.x - 0.035, 0.3 + k * 0.38, 0.2 + i * 0.95, wood, 0.005); }

  // コタツ：台・布団・天板・みかん・アイス
  const quilt = new T.Mesh(quiltGeometry(), mat(0xb8322a, { side: T.DoubleSide })); quilt.position.set(KOTATSU.x, 0, KOTATSU.z);
  quilt.castShadow = quilt.receiveShadow = true; g.add(quilt);
  box(g, 1.08, 0.05, 1.08, KOTATSU.x, 0.405, KOTATSU.z, wood, 0.02);
  const mikan = mat(0xe8811a, { roughness: 0.55 });
  for (const [x, y, z] of [[0.18, 0.47, -0.1], [0.26, 0.47, -0.04], [0.18, 0.47, 0.0], [0.21, 0.525, -0.05]]) { const o = new T.Mesh(new T.SphereGeometry(0.042, 20, 14), mikan); o.scale.y = 0.82; o.position.set(KOTATSU.x + x, y, KOTATSU.z + z); o.castShadow = true; g.add(o); }
  const ice = new T.Group(); ice.add(new T.Mesh(new T.CylinderGeometry(0.055, 0.045, 0.06, 20), mat(0xf7f1e6)));
  const scoop = new T.Mesh(new T.SphereGeometry(0.05, 20, 14), mat(0xfff6df, { roughness: 0.4 })); scoop.position.y = 0.035; ice.add(scoop);
  ice.position.set(KOTATSU.x - 0.2, 0.46, KOTATSU.z + 0.1); ice.traverse((o) => { o.castShadow = true; }); g.add(ice);

  // 階段箪笥と重箱
  for (const s of solids.filter((x) => x.name.startsWith('dan'))) {
    box(g, s.w, s.top, s.d, s.x, s.top / 2, s.z, wood, 0.015);
    for (let y = 0.2; y < s.top; y += 0.4) { box(g, s.w - 0.08, 0.32, 0.02, s.x, y, s.z + s.d / 2 + 0.005, dark, 0.008); box(g, 0.09, 0.025, 0.03, s.x, y, s.z + s.d / 2 + 0.02, mat(0x241a14, { metalness: 0.5 }), 0.01); }
  }
  const lacquer = mat(0x1c1512, { roughness: 0.35 });
  box(g, 0.26, 0.09, 0.26, SNACK.x + 0.12, SNACK.y + 0.045, SNACK.z - 0.1, lacquer, 0.01);
  const kinton = new T.Mesh(new T.SphereGeometry(0.1, 20, 12), mat(0xf0b93a, { roughness: 0.5 })); kinton.scale.y = 0.45; kinton.position.set(SNACK.x + 0.12, SNACK.y + 0.09, SNACK.z - 0.1); g.add(kinton);

  // ストーブ
  box(g, 0.5, 0.55, 0.42, -2.1, 0.32, -1.7, mat(0x3b3f45, { metalness: 0.4, roughness: 0.5 }), 0.04);
  const fire = new T.Mesh(new T.PlaneGeometry(0.34, 0.26), new T.MeshBasicMaterial({ color: 0xff7a2a })); fire.position.set(-2.1, 0.32, -1.488); g.add(fire);

  // 座布団：高い所から落ちてくる場所に敷く
  for (const [x, z, c] of [[0.35, -1.3, 0x35507f], [1.75, -1.15, 0x6d7f4b]]) box(g, 0.52, 0.06, 0.52, x, 0.03, z, mat(c), 0.03);

  // 光：天井の灯り・ストーブ・朝。影を落とす灯りは2つまでにして、軽くする
  scene.add(new T.HemisphereLight(0xffe6c4, 0x4a3a30, 0.85));
  const lamp = new T.SpotLight(0xffd9a0, 20, 9, 1.4, 0.8, 1.5); lamp.position.set(0, 2.3, 0.2); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02; scene.add(lamp, lamp.target);
  const glow = new T.PointLight(0xff8a3c, 2.2, 3.2, 1.8); glow.position.set(-2.0, 0.5, -1.2); scene.add(glow);
  const sun = new T.DirectionalLight(0xffd7a0, 0); sun.position.set(-5, 2.2, 0.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -1 }); sun.shadow.normalBias = 0.02; scene.add(sun);

  const night = new T.Color(0x0b1530), dawn = new T.Color(0xffd9a6);
  return {
    ice,
    update(time, dawnA) {
      sky.material.color.copy(night).lerp(dawn, dawnA); sun.intensity = dawnA * 2.4; lamp.intensity = 20 * (1 - dawnA * 0.45);
      glow.intensity = 2.2 + Math.sin(time * 9) * 0.15 + Math.sin(time * 23) * 0.1; fire.material.color.setHSL(0.06, 1, 0.55 + Math.sin(time * 11) * 0.03);
      const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 0.006; if (y < 0) y = 3; p.setY(i, y); } p.needsUpdate = true;
    },
  };
}

// コタツ布団：天板のふちから、すそへ広がる布。すそを少し波うたせる
function quiltGeometry() {
  const N = 96, M = 10, pos = [], idx = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)), v = j / M;
    const round = 1 - 0.1 * (k - 1) * (0.4 + v), wave = Math.sin(a * 14) * 0.018 * v * v;
    const r = (0.5 + 0.34 * Math.pow(v, 1.5) + wave) * k * round, y = 0.39 * (1 - Math.pow(v, 1.15)) + 0.02;
    pos.push(c * r, y, s * r);
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i; idx.push(p, p + 1, p + N + 1, p + 1, p + N + 2, p + N + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// 当たり：横へ押し出す。上に乗れる高さなら、押し出さない
export function pushOut(p, radius, y = p.y) {
  for (const s of solids) {
    if (y >= s.top - 0.03) continue;
    const dx = p.x - s.x, dz = p.z - s.z, ox = s.w / 2 + radius - Math.abs(dx), oz = s.d / 2 + radius - Math.abs(dz);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += (dx < 0 ? -1 : 1) * ox; else p.z += (dz < 0 ? -1 : 1) * oz;
  }
  p.x = Math.min(ROOM.x - radius, Math.max(-ROOM.x + radius, p.x));
  p.z = Math.min(ROOM.z - radius, Math.max(-ROOM.z + radius, p.z));
}

// 足もとの高さ：その場所で乗れる、いちばん高い面
export function floorAt(x, z, y) {
  let f = 0;
  for (const s of solids) if (s.stand && Math.abs(x - s.x) < s.w / 2 + 0.05 && Math.abs(z - s.z) < s.d / 2 + 0.05 && y >= s.top - 0.03) f = Math.max(f, s.top);
  return f;
}
