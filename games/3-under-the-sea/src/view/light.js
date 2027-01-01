// Shared light at the bottom of the sea: one water colour used by sky, fog and distance, rippling light from above, and lanterns that wake colour.
import * as THREE from 'three';
import { BEACON, CLOUD_Y, LAMPS } from '../mechanics/layout.js';

export const SUN = new THREE.Vector3(-0.34, 0.80, -0.50).normalize(); // the last daylight, far overhead
export const SEA = { top: new THREE.Color('#03152f'), teal: new THREE.Color('#0b6680'), blue: new THREE.Color('#0a4272'), deep: new THREE.Color('#010918'), glow: new THREE.Color('#58dfe0') };
export const REEF = { // each lantern has its own light, and its reef answers in other colours
  home: { lamp: '#3dffd8', coral: ['#ff4f86', '#ff9a5c', '#ffd36a'] },
  garden: { lamp: '#ff5fc0', coral: ['#7a5cff', '#37d6ff', '#ff8fd0'] },
  ruins: { lamp: '#7dff5e', coral: ['#16c7a0', '#e6f56a', '#ff7aa8'] },
  hill: { lamp: '#b083ff', coral: ['#ff3f74', '#ffa1d8', '#5fd4ff'] },
  orchard: { lamp: '#4fb4ff', coral: ['#ff6a24', '#ffc23f', '#ff4f6a'] },
  light: { lamp: '#ffdc8a', coral: ['#ff5f9e', '#52f0cc', '#a77bff'] },
};
export const lampColor = (i) => new THREE.Color(REEF[i < 5 ? LAMPS[i].isle : 'light'].lamp);
export const shared = {
  uTime: { value: 0 },
  uPlayer: { value: new THREE.Vector3() },
  uLamps: { value: [...LAMPS, BEACON].map((l) => new THREE.Vector4(l.x, l.y, l.z, 0)) }, // w: how far the light has reached
  uTint: { value: [0, 1, 2, 3, 4, 5].map(lampColor) },
  uClear: { value: 1 }, // 0 turns the see-through off for staged shots
  uRing: { value: new Float32Array(6) },
  uDawn: { value: 0 }, // rises when the beacon burns: the water itself clears
};
const f5 = (v) => v.toFixed(5);
export const v3 = (c) => `vec3(${[c.r ?? c.x, c.g ?? c.y, c.b ?? c.z].map(f5).join(',')})`;
export const AIR = /* glsl */ `
  // Water: teal towards the light, blue behind you, near black below.
  vec3 seaAir(vec3 dir) {
    float s = dot(normalize(dir.xz + 1e-5), vec2(${f5(SUN.x / Math.hypot(SUN.x, SUN.z))}, ${f5(SUN.z / Math.hypot(SUN.x, SUN.z))}));
    vec3 rim = mix(${v3(SEA.blue)}, ${v3(SEA.teal)}, smoothstep(-0.7, 0.95, s));
    vec3 c = mix(rim, ${v3(SEA.top)}, smoothstep(0.0, 0.62, dir.y)); c = mix(c, ${v3(SEA.deep)}, smoothstep(0.03, -0.42, dir.y));
    float g = max(0.0, dot(dir, ${v3(SUN)})); return c + ${v3(SEA.glow)} * (pow(g, 4.0) * 0.07 + pow(g, 18.0) * 0.16);
  }`;
export const NOISE = /* glsl */ `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, t = 0.0; for (int i = 0; i < 4; i++) { t += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return t; }`;
export const CAUSTIC = /* glsl */ `
  float caustic(vec2 q, float t) { // the slow net of light that moving water throws on the floor
    vec2 p = mod(q * 6.28318, 6.28318) - 250.0, i = p; float c = 1.0;
    for (int n = 0; n < 4; n++) { float k = t * (1.0 - 3.5 / float(n + 1)); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + k) / 0.005), p.y / (cos(i.y + k) / 0.005))); }
    c = 1.17 - pow(c / 4.0, 1.4); return min(1.0, pow(abs(c), 8.0));
  }`;

// Every fogged built-in material picks this up: distance takes the water's own colour, depth sinks into the dark.
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth; varying vec3 vFogWorld;\n${AIR}\n#endif`;
C.fog_fragment = `#ifdef USE_FOG
  float fogAmount = 1.0 - exp(-pow(max(0.0, vFogDepth) * fogDensity, 1.25));
  float bright = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  fogAmount *= mix(1.0, 0.35, smoothstep(0.7, 2.4, bright));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, ${v3(SEA.deep)}, smoothstep(-3.0, ${(CLOUD_Y + 2).toFixed(1)}, vFogWorld.y) * 0.8);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, seaAir(normalize(vFogWorld - cameraPosition)), fogAmount * 0.96);
#endif`;

export const LAMPLIGHT = /* glsl */ `
  uniform vec4 uLamps[6]; uniform float uRing[6]; uniform vec3 uTint[6];
  float lampAt(vec3 p, out vec3 tint, out float ring) {
    float glow = 0.0, sum = 1e-4, wob = sin(p.x * 1.7 + p.z * 0.6) * 0.35 + sin(p.z * 2.3 - p.x) * 0.25; ring = 0.0; tint = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float r = uLamps[i].w; if (r <= 0.0) continue;
      float d = distance(p, uLamps[i].xyz) + wob, g = 1.0 - smoothstep(r - 3.0, r, d), k = g / (1.0 + d * d * 0.01), w = (d - r + 1.0) * 0.8;
      glow = max(glow, g); w = uRing[i] * exp(-w * w); ring += w; tint += uTint[i] * (k + w); sum += k + w;
    }
    tint /= sum; return glow;
  }`;

/** Teach a built-in material about the sea. sway: moves with the current. bloom: opens when light arrives. glow: how strongly it shines once woken. sand: draws ripples. */
export function enchant(material, { sway = 0, bloom = false, push = false, cold = 1, clear = false /* true: see-through towards the player; 'near': only against the lens */, glow = 0.16, sand = false, net = 0.5 } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldAt; uniform float uTime; uniform vec3 uPlayer;${bloom ? LAMPLIGHT : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 rootAt = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          rootAt = instanceMatrix * rootAt;
        #endif
        rootAt = modelMatrix * rootAt; float hgt = max(0.0, position.y);
        ${bloom ? 'vec3 bt; float br; transformed *= mix(0.1, 1.0, lampAt(rootAt.xyz, bt, br)) * (1.0 + br * 0.35);' : ''}
        ${sway ? `vec2 at = rootAt.xz + position.xz * 0.4; vec2 cur = vec2(sin(at.x * 0.24 + at.y * 0.17 + uTime * 0.95 - hgt * 0.7), cos(at.y * 0.27 - at.x * 0.13 + uTime * 0.72 - hgt * 0.6));
        transformed.xz += (cur * vec2(1.0, 0.7) + vec2(0.35, 0.1)) * hgt * ${sway.toFixed(3)};` : ''}
        ${push ? `vec2 away = rootAt.xz - uPlayer.xz; float near = 1.0 - smoothstep(0.2, 1.3, length(away));
        near *= 1.0 - smoothstep(0.3, 1.2, abs(rootAt.y - uPlayer.y)); transformed.xz += normalize(away + 1e-4) * near * hgt * 0.8; transformed.y *= 1.0 - near * 0.5;` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 worldAt4 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          worldAt4 = instanceMatrix * worldAt4;
        #endif
        vWorldAt = (modelMatrix * worldAt4).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldAt; uniform vec3 uPlayer; uniform float uClear, uTime, uDawn;${LAMPLIGHT}${CAUSTIC}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${clear ? `{ // anything between the lens and the diver dissolves instead of blocking the view
          vec3 toMan = uPlayer + vec3(0.0, 1.0, 0.0) - cameraPosition, here = vWorldAt - cameraPosition; float along = clamp(dot(here, toMan) / dot(toMan, toMan), 0.0, 1.0);
          float gap = distance(here, toMan * along) + 0.9 * smoothstep(0.75, 0.92, along);
          float keep = ${clear === 'near' ? 'smoothstep(0.5, 1.3, length(here))' : 'min(smoothstep(0.75, 1.9, gap), smoothstep(1.6, 4.2, length(here)))'};
          if (uClear > 0.5 && keep < fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard; }` : ''}
        ${sand ? `{ vec2 r = vWorldAt.xz; float w = sin(r.x * 0.9 + sin(r.y * 0.7) * 1.3) * 0.9 + sin(r.y * 1.7 + r.x * 0.5) * 0.5; float rp = sin(r.y * 7.0 + r.x * 2.2 + w * 2.6); diffuseColor.rgb *= 0.9 + 0.16 * rp * (1.0 - smoothstep(14.0, 34.0, distance(vWorldAt, cameraPosition))); }` : ''}
        vec3 tint; float ring, lit = lampAt(vWorldAt, tint, ring);
        vec3 full = diffuseColor.rgb;
        ${sand ? 'full *= mix(0.86, 1.5, lit);' : ''}
        vec3 asleep = mix(vec3(dot(full, vec3(0.3, 0.55, 0.15))), full, 0.34) * vec3(0.38, 0.84, 1.1);
        diffuseColor.rgb = mix(full, mix(asleep, full * mix(vec3(1.0), tint, 0.06), lit), ${cold.toFixed(2)});`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float up = clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), 0.0, 1.0), edge = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0);
        float net = caustic(vWorldAt.xz * 0.105 + vWorldAt.y * 0.03, uTime * 0.42 + 20.0) * up * (1.0 - smoothstep(20.0, 60.0, distance(vWorldAt, cameraPosition)));
        totalEmissiveRadiance += (diffuseColor.rgb + 0.05) * vec3(0.35, 1.0, 1.05) * net * ${net.toFixed(3)};
        totalEmissiveRadiance += full * mix(vec3(1.0), tint * 1.25, ${sand ? '0.55' : '0.12'}) * lit * ${glow.toFixed(3)} + (full * 0.8 + 0.12) * tint * ring * 1.1;
        totalEmissiveRadiance += ${v3(SEA.teal)} * edge * (0.25 + 0.75 * dot(full, vec3(0.33))) * 0.5;`);
  };
  material.customProgramCacheKey = () => `sea-${sway}-${bloom}-${push}-${cold}-${clear}-${glow}-${sand}-${net}`;
  return material;
}
