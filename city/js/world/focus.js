// 聚焦：选中的设备保持清晰，周围虚化、调淡。
// 做法：周围的东西画到一张小图上模糊，铺在底下；再把选中的设备单独清清楚楚画在上面。
// 镜头停住后背景不用重画，只画这一台设备，所以比不虚化还省力。
import * as THREE from 'three';
import { FullScreenQuad } from './quad.js';

export const FOCUS = 2; // 选中设备所在的图层
const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function createFocus(renderer, scene, camera, bg) {
  const opt = { type: THREE.HalfFloatType, depthBuffer: false };
  const raw = new THREE.WebGLRenderTarget(2, 2, { ...opt, depthBuffer: true }), A = new THREE.WebGLRenderTarget(2, 2, opt), B = new THREE.WebGLRenderTarget(2, 2, opt);
  const blur = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VERT, depthTest: false, depthWrite: false,
    // at() 先挡掉算坏了的点（NaN、无穷大）：一个坏点经过几遍模糊会糊成一大块黑
    fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 u;
      vec3 at(float k){ vec3 c = texture2D(t, u + d * k).rgb; return any(isnan(c)) || any(isinf(c)) ? vec3(.8) : c; }
      void main(){ gl_FragColor = vec4(at(0.) * .1964 + (at(1.411) + at(-1.411)) * .2969 + (at(3.294) + at(-3.294)) * .0945 + (at(5.176) + at(-5.176)) * .0104, 1.); }`,
  }));
  const paint = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { t: { value: B.texture }, a: { value: 0 }, bg: { value: new THREE.Color(bg) } }, vertexShader: VERT, depthTest: false, depthWrite: false, transparent: true,
    fragmentShader: `uniform sampler2D t; uniform float a; uniform vec3 bg; varying vec2 u;
      void main(){ vec3 c = texture2D(t, u).rgb; float g = dot(c, vec3(.3, .59, .11)); c = mix(mix(vec3(g), c, .7), bg, .38); gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }));
  scene.traverse((o) => { if (o.isLight) o.layers.enable(FOCUS); });
  let set = [], amount = 0, goal = 0, w = 0, h = 0, dirty = true, shadow = false;
  const last = new Float32Array(32), now = new Float32Array(32);
  const release = () => { for (const [o, m] of set) o.layers.mask = m; set = []; };
  function resize(W, H) {
    const nw = Math.max(2, Math.round(W * 0.4)), nh = Math.max(2, Math.round(H * 0.4)); if (nw === w && nh === h) return;
    w = nw; h = nh; for (const r of [raw, A, B]) r.setSize(w, h); dirty = true;
  }
  function moved() {
    camera.updateMatrixWorld(); camera.matrixWorldInverse.toArray(now, 0); camera.projectionMatrix.toArray(now, 16);
    let m = false; for (let i = 0; i < 32; i++) if (Math.abs(now[i] - last[i]) > 1e-5) m = true;
    if (m) last.set(now); return m;
  }
  function backdrop() {
    renderer.setRenderTarget(raw); renderer.clear(); renderer.render(scene, camera);
    let src = raw;
    for (const r of [1, 1.8, 2.6]) for (const [dst, x, y] of [[A, r / w, 0], [B, 0, r / h]]) { blur.material.uniforms.t.value = src.texture; blur.material.uniforms.d.value.set(x, y); renderer.setRenderTarget(dst); blur.render(renderer); src = dst; }
    renderer.setRenderTarget(null);
  }
  return {
    get amount() { return amount; }, get goal() { return goal; },
    // 换聚焦对象；null = 全部恢复清晰
    pick(list) { if (!list) { goal = 0; return; } release(); set = list.map((o) => [o, o.layers.mask]); for (const [o] of set) o.layers.set(FOCUS); goal = 1; dirty = true; },
    drop() { release(); amount = goal = 0; }, // 立刻恢复
    finish() { amount = goal; if (!goal) release(); dirty = true; },
    touch() { dirty = true; }, shadows() { shadow = true; }, resize,
    get fading() { return amount !== goal; },
    step(dt) { if (amount === goal) return; amount = goal > amount ? Math.min(1, amount + dt / 0.55) : Math.max(0, amount - dt / 0.3); if (!goal && !amount) release(); },
    render() {
      const mask = camera.layers.mask, e = amount * amount * (3 - 2 * amount);
      if (shadow) { renderer.shadowMap.needsUpdate = true; shadow = false; dirty = true; }
      if (!set.length || !e) { if (set.length) camera.layers.enable(FOCUS); renderer.render(scene, camera); camera.layers.mask = mask; return; }
      if (renderer.shadowMap.needsUpdate) { // 影子要连同选中的设备一起算
        camera.layers.enable(FOCUS); renderer.setRenderTarget(A); renderer.render(scene, camera); renderer.setRenderTarget(null); camera.layers.mask = mask; dirty = true;
      }
      if (moved() || dirty) { backdrop(); dirty = false; }
      const auto = renderer.autoClear, back = scene.background;
      if (e < 1) { camera.layers.enable(FOCUS); renderer.render(scene, camera); camera.layers.mask = mask; } else renderer.clear();
      renderer.autoClear = false; paint.material.uniforms.a.value = e; paint.render(renderer);
      renderer.clearDepth(); scene.background = null; camera.layers.set(FOCUS); renderer.render(scene, camera);
      camera.layers.mask = mask; scene.background = back; renderer.autoClear = auto;
    },
  };
}
