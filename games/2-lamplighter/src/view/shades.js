// The drifting shadows: a torn cloak of dark with two pale eyes and a stain on the grass that says where they really are.
import * as THREE from 'three';
import { createContactShadow } from '../vendor/a3game/engine/visual-kit.js';
import { groundAt } from '../mechanics/layout.js';
import { NOISE, shared } from './light.js';

export function createShades(scene, game) {
  const geo = new THREE.SphereGeometry(0.8, 40, 36), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.8, low = Math.max(0, -y), a = Math.atan2(p.getZ(i), p.getX(i)), flare = 1 + low * (0.26 + 0.2 * Math.sin(a * 5)); p.setXYZ(i, p.getX(i) * flare * (y > 0 ? 1 - y * 0.14 : 1), p.getY(i) * (y < 0 ? 1.35 + 0.24 * Math.sin(a * 7 + 1) : 1.12 + 0.34 * Math.pow(Math.max(0, y), 6)), p.getZ(i) * flare * (y > 0 ? 1 - y * 0.14 : 1)); }
  geo.computeVertexNormals();
  const make = (s, i) => {
    const g = new THREE.Group(), uniforms = { uTime: shared.uTime, uGone: { value: 0 }, uSeed: { value: i * 5.3 } };
    const cloak = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms,
      vertexShader: `uniform float uTime, uSeed, uGone; varying vec3 vN, vV, vP, vV0; ${NOISE}
        void main(){ vec3 q = position; float low = smoothstep(0.5, -1.0, q.y); q.x += sin(uTime * 2.4 + q.y * 3.2 + uSeed) * 0.13 * low; q.z += cos(uTime * 2.0 + q.y * 2.8 + uSeed) * 0.13 * low; q += normal * (vnoise(q.xy * 2.4 + uTime * 0.9 + uSeed) - 0.5) * 0.2; q *= 1.0 + uGone * 0.9;
          vP = position; vec4 mv = modelViewMatrix * vec4(q, 1.0); vN = normalize(normalMatrix * normal); vV0 = mv.xyz; vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime, uGone, uSeed; varying vec3 vN, vV, vP, vV0; ${NOISE}
        void main(){ float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 3.0), a = atan(vP.z, vP.x); float n = fbm(vec2(a * 2.2 + uSeed, vP.y * 2.2 + uTime * 0.7)); float torn = vnoise(vec2(a * 5.0 + uSeed, vP.y * 0.9 + uTime * 0.35)); float hem = smoothstep(-0.95, -0.2, vP.y + (torn - 0.5) * 1.15) * smoothstep(0.9, 2.6, length(vV0));
          float alpha = hem * smoothstep(uGone - 0.05, uGone + 0.12, n + 0.12); if (alpha < 0.03) discard;
          vec3 c = mix(vec3(0.010, 0.006, 0.026), vec3(0.20, 0.13, 0.52), clamp(f * 0.8 + (n - 0.42) * 0.22, 0.0, 1.0)); c += vec3(1.0, 0.45, 0.12) * smoothstep(0.16, 0.0, abs(n + 0.06 - uGone)) * step(0.01, uGone) * 2.4; gl_FragColor = vec4(c, alpha * 0.97); }` }));
    const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.4, 1.75), fog: false }), eyes = [-1, 1].map((q) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), eyeMat); e.position.set(q * 0.2, 0.4, -0.7); e.scale.set(0.85, 1.45, 0.5); e.rotation.z = q * 0.2; g.add(e); return e; });
    g.add(cloak); scene.add(g); const stain = createContactShadow({ radius: 1.55, opacity: 0.85, color: '#0b0420' }); stain.renderOrder = 1; scene.add(stain);
    return { g, uniforms, eyes, stain, gone: s.alive ? 0 : 1, yaw: 0 };
  };
  const all = game.shadows.map(make);
  return { all, update(dt, pos, time) {
    game.shadows.forEach((s, i) => {
      const o = all[i]; o.gone = s.alive ? 0 : Math.min(1.4, o.gone + dt * 1.5); const on = o.gone < 1.3; o.g.visible = on; o.uniforms.uGone.value = o.gone;
      if (!on) { o.stain.visible = false; return; }
      const dx = pos.x - s.px, dz = pos.z - s.pz, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz); o.yaw += Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw)) * (1 - Math.exp(-3 * dt));
      o.g.position.set(s.px, s.py + 1.05, s.pz); o.g.rotation.set(0, o.yaw, 0); const near = 1 - Math.min(1, Math.max(0, (d - 2) / 5)); o.g.scale.setScalar(1 + near * 0.13);
      const blink = Math.sin(time * 1.1 + i * 2.7) > 0.985 ? 0.1 : 1; o.eyes.forEach((e) => { e.visible = o.gone < 0.2; e.scale.y = (1.45 + near * 0.35) * blink; });
      const g = groundAt(s.px, s.pz); o.stain.visible = !!g; if (g) { o.stain.position.set(s.px, g.y + 0.06, s.pz); o.stain.material.opacity = 0.85 * (1 - Math.min(1, o.gone)); }
    });
  } };
}
