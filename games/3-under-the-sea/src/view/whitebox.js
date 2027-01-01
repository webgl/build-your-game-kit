import * as THREE from 'three';
import { BEACON, ISLANDS, LAMPS, PROPS, TREES, edgeRadius, topHeight, TRAIL } from '../mechanics/layout.js';
export function createWhitebox(scene, game) {
  const m = (c) => new THREE.MeshLambertMaterial({ color: c });
  scene.background = new THREE.Color('#5a5670'); scene.add(new THREE.HemisphereLight(0xffffff, 0x554466, 2.4));
  const add = (g, c, x, y, z) => { const o = new THREE.Mesh(g, m(c)); o.position.set(x, y, z); scene.add(o); return o; };
  for (const i of ISLANDS) add(new THREE.CylinderGeometry(i.r, i.r * 0.4, 6, 32), '#7d9a78', i.x, i.y - 3, i.z);
  for (const l of LAMPS) l.mesh = add(new THREE.CylinderGeometry(0.15, 0.2, 4), '#ffcc55', l.x, l.y + 2, l.z);
  for (const p of PROPS) add(new THREE.CylinderGeometry(p.r, p.r, 2.5), '#a88', p.x, topHeight(ISLANDS.find((i) => i.id === p.isle), p.x, p.z) + 1.2, p.z);
  for (const t of TREES) add(new THREE.ConeGeometry(1.4, 3.5, 6), '#476', t.x, topHeight(ISLANDS.find((i) => i.id === t.isle), t.x, t.z) + 1.7, t.z);
  add(new THREE.CylinderGeometry(2, 3, 17), '#eee', BEACON.x, BEACON.y + 8.5, BEACON.z);
  const man = add(new THREE.CapsuleGeometry(0.35, 0.9), '#f55', 0, 0, 0), sh = game.shadows.map(() => add(new THREE.IcosahedronGeometry(0.9, 1), '#221133', 0, 0, 0));
  return { update(dt, pos) { man.position.copy(pos); man.position.y += 0.8; game.shadows.forEach((s, i) => { sh[i].position.set(s.px, s.py + 0.8, s.pz); sh[i].visible = s.alive; }); } };
}
