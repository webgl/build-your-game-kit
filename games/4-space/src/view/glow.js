// Things that shine: soft halos and rocket flame.
import * as THREE from 'three';
import { createRadialGradientTexture } from '../vendor/a3game/engine/visual-kit.js';
import { NOISE, shared } from './light.js';

let haloMap;
export function halo(size, opacity, color = '#ffd36a') {
  haloMap ??= createRadialGradientTexture({ resolution: 256, color: '#ffffff' });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.userData.opacity = opacity; return s;
}
/** A flame that hangs down from its origin: white core, yellow body, ragged orange end. Soft-edged from every side. */
export function jet(radius, length, seed = 0) {
  const uPower = { value: 0 }, g = new THREE.Group();
  const layer = (r, l, hot) => {
    const profile = []; for (let i = 0; i <= 18; i++) { const t = i / 18; profile.push(new THREE.Vector2(r * (0.62 + 1.0 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2) * 0.5) * Math.pow(1 - t, 0.55) + 0.001, -t)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uPower, uSeed: { value: seed }, uLen: { value: l } },
      vertexShader: `uniform float uTime, uPower, uSeed, uLen; varying float vT, vEdge; varying vec3 vP; ${NOISE}
        void main(){ vT = -position.y; float a = atan(position.z, position.x); vec3 q = position; float n = vnoise(vec2(a * 1.6 + uSeed, vT * 3.0 - uTime * 9.0)) - 0.5; q.xz *= 1.0 + n * vT * 1.1; q.y *= uLen * (0.25 + 0.75 * uPower) * (1.0 + 0.06 * sin(uTime * 31.0 + uSeed)); q.xz *= 0.4 + 0.6 * uPower;
          vP = vec3(position.xz, vT); vec4 mv = modelViewMatrix * vec4(q, 1.0); vec3 nn = normalize(normalMatrix * vec3(position.x, 0.0, position.z) + 1e-5); vEdge = abs(dot(nn, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime, uPower, uSeed; varying float vT, vEdge; varying vec3 vP; ${NOISE}
        void main(){ float n = vnoise(vec2(atan(vP.y, vP.x) * 2.0 + uSeed, vT * 4.5 - uTime * 11.0)); float a = pow(clamp(vEdge, 0.0, 1.0), ${hot ? '1.1' : '1.7'}) * smoothstep(1.0, ${hot ? '0.1' : '0.25'}, vT + (n - 0.5) * 0.5) * uPower;
          vec3 c = ${hot ? 'mix(vec3(1.0, 0.95, 0.8) * 2.0, vec3(1.0, 0.72, 0.22) * 1.5, vT)' : 'mix(vec3(1.0, 0.66, 0.16) * 1.35, vec3(1.0, 0.24, 0.05) * 0.9, smoothstep(0.1, 0.85, vT))'}; gl_FragColor = vec4(c, a * ${hot ? '0.75' : '0.6'}); }` }));
    m.frustumCulled = false; g.add(m);
  };
  layer(radius, length, false); layer(radius * 0.52, length * 0.62, true);
  g.visible = false; g.userData.power = uPower;
  g.userData.set = (p) => { uPower.value = p; g.visible = p > 0.02; };
  return g;
}
