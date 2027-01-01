import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function createPost(renderer, scene, camera, game) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.36, 0.75, 0.95); bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(/vec4 texel = (texture2D\( tDiffuse, vUv \));/, 'vec4 texel = min($1, vec4(5.0));'); composer.addPass(bloom); composer.addPass(new OutputPass());
  // The lens is a diver's: colour kept clean, edges falling to deep blue. Losing a life closes a ring of dark water.
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uIris: { value: 1 }, uAt: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uIris, uAspect, uTime; uniform vec2 uAt; varying vec2 vUv;
      void main(){ vec2 q = vUv - 0.5; float edge = dot(q, q); vec2 wob = vec2(sin(vUv.y * 9.0 + uTime * 0.7), cos(vUv.x * 8.0 + uTime * 0.6)) * 0.0011 * smoothstep(0.05, 0.4, edge);
        vec2 at = vUv + wob; vec3 c = vec3(texture2D(tDiffuse, at + q * edge * 0.006).r, texture2D(tDiffuse, at).g, texture2D(tDiffuse, at - q * edge * 0.006).b); float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, 1.12); c = mix(c, c * c * (3.0 - 2.0 * c), 0.28); c += vec3(0.0, 0.012, 0.026) * (1.0 - l);
        c = mix(c, c * vec3(0.32, 0.5, 0.66), 0.75 * smoothstep(0.34, 0.84, length(q * vec2(1.0, 0.88))));
        c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.014;
        float d = length((vUv - uAt) * vec2(uAspect, 1.0)) + 0.005 * sin(atan(vUv.y - uAt.y, vUv.x - uAt.x) * 9.0 + uTime * 3.0), r = uIris * uIris * 1.9; c = mix(vec3(0.004, 0.03, 0.07), c, uIris >= 0.999 ? 1.0 : smoothstep(r, r - 0.05 - 0.16 * uIris, d));
        gl_FragColor = vec4(c, 1.0); }` }); composer.addPass(grade);
  const at = new THREE.Vector3(); let iris = 1;
  return { composer, resize(w, h, dpr) { composer.setPixelRatio(dpr); composer.setSize(w, h); grade.uniforms.uAspect.value = w / h; },
    update(dt, pos, time) { const goal = game.mode === 'fading' ? 0 : 1; iris = THREE.MathUtils.clamp(iris + Math.sign(goal - iris) * dt * (goal ? 1.9 : 2.7), 0, 1); at.set(pos.x, pos.y + 0.8, pos.z).project(camera); grade.uniforms.uAt.value.set(THREE.MathUtils.clamp(at.x * 0.5 + 0.5, 0, 1), THREE.MathUtils.clamp(at.y * 0.5 + 0.5, 0, 1)); grade.uniforms.uIris.value = iris; grade.uniforms.uTime.value = time; composer.render(dt); } };
}
