import * as THREE from 'three';
import { createCloudLayer, createSeededRandom, createSkyGradient } from '../vendor/a3game/engine/visual-kit.js';
import { CLOUD_Y } from '../mechanics/layout.js';
import { AIR, DUSK, LAMPLIGHT, NOISE, SUN, shared } from './light.js';

export function createSky(scene, renderer) {
  const dome = createSkyGradient({ radius: 900, zenith: DUSK.zenith, horizon: DUSK.horizon, ground: DUSK.mist, sunColor: DUSK.sun, sunDirection: SUN,
    sunSize: 0.0011, sunGlow: 150, haze: DUSK.haze, cloudCoverage: 0.5, cloudOpacity: 0.72, cloudScale: 1.5, cloudSpeed: 0.0011, cloudColor: '#ff9f86', cloudShadow: '#3d4a8c' });
  dome.material.fragmentShader = dome.material.fragmentShader.replace('void main() {', `${AIR}\nvoid main() {`).replace('mix(uHorizon, uZenith,', 'mix(duskRim(dir), uZenith,').replace('disc * 6.0', 'disc * vec3(2.2, 1.5, 1.0)');

  // Image-based light from this very sky, so shaded sides pick up dusk instead of flat grey.
  if (!dome.material.fragmentShader.includes('mix(duskRim')) throw new Error('sky shader changed upstream');
  const pmrem = new THREE.PMREMGenerator(renderer), probe = new THREE.Scene(); probe.add(dome);
  scene.environment = pmrem.fromScene(probe, 0.03, 1, 1200).texture; scene.environmentIntensity = 0.62; pmrem.dispose();
  scene.add(dome);

  const rand = createSeededRandom(77), n = 900, pos = new Float32Array(n * 3), mag = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, y = 0.1 + 0.9 * Math.pow(rand(), 0.8), r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * 800, y * 800, Math.sin(a) * r * 800], i * 3); mag[i] = 0.25 + 0.75 * Math.pow(rand(), 4);
  }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); starGeo.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
  const uNight = { value: 0 };
  const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uNight },
    vertexShader: `attribute float mag; uniform float uTime, uNight; varying float vA; void main(){ vec3 d = normalize(position); vA = mag * smoothstep(0.1, 0.5, d.y) * (0.75 + 0.25 * sin(uTime * 2.0 + position.x)) * (0.75 + uNight * 0.6);
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_PointSize = 1.6 + mag * 3.4; }`,
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.93, 0.86) * 1.5, vA * smoothstep(1.0, 0.0, r)); }' }));
  stars.frustumCulled = false; stars.renderOrder = -990; scene.add(stars);

  const moon = new THREE.Mesh(new THREE.PlaneGeometry(74, 74), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (modelMatrix * vec4(position, 1.0)).xyz, 1.0); }',
    fragmentShader: `varying vec2 vP; void main(){ float d = length(vP) * 2.4; float disc = smoothstep(1.0, 0.965, d), bite = smoothstep(0.96, 1.0, length(vP * 2.4 - vec2(0.42, 0.26)));
      gl_FragColor = vec4(vec3(1.0, 0.91, 0.78) * 1.7, disc * bite + 0.16 * pow(max(0.0, 1.0 - length(vP)), 2.6)); }` }));
  moon.position.set(0.40, 0.31, -0.86).normalize().multiplyScalar(780); moon.lookAt(0, 0, 0); moon.renderOrder = -985; moon.frustumCulled = false; scene.add(moon);

  // The sea of cloud the islands float on. It catches the low sun, and later the lamps.
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500, 180, 180).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: shared,
    vertexShader: `uniform float uTime; varying vec3 vW; varying float vH; ${NOISE}
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vec2 q = w.xz * 0.022 + vec2(uTime * 0.012, uTime * 0.004); vH = fbm(q); w.y += (vH - 0.5) * 13.0; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; varying vec3 vW; varying float vH; ${NOISE} ${AIR} ${LAMPLIGHT}
      void main(){
        vec2 q = vW.xz * 0.022 + vec2(uTime * 0.012, uTime * 0.004); vec2 s = normalize(vec2(${SUN.x.toFixed(3)}, ${SUN.z.toFixed(3)}));
        float n = fbm(q + fbm(q * 3.1) * 0.22), m = fbm(q + s * 0.32 + fbm((q + s * 0.32) * 3.1) * 0.22);
        float lit = clamp(0.42 + (n - m) * 3.0 + (n - 0.5) * 0.9, 0.0, 1.0);
        vec3 col = mix(vec3(${DUSK.cloudDark.toArray().map((v) => v.toFixed(4))}), vec3(${DUSK.cloudLight.toArray().map((v) => v.toFixed(4))}), lit * lit);
        for (int i = 0; i < 6; i++) { float r = uLamps[i].w; if (r > 0.0) col += vec3(1.0, 0.45, 0.14) * exp(-dot(vW.xz - uLamps[i].xz, vW.xz - uLamps[i].xz) / 289.0) * min(1.0, r / 16.0) * (0.25 + lit) * 0.55; }
        vec3 dir = normalize(vW - cameraPosition); float far = 1.0 - exp(-pow(distance(vW, cameraPosition) * 0.0052, 1.7));
        gl_FragColor = vec4(mix(col, duskAir(vec3(dir.x, 0.0, dir.z)), far), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sea.position.y = CLOUD_Y; sea.frustumCulled = false; scene.add(sea);

  const puffs = createCloudLayer({ count: 26, radius: 210, height: 15, size: [34, 82], color: '#c9a0c0', opacity: 0.17, speed: 0.9, seed: 19 });
  puffs.position.set(0, -22, -90); scene.add(puffs);
  return {
    set night(v) { uNight.value = v; },
    update(dt, camera) { dome.userData.update(dt); puffs.userData.update(dt); sea.position.x = Math.round(camera.position.x / 25) * 25; sea.position.z = Math.round(camera.position.z / 25) * 25; },
  };
}
