// Shared light: one hard white sun, black space, a cream ring plane below, and beacon light that wakes the rock.
import * as THREE from 'three';
import { BEACON, CLOUD_Y, LAMPS } from '../mechanics/layout.js';

export const SUN = new THREE.Vector3(0.76, 0.52, 0.42).normalize();
/** The ringed giant ahead. The rings lie flat at the height the rules call "too far down", so the asteroids hang above them. */
export const PLANET = { center: new THREE.Vector3(285, CLOUD_Y, -930), radius: 262, inner: 330, outer: 1330 };
export const INK = { yellow: '#ffc91a', solar: '#ffdc7a', hull: '#efece4', panel: '#b4b1ab', dark: '#25252b', black: '#0d0d10', gold: '#e2a93c' };
export const shared = {
  uTime: { value: 0 },
  uPlayer: { value: new THREE.Vector3() },
  uLamps: { value: [...LAMPS, BEACON].map((l) => new THREE.Vector4(l.x, l.y, l.z, 0)) }, // w: how far the light has reached
  uClear: { value: 1 }, // 0 turns the see-through off for staged shots
  uRing: { value: new Float32Array(6) },
};
export const v3 = (c) => `vec3(${[c.r ?? c.x, c.g ?? c.y, c.b ?? c.z].map((v) => v.toFixed(5)).join(',')})`;
export const NOISE = /* glsl */ `
  float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1370)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float vnoise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y), mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec2 p){ float a = 0.5, t = 0.0; for (int i = 0; i < 4; i++) { t += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return t; }
  float fbm3(vec3 p){ float a = 0.5, t = 0.0; for (int i = 0; i < 5; i++) { t += a * vnoise3(p); p = p * 2.03 + 11.7; a *= 0.5; } return t; }`;

// No air out here, so distance only dims. That keeps the asteroid underfoot apart from the ones behind it.
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth;\n#endif';
C.fog_fragment = `#ifdef USE_FOG
  float fogAmount = 1.0 - exp(-pow(max(0.0, vFogDepth) * fogDensity, 1.25));
  float bright = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogAmount * 0.72 * mix(1.0, 0.15, smoothstep(0.7, 1.8, bright)));
#endif`;

/** Light on a surface rolls off below white and keeps its hue, so only things that shine themselves can bloom. */
export const SOFT = `{ vec3 fall = outgoingLight - totalEmissiveRadiance; float top = max(fall.r, max(fall.g, fall.b)); if (top > 0.62) fall *= (0.62 + 0.34 * (1.0 - exp(-(top - 0.62) / 0.5))) / top; outgoingLight = fall + totalEmissiveRadiance; }\n#include <opaque_fragment>`;
export const LAMPLIGHT = /* glsl */ `
  uniform vec4 uLamps[6]; uniform float uRing[6];
  vec2 lamplight(vec3 p) {
    float glow = 0.0, ring = 0.0;
    for (int i = 0; i < 6; i++) {
      float r = uLamps[i].w; if (r <= 0.0) continue;
      float d = distance(p, uLamps[i].xyz);
      glow = max(glow, 1.0 - smoothstep(r - 3.0, r, d));
      float w = (d - r + 1.0) * 1.15; ring += uRing[i] * exp(-w * w);
    }
    return vec2(glow, ring);
  }`;

/** Teach a built-in material about beacon light. bloom: grows out of the ground when light arrives. glow: shines from inside once lit. */
export function enchant(material, { bloom = false, cold = 1, glow = 0, idle = 0.03, clear = false /* true: see-through towards the player; 'near': only against the lens */ } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldAt; uniform float uTime;${bloom ? LAMPLIGHT : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${bloom ? `vec4 rootAt = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          rootAt = instanceMatrix * rootAt;
        #endif
        float grown = lamplight((modelMatrix * rootAt).xyz).x; transformed *= vec3(smoothstep(0.0, 0.4, grown), grown, smoothstep(0.0, 0.4, grown));` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 worldAt4 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          worldAt4 = instanceMatrix * worldAt4;
        #endif
        vWorldAt = (modelMatrix * worldAt4).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldAt; uniform vec3 uPlayer; uniform float uClear;${LAMPLIGHT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${clear ? `{ // anything between the lens and the astronaut dissolves instead of blocking the view
          vec3 toMan = uPlayer + vec3(0.0, 1.0, 0.0) - cameraPosition, here = vWorldAt - cameraPosition; float along = clamp(dot(here, toMan) / dot(toMan, toMan), 0.0, 1.0);
          float gap = distance(here, toMan * along) + 0.9 * smoothstep(0.75, 0.92, along);
          float keep = ${clear === 'near' ? 'smoothstep(0.5, 1.3, length(here))' : 'min(smoothstep(0.75, 1.9, gap), smoothstep(1.6, 4.2, length(here)))'};
          if (uClear > 0.5 && keep < fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard; }` : ''}
        vec2 lamp = lamplight(vWorldAt);
        vec3 full = diffuseColor.rgb;
        vec3 unlit = mix(vec3(dot(full, vec3(0.3, 0.55, 0.15))), full, 0.3) * vec3(0.60, 0.60, 0.63);
        diffuseColor.rgb = mix(full, mix(unlit, full * vec3(1.2, 1.12, 1.0), lamp.x), ${cold.toFixed(2)});`)
      .replace('#include <opaque_fragment>', SOFT)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += full * vec3(1.0, 0.78, 0.46) * lamp.x * 0.05 + (full * 0.6 + 0.12) * vec3(1.0, 0.76, 0.24) * lamp.y * 0.7;
        ${glow ? `{ float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0); totalEmissiveRadiance += full * (${idle.toFixed(3)} + lamp.x * ${glow.toFixed(2)}) * (0.16 + 1.9 * rim) * (0.45 + 0.75 * max(0.0, dot(normalize(normal), vec3(0.42, 0.55, 0.72)))); }` : ''}`);
  };
  material.customProgramCacheKey = () => `space-${bloom}-${cold}-${glow}-${idle}-${clear}`;
  return material;
}
