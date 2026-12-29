// 後ろから追いかけるカメラ。家具や壁の中に入らないように、近づいたり上がったりする。
import * as T from 'three';
import { solids, ROOM } from './room.js';

const inside = (x, y, z, m = 0.12) => solids.some((s) => y < Math.min(s.top, 1.2) + m && Math.abs(x - s.x) < s.w / 2 + m && Math.abs(z - s.z) < s.d / 2 + m);

export function makeCamera(camera) {
  const c = { yaw: 0, pitch: 0.42, dist: 1.9, pos: new T.Vector3(0, 1, 3), look: new T.Vector3(), fresh: true };
  const want = new T.Vector3(), aim = new T.Vector3();
  c.update = (dt, p, headY) => {
    aim.set(p.x, p.y + headY, p.z);
    // 理想の場所から、主人公のほうへ少しずつ近づけて、ふさがっていない所を探す
    let d = c.dist; const at = (r) => want.set(aim.x + Math.sin(c.yaw) * Math.cos(c.pitch) * r, aim.y + Math.sin(c.pitch) * r, aim.z + Math.cos(c.yaw) * Math.cos(c.pitch) * r);
    for (at(d); d > 0.7 && (inside(want.x, want.y, want.z) || Math.abs(want.x) > ROOM.x - 0.1 || want.z < -ROOM.z + 0.1 || want.z > ROOM.z + 1.4); d -= 0.05) at(d - 0.05);
    want.y += (c.dist - d) * 0.35; // 近づいたぶんだけ上がる。頭の中に入らない
    want.x = Math.min(ROOM.x - 0.1, Math.max(-ROOM.x + 0.1, want.x)); want.y = Math.min(ROOM.h - 0.1, Math.max(0.2, want.y));
    const k = c.fresh ? 1 : 1 - Math.exp(-7 * dt); c.fresh = false; c.pos.lerp(want, k); c.look.lerp(aim, c.fresh ? 1 : 1 - Math.exp(-10 * dt));
    camera.position.copy(c.pos); camera.lookAt(c.look);
  };
  return c;
}
