// 見本の主人公「ゆきんこ」のVRMを、コードだけで作る。外の素材は使っていない。
//   node tools/make-box-vrm.mjs                      → public/models/hero.vrm（赤いはんてん）
//   node tools/make-box-vrm.mjs hero-ao '#2f5f9e'    → public/models/hero-ao.vrm（青いはんてん）
import * as T from 'three';
import { writeFileSync, mkdirSync } from 'node:fs';

const [, , name = 'hero', coat = '#c23a35'] = process.argv; // 1つ目＝ファイルの名前、2つ目＝はんてんの色

const json = { asset: { version: '2.0', generator: 'make-box-vrm' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [], extensionsUsed: ['VRMC_vrm'], extensions: {} };
const chunks = []; let bytes = 0;
function view(arr, target) { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; json.bufferViews.push({ buffer: 0, byteOffset: bytes, byteLength: b.length, target }); chunks.push(b, Buffer.alloc(pad)); bytes += b.length + pad; return json.bufferViews.length - 1; }
function accessor(arr, type, n, target) { const a = { bufferView: view(arr, target), componentType: arr instanceof Uint16Array ? 5123 : 5126, count: arr.length / n, type }; if (type === 'VEC3') { a.min = [0, 1, 2].map((k) => Math.min(...arr.filter((_, i) => i % 3 === k))); a.max = [0, 1, 2].map((k) => Math.max(...arr.filter((_, i) => i % 3 === k))); } json.accessors.push(a); return json.accessors.length - 1; }
const material = (label, hex, rough = 0.85) => { const c = new T.Color(hex); json.materials.push({ name: label, pbrMetallicRoughness: { baseColorFactor: [c.r, c.g, c.b, 1], metallicFactor: 0, roughnessFactor: rough }, doubleSided: true }); return json.materials.length - 1; };
const node = (label, t, parent) => { json.nodes.push({ name: label, translation: t }); const i = json.nodes.length - 1; if (parent !== undefined) (json.nodes[parent].children ??= []).push(i); return i; };
function shape(parent, geo, mat, t = [0, 0, 0], s = [1, 1, 1], rot = [0, 0, 0]) {
  const g = geo.clone().scale(...s).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...t); g.computeVertexNormals();
  json.meshes.push({ primitives: [{ attributes: { POSITION: accessor(new Float32Array(g.attributes.position.array), 'VEC3', 3, 34962), NORMAL: accessor(new Float32Array(g.attributes.normal.array), 'VEC3', 3, 34962) }, indices: accessor(new Uint16Array(g.index.array), 'SCALAR', 1, 34963), material: mat }] });
  json.nodes.push({ name: 'shape', mesh: json.meshes.length - 1 }); (json.nodes[parent].children ??= []).push(json.nodes.length - 1);
}
const skin = material('肌', '#ffe2cb'), white = material('頭巾', '#fbf8f2'), red = material('はんてん', coat), navy = material('ズボン', '#33415f'), dark = material('目', '#2b201d', 0.4), pink = material('ほほ', '#f6a99a'), gold = material('ひも', '#e7b84c');
const ball = new T.SphereGeometry(1, 28, 20), cap = (r, l) => new T.CapsuleGeometry(r, l, 6, 14), half = new T.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.75);

// 骨（Tの形、+Zが前）。VRMで必ず要る15本と、首・胸
const root = node('root', [0, 0, 0]), b = {};
b.hips = node('hips', [0, 0.36, 0], root); b.spine = node('spine', [0, 0.06, 0], b.hips); b.chest = node('chest', [0, 0.1, 0], b.spine); b.neck = node('neck', [0, 0.13, 0], b.chest); b.head = node('head', [0, 0.03, 0], b.neck);
for (const [side, s] of [['left', 1], ['right', -1]]) {
  b[side + 'UpperArm'] = node(side + 'UpperArm', [0.1 * s, 0.09, 0], b.chest); b[side + 'LowerArm'] = node(side + 'LowerArm', [0.12 * s, 0, 0], b[side + 'UpperArm']); b[side + 'Hand'] = node(side + 'Hand', [0.11 * s, 0, 0], b[side + 'LowerArm']);
  b[side + 'UpperLeg'] = node(side + 'UpperLeg', [0.06 * s, -0.02, 0], b.hips); b[side + 'LowerLeg'] = node(side + 'LowerLeg', [0, -0.155, 0], b[side + 'UpperLeg']); b[side + 'Foot'] = node(side + 'Foot', [0, -0.145, 0], b[side + 'LowerLeg']);
  shape(b[side + 'UpperArm'], cap(0.045, 0.1), red, [0.06 * s, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]); shape(b[side + 'LowerArm'], new T.CylinderGeometry(0.047, 0.062, 0.11, 18), red, [0.05 * s, 0, 0], [1, 1, 1], [0, 0, s * Math.PI / 2]); shape(b[side + 'Hand'], ball, skin, [0.015 * s, 0, 0], [0.042, 0.036, 0.04]);
  shape(b[side + 'UpperLeg'], cap(0.052, 0.1), navy, [0, -0.075, 0]); shape(b[side + 'LowerLeg'], cap(0.046, 0.09), navy, [0, -0.07, 0]); shape(b[side + 'Foot'], ball, white, [0, -0.012, 0.022], [0.046, 0.03, 0.07]);
}
shape(b.hips, ball, navy, [0, 0, 0], [0.115, 0.08, 0.095]); shape(b.spine, new T.CylinderGeometry(0.112, 0.135, 0.17, 28), red, [0, 0.05, 0], [1, 1, 0.86]); shape(b.chest, ball, red, [0, 0.055, 0], [0.122, 0.09, 0.1]); shape(b.chest, new T.TorusGeometry(0.062, 0.02, 12, 28), white, [0, 0.128, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
for (const s of [-1, 1]) shape(b.chest, ball, gold, [0.024 * s, 0.03, 0.102], [0.022, 0.012, 0.01]);
shape(b.head, ball, skin, [0, 0.15, 0], [0.155, 0.145, 0.145]); shape(b.head, half, white, [0, 0.158, -0.012], [0.175, 0.168, 0.165], [-0.62, 0, 0]); shape(b.head, ball, white, [0, 0.34, -0.06], [0.04, 0.04, 0.04]);
for (const s of [-1, 1]) { shape(b.head, ball, dark, [0.056 * s, 0.15, 0.131], [0.013, 0.02, 0.008]); shape(b.head, ball, pink, [0.092 * s, 0.112, 0.11], [0.022, 0.012, 0.01]); }
shape(b.head, new T.TorusGeometry(0.018, 0.0035, 8, 16, Math.PI), dark, [0, 0.112, 0.139], [1, 1, 1], [0, 0, Math.PI]);

json.extensions.VRMC_vrm = { specVersion: '1.0', meta: { name: 'ゆきんこ（見本）', version: '1.0', authors: ['見本の作者'], licenseUrl: 'https://vrm.dev/licenses/1.0/', avatarPermission: 'everyone', allowExcessivelyViolentUsage: false, allowExcessivelySexualUsage: false, commercialUsage: 'corporation', allowPoliticalOrReligiousUsage: false, allowAntisocialOrHateUsage: false, creditNotation: 'unnecessary', allowRedistribution: true, modification: 'allowModificationRedistribution' }, humanoid: { humanBones: Object.fromEntries(Object.entries(b).map(([k, i]) => [k, { node: i }])) } };
json.buffers = [{ byteLength: bytes }];
let head = Buffer.from(JSON.stringify(json)); head = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 0x20)]); const bin = Buffer.concat(chunks), u32 = (...n) => Buffer.from(new Uint32Array(n).buffer);
mkdirSync('public/models', { recursive: true }); writeFileSync(`public/models/${name}.vrm`, Buffer.concat([u32(0x46546c67, 2, 28 + head.length + bin.length), u32(head.length, 0x4e4f534a), head, u32(bin.length, 0x004e4942), bin])); console.log(`public/models/${name}.vrm`, ((28 + head.length + bin.length) / 1024).toFixed(0) + 'KB');
