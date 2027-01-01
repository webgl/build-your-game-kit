import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function createPost(renderer, scene, camera, game, shades) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) }), composer = new EffectComposer(renderer, target), holes = Array.from({ length: 9 }, () => new THREE.Vector4());
  composer.addPass(new RenderPass(scene, camera)); 
  // Space bends towards every black hole: whatever is behind one is pulled round its edge. Runs before the bloom, while the scene's depth is fresh.
  const lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uAspect: { value: 1 }, uHoles: { value: holes }, uDeep: { value: new Float32Array(9) }, uNear: { value: camera.near }, uFar: { value: camera.far } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform float uAspect, uNear, uFar, uDeep[9]; uniform vec4 uHoles[9]; varying vec2 vUv;
      float deepAt(vec2 p){ float z = texture2D(tDepth, p).x; return uNear * uFar / (uFar - z * (uFar - uNear)); }
      void main(){ vec2 at = vUv; float here = deepAt(vUv), r1 = 99.0, r2 = 99.0; int own = -1; // no hole is ever pulled out of shape by its neighbour
        for (int i = 0; i < 9; i++) { if (uHoles[i].z <= 0.0) continue; float r = length((vUv - uHoles[i].xy) * vec2(uAspect, 1.0)) / uHoles[i].z; if (r < r1) { r2 = r1; r1 = r; own = i; } else r2 = min(r2, r); }
        for (int i = 0; i < 9; i++) { float R = uHoles[i].z; if (R <= 0.0) continue; vec2 d = (vUv - uHoles[i].xy) * vec2(uAspect, 1.0); float r = length(d) / R; if (r > 4.2) continue; float w = smoothstep(1.7, 2.5, r) * smoothstep(4.2, 2.7, r); vec2 rim = min(vUv, 1.0 - vUv); w *= smoothstep(3.2, 5.2, i == own ? r2 : r1) * smoothstep(0.0, 0.12, min(rim.x, rim.y)) * mix(1.0, 0.16, smoothstep(0.05, 0.13, R)); vec2 dir = d / max(length(d), 1e-5); float turn = 0.4 * w; dir = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * dir; vec2 to = dir * (r - w * 1.5 / r) * R; vec2 shift = (to - d) / vec2(uAspect, 1.0) * uHoles[i].w; if (here > uDeep[i] && deepAt(clamp(at + shift, 0.0, 1.0)) > uDeep[i] - 0.4) at += shift; }
        gl_FragColor = texture2D(tDiffuse, clamp(at, 0.0, 1.0)); }` }), draw = lens.render.bind(lens);
  lens.render = (r, write, read, ...rest) => { lens.uniforms.tDepth.value = read.depthTexture; draw(r, write, read, ...rest); }; composer.addPass(lens);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.24, 0.5, 1.0); bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(/vec4 texel = (texture2D\( tDiffuse, vUv \));/, 'vec4 texel = min($1, vec4(5.0));'); composer.addPass(bloom); composer.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uIris: { value: 1 }, uAt: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uIris, uAspect, uTime; uniform vec2 uAt; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; vec2 q = vUv - 0.5; float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, 1.08); c = mix(c, c * c * (3.0 - 2.0 * c), 0.28);
        c *= 1.0 - 0.38 * smoothstep(0.34, 0.86, length(q * vec2(1.0, 0.86)));
        c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.014;
        float d = length((vUv - uAt) * vec2(uAspect, 1.0)), r = uIris * uIris * 1.9; c = mix(vec3(0.012, 0.011, 0.013), c, uIris >= 0.999 ? 1.0 : smoothstep(r, r - 0.05 - 0.12 * uIris, d));
        gl_FragColor = vec4(c, 1.0); }` }); composer.addPass(grade);
  const at = new THREE.Vector3(), eye = new THREE.Vector3(); let iris = 1;
  return { composer, resize(w, h, dpr) { composer.setPixelRatio(dpr); composer.setSize(w, h); grade.uniforms.uAspect.value = lens.uniforms.uAspect.value = w / h; },
    update(dt, pos, time) {
      const goal = game.mode === 'fading' ? 0 : 1; iris = THREE.MathUtils.clamp(iris + Math.sign(goal - iris) * dt * (goal ? 1.9 : 2.7), 0, 1); at.set(pos.x, pos.y + 0.8, pos.z).project(camera); grade.uniforms.uAt.value.set(THREE.MathUtils.clamp(at.x * 0.5 + 0.5, 0, 1), THREE.MathUtils.clamp(at.y * 0.5 + 0.5, 0, 1)); grade.uniforms.uIris.value = iris; grade.uniforms.uTime.value = time;
      const uv = lens.uniforms.uHoles.value; shades.all.forEach((o, i) => { const c = o.uniforms.uAt.value; eye.copy(c).applyMatrix4(camera.matrixWorldInverse); const deep = -eye.z, on = o.g.visible && deep > 1.5 && deep < 40; if (!on) { uv[i].set(0, 0, 0, 0); return; } at.copy(c).project(camera); uv[i].set(at.x * 0.5 + 0.5, at.y * 0.5 + 0.5, shades.RS * 2.6 / (2 * Math.tan(camera.fov * Math.PI / 360) * deep), (1 - Math.min(1, o.gone)) * (1 - THREE.MathUtils.smoothstep(Math.abs(at.x), 0.85, 1.25)) * (1 - THREE.MathUtils.smoothstep(deep, 18, 38))); lens.uniforms.uDeep.value[i] = deep; });
      composer.render(dt);
    } };
}
