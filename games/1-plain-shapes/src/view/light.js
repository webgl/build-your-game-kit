// Shared light: one dusk palette, one fog that matches the sky, and lamplight that gives colour back to the world.
import * as THREE from 'three';
import { BEACON, CLOUD_Y, LAMPS } from '../mechanics/layout.js';

export const SUN = new THREE.Vector3(-0.42, 0.075, -0.9).normalize();
export const DUSK = {
  zenith: new THREE.Color('#14245e'), horizon: new THREE.Color('#d47f78'), cool: new THREE.Color('#5668b4'), sun: new THREE.Color('#ff8a3c'), haze: 0.8,
  mist: new THREE.Color('#3f4a92'), cloudLight: new THREE.Color('#f2a48a'), cloudDark: new THREE.Color('#2b3a7c'),
};
export const shared = {
  uTime: { value: 0 },
  uPlayer: { value: new THREE.Vector3() },
  uLamps: { value: [...LAMPS, BEACON].map((l) => new THREE.Vector4(l.x, l.y, l.z, 0)) }, // w: how far the light has reached
  uClear: { value: 1 }, // 0 turns the see-through off for staged shots
  uRing: { value: new Float32Array(6) },
};
const v3 = (c) => `vec3(${[c.r ?? c.x, c.g ?? c.y, c.b ?? c.z].map((v) => v.toFixed(5)).join(',')})`;
export const AIR = /* glsl */ `
  // The horizon is coral under the sun and cools to blue behind you.
  vec3 duskRim(vec3 dir) { float s = dot(normalize(dir.xz + 1e-5), ${`vec2(${(SUN.x / Math.hypot(SUN.x, SUN.z)).toFixed(4)}, ${(SUN.z / Math.hypot(SUN.x, SUN.z)).toFixed(4)})`}); return mix(${v3(DUSK.cool)}, ${v3(DUSK.horizon)}, smoothstep(0.1, 0.98, s)); }
  vec3 duskAir(vec3 dir) {
    float s = clamp(dot(dir, ${v3(SUN)}), 0.0, 1.0);
    return duskRim(dir) + ${v3(DUSK.sun)} * (pow(s, 6.0) * ${DUSK.haze.toFixed(3)} * (1.0 - smoothstep(0.0, 0.6, dir.y)) + pow(s, 90.0) * 0.5);
  }`;
export const NOISE = /* glsl */ `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, t = 0.0; for (int i = 0; i < 4; i++) { t += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return t; }`;

// Every fogged built-in material picks this up: distance takes the sky's own colour, depth sinks into the cloud sea.
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth; varying vec3 vFogWorld;\n${AIR}\n#endif`;
C.fog_fragment = `#ifdef USE_FOG
  float fogAmount = 1.0 - exp(-pow(max(0.0, vFogDepth) * fogDensity, 1.35));
  float bright = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  fogAmount *= mix(1.0, 0.25, smoothstep(0.9, 2.6, bright));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, duskAir(normalize(vFogWorld - cameraPosition)), fogAmount * 0.9);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, ${v3(DUSK.mist)}, smoothstep(-6.0, ${(CLOUD_Y + 1).toFixed(1)}, vFogWorld.y) * 0.85);
#endif`;

export const LAMPLIGHT = /* glsl */ `
  uniform vec4 uLamps[6]; uniform float uRing[6];
  vec2 lamplight(vec3 p) {
    float glow = 0.0, ring = 0.0, wob = sin(p.x * 1.7 + p.z * 0.6) * 0.35 + sin(p.z * 2.3 - p.x) * 0.25;
    for (int i = 0; i < 6; i++) {
      float r = uLamps[i].w; if (r <= 0.0) continue;
      float d = distance(p, uLamps[i].xyz) + wob;
      glow = max(glow, 1.0 - smoothstep(r - 3.0, r, d));
      float w = (d - r + 1.0) * 0.9; ring += uRing[i] * exp(-w * w);
    }
    return vec2(glow, ring);
  }`;

/** Teach a built-in material about lamplight. sway: bends in wind. bloom: grows when light arrives. */
export function enchant(material, { sway = 0, bloom = false, push = false, cold = 1, clear = false /* true: see-through towards the player; 'near': only against the lens */ } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldAt; uniform float uTime; uniform vec3 uPlayer;${bloom ? LAMPLIGHT : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 rootAt = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          rootAt = instanceMatrix * rootAt;
        #endif
        rootAt = modelMatrix * rootAt;
        ${bloom ? 'transformed *= mix(0.12, 1.0, lamplight(rootAt.xyz).x);' : ''}
        ${sway ? `float hgt = max(0.0, position.y); vec2 at = rootAt.xz${sway < 0.05 ? ' + position.xz' : ''};
        float gust = sin(at.x * 0.32 + at.y * 0.21 + uTime * 1.5) * 0.6 + sin(at.x * 0.9 - at.y * 0.7 + uTime * 2.7) * 0.4;
        transformed.xz += vec2(0.9, 0.35) * (gust + 0.35) * hgt * ${sway.toFixed(3)};` : ''}
        ${push ? `vec2 away = rootAt.xz - uPlayer.xz; float near = 1.0 - smoothstep(0.2, 1.15, length(away));
        near *= 1.0 - smoothstep(0.3, 1.2, abs(rootAt.y - uPlayer.y)); transformed.xz += normalize(away + 1e-4) * near * hgt * 0.9; transformed.y *= 1.0 - near * 0.45;` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 worldAt4 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          worldAt4 = instanceMatrix * worldAt4;
        #endif
        vWorldAt = (modelMatrix * worldAt4).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldAt; uniform vec3 uPlayer; uniform float uClear;${LAMPLIGHT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${clear ? `{ // anything between the lens and the lamplighter dissolves instead of blocking the view
          vec3 toMan = uPlayer + vec3(0.0, 1.0, 0.0) - cameraPosition, here = vWorldAt - cameraPosition; float along = clamp(dot(here, toMan) / dot(toMan, toMan), 0.0, 1.0);
          float gap = distance(here, toMan * along) + 0.9 * smoothstep(0.75, 0.92, along);
          float keep = ${clear === 'near' ? 'smoothstep(0.5, 1.3, length(here))' : 'min(smoothstep(0.75, 1.9, gap), smoothstep(1.6, 4.2, length(here)))'};
          if (uClear > 0.5 && keep < fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard; }` : ''}
        vec2 lamp = lamplight(vWorldAt);
        vec3 full = diffuseColor.rgb;
        vec3 unlit = mix(vec3(dot(full, vec3(0.3, 0.55, 0.15))), full, 0.42) * vec3(0.5, 0.68, 1.12);
        diffuseColor.rgb = mix(full, mix(unlit, full * vec3(1.12, 1.04, 0.9), lamp.x), ${cold.toFixed(2)});`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += full * vec3(1.0, 0.5, 0.2) * lamp.x * 0.1 + (full + 0.12) * vec3(1.0, 0.5, 0.16) * lamp.y * 0.8;`);
  };
  material.customProgramCacheKey = () => `enchant-${sway}-${bloom}-${push}-${cold}-${clear}`;
  return material;
}
