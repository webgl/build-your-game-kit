import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function createPost(renderer, scene, camera, game) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.7, 1.0); bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(/vec4 texel = (texture2D\( tDiffuse, vUv \));/, 'vec4 texel = min($1, vec4(6.0));'); composer.addPass(bloom); composer.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uIris: { value: 1 }, uAt: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uIris, uAspect, uTime; uniform vec2 uAt; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; vec2 q = vUv - 0.5; float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, 1.1); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); c += vec3(0.006, 0.008, 0.032) * (1.0 - l);
        c *= 1.0 - 0.42 * smoothstep(0.32, 0.86, length(q * vec2(1.0, 0.86)));
        c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
        float d = length((vUv - uAt) * vec2(uAspect, 1.0)), r = uIris * uIris * 1.9; c = mix(vec3(0.055, 0.04, 0.11), c, uIris >= 0.999 ? 1.0 : smoothstep(r, r - 0.05 - 0.12 * uIris, d));
        gl_FragColor = vec4(c, 1.0); }` }); composer.addPass(grade);
  const at = new THREE.Vector3(); let iris = 1;
  return { composer, resize(w, h, dpr) { composer.setPixelRatio(dpr); composer.setSize(w, h); grade.uniforms.uAspect.value = w / h; },
    update(dt, pos, time) { const goal = game.mode === 'fading' ? 0 : 1; iris = THREE.MathUtils.clamp(iris + Math.sign(goal - iris) * dt * (goal ? 1.9 : 2.7), 0, 1); at.set(pos.x, pos.y + 0.8, pos.z).project(camera); grade.uniforms.uAt.value.set(THREE.MathUtils.clamp(at.x * 0.5 + 0.5, 0, 1), THREE.MathUtils.clamp(at.y * 0.5 + 0.5, 0, 1)); grade.uniforms.uIris.value = iris; grade.uniforms.uTime.value = time; composer.render(dt); } };
}
