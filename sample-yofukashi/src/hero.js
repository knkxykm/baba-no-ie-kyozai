// 主人公。VRMを読みこみ、骨を動かして歩かせる。
// 動きのファイルは使わず、骨の角度をコードで決める。だから、どのVRMでも同じ動きになる。
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

// 姿勢：骨の名前と、X・Y・Zの角度（ラジアン）。腕は T の形から下ろす
const ARMS = { leftUpperArm: [0, 0, -1.25], rightUpperArm: [0, 0, 1.25], leftLowerArm: [0, -0.2, 0], rightLowerArm: [0, 0.2, 0] };
const POSES = {
  stand: { ...ARMS },
  air: { ...ARMS, leftUpperArm: [0, 0, -0.5], rightUpperArm: [0, 0, 0.5], leftUpperLeg: [-0.8, 0, 0], leftLowerLeg: [1.0, 0, 0], rightUpperLeg: [-0.2, 0, 0], rightLowerLeg: [0.7, 0, 0] },
  sit: { ...ARMS, drop: 0.9, spine: [0.08, 0, 0], leftUpperLeg: [-1.45, 0.12, 0], rightUpperLeg: [-1.45, -0.12, 0], leftUpperArm: [-0.9, 0, -1.0], rightUpperArm: [-0.9, 0, 1.0], leftLowerArm: [0, -0.7, 0], rightLowerArm: [0, 0.7, 0] },
  crouch: { ...ARMS, drop: 0.52, spine: [0.35, 0, 0], leftUpperLeg: [-1.7, 0.1, 0], rightUpperLeg: [-1.7, -0.1, 0], leftLowerLeg: [2.1, 0, 0], rightLowerLeg: [2.1, 0, 0], leftFoot: [-0.4, 0, 0], rightFoot: [-0.4, 0, 0], rightUpperArm: [-1.1, 0, 0.9], rightLowerArm: [0, 0.4, 0] },
  reach: { ...ARMS, rightUpperArm: [-1.2, 0, 0.7], rightLowerArm: [0, 0.6, 0], spine: [0.12, 0, 0] },
};
const BONES = ['spine', 'head', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg', 'leftFoot', 'rightFoot'];

export async function loadHero(url, height) {
  const root = new T.Group(); let vrm = null;
  try {
    const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p));
    const gltf = await loader.loadAsync(url); vrm = gltf.userData.vrm; if (!vrm) throw new Error('VRMではないファイルです');
    VRMUtils.rotateVRM0(vrm); // 古い形式（VRM0）は後ろ向きなので、前へ向ける
    VRMUtils.removeUnnecessaryVertices(gltf.scene); VRMUtils.combineSkeletons(gltf.scene); // 軽くする
    root.add(vrm.scene);
  } catch (e) { console.warn('VRMを読めなかったので、仮の形で始めます:', e.message); root.add(standIn()); }
  // 背の高さをそろえる
  root.updateMatrixWorld(true); const size = new T.Box3().setFromObject(root).getSize(new T.Vector3()); const body = root.children[0]; body.scale.multiplyScalar(height / size.y);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });

  const bone = (n) => vrm?.humanoid.getNormalizedBoneNode(n) ?? null;
  const hips = bone('hips'), rest = hips ? hips.position.y : 0, leg = hips ? rest * body.scale.y : height * 0.4;
  const old = vrm?.meta?.metaVersion === '0' ? -1 : 1; // 古い形式（VRM0）は前後が逆なので、XとZの回し方も逆にする
  const now = Object.fromEntries(BONES.map((n) => [n, new T.Euler()])); let drop = 0, phase = 0, blink = 2;

  return {
    root, isVRM: !!vrm, height,
    // pose = 姿勢の名前 / speed = 歩く速さ（メートル毎秒）
    update(dt, pose, speed, onStep) {
      const P = POSES[pose] || POSES.stand, k = 1 - Math.exp(-12 * dt), walk = pose === 'stand' ? Math.min(1, speed / 0.8) : 0;
      // 足ぶみの速さは「進んだ長さ」で決める。時間で決めると、足がすべって見える
      const stride = leg * 1.5, was = Math.floor(phase / Math.PI); phase += speed * dt / stride * Math.PI; if (walk > 0.3 && Math.floor(phase / Math.PI) !== was) onStep?.();
      const s = Math.sin(phase) * 0.55 * walk, c = Math.cos(phase);
      const add = { leftUpperLeg: -s, rightUpperLeg: s, leftLowerLeg: Math.max(0, c) * 0.7 * walk, rightLowerLeg: Math.max(0, -c) * 0.7 * walk, leftUpperArm: s * 0.6, rightUpperArm: -s * 0.6 };
      for (const n of BONES) {
        const to = P[n] || [0, 0, 0], e = now[n];
        e.x += (to[0] - e.x) * k; e.y += (to[1] - e.y) * k; e.z += (to[2] - e.z) * k; // 姿勢はゆっくり切りかえる
        const b = bone(n); if (b) b.rotation.set((e.x + (add[n] || 0)) * old, e.y, e.z * old);
      }
      drop += ((P.drop || 0) - drop) * k; if (hips) hips.position.y = rest * (1 - drop); else body.position.y = -leg * drop;
      blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3; vrm?.expressionManager?.setValue('blink', blink < 0.12 ? 1 : 0);
      vrm?.update(dt); // 骨・表情・揺れものを、まとめて反映する
    },
  };
}

function standIn() { // VRMが無い時の、仮の形
  const g = new T.Group(), body = new T.Mesh(new T.CapsuleGeometry(0.16, 0.35, 6, 16), new T.MeshStandardMaterial({ color: 0xc33b32 })), head = new T.Mesh(new T.SphereGeometry(0.19, 24, 18), new T.MeshStandardMaterial({ color: 0xffe3cc }));
  body.position.y = 0.34; head.position.y = 0.76; g.add(body, head); return g;
}
