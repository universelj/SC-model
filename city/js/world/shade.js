// 明暗：东西能不能“立”起来，全看这里。
// 太阳：从太阳那边拍一张“深度图”，画每个点时比一比，前面有东西挡着就在影子里。
// 天光：从正上方拍一张“高度图”，看四周有没有比自己高的，墙根、楼之间、桌子底下就暗一点。朝上的面（地、屋顶）占画面大半，先统一算好存成一张图，画的时候直接取。
// 这几张图只在模型有变化时才重拍，镜头怎么转都不用，所以省显卡
import * as THREE from 'three';
import { FullScreenQuad } from './quad.js';
import { BASE } from '../kit.js';

const SUN = new THREE.Vector3(70, 105, 50), RINGS = [[0.4, 0.28], [1.3, 0.34], [4.2, 0.38]]; // 太阳在哪边；天光往外看多远（米）、各占多少
const F = (n) => n.toFixed(4), VARY = 'varying vec3 vAt;\n';
const head = (size) => `uniform sampler2D hMap, nMap; uniform highp sampler2DShadow sMap; uniform mat4 sMat; uniform vec4 hBox, hSet, sSet; uniform float sDim; vec3 nook = vec3(1.);
float sunAt(vec3 n) { // 0 = 全在影子里，1 = 全晒到。先沿着面往外挪一点再比，免得自己挡自己；取四处平均，影子的边就是软的
  float c = dot(n, sSet.xyz); if (c <= 0.) return 0.; // 背着太阳，本来就晒不到
  vec3 p = (sMat * vec4(vAt + n * (sSet.w * 2.4 * sqrt(max(0., 1. - c * c)) + .004), 1.)).xyz;
  if (any(greaterThan(abs(p.xy - .5), vec2(.5)))) return 1.;
  vec4 e = vec4(-1.2, -.4, .4, 1.2) * ${F(1 / size)};
  return .25 * (textureLod(sMap, vec3(p.xy + e.yx, p.z), 0.) + textureLod(sMap, vec3(p.xy + e.wy, p.z), 0.) + textureLod(sMap, vec3(p.xy + e.zw, p.z), 0.) + textureLod(sMap, vec3(p.xy + e.xz, p.z), 0.));
}
float nookAt(vec3 n) { // 0 = 敞亮，1 = 四周全被挡住
  vec2 u = vec2((vAt.x - hBox.x) * hBox.z, (hBox.y - vAt.z) * hBox.w), out2 = n.xz * vec2(hBox.z, -hBox.w), far = abs(u - .5);
  float y = vAt.y + ${F(BASE)}, open = texture2D(nMap, u).r, up = smoothstep(.3, .8, n.y), wall = 0., lean = .55 * (1. - n.y);
  if (max(far.x, far.y) > .5) return 0.; // 拍不到的远处
  if (up > 0.) up *= 1. - smoothstep(.1, .3, abs(textureLod(hMap, u, 0.).r - y)); // 上面有东西盖着（桌子底下），就不能直接取现成的
  if (up == 1.) return open;
${RINGS.map(([r, w]) => `  wall += ${F(w)} * clamp(lean + (textureLod(hMap, u + out2 * ${F(r * 1.6)}, hSet.y + ${F(Math.log2(r) + 0.6)}).r - y - .03) / ${F(r * 1.3)}, 0., 1.);`).join('\n')}
  return mix(wall, open, up);
}
`;
const FILM = 'uniform sampler2D hMap; uniform vec4 hBox, hSet; varying vec2 u;\nvoid main() {\n  float y = textureLod(hMap, u, 0.).r, all = 0.;\n' + RINGS.flatMap(([r, w], i) => Array.from({ length: 8 }, (_, k) => { const a = ((k + i * 0.33) / 8) * Math.PI * 2; return `  all += ${F(w / 8)} * clamp((textureLod(hMap, u + vec2(${F(Math.cos(a) * r)}, ${F(Math.sin(a) * r)}) * hBox.zw, hSet.y + ${F(Math.log2(r) - 0.4)}).r - y - .03) / ${F(r * 1.3)}, 0., 1.);\n`; })).join('') + '  gl_FragColor = vec4(all);\n}';

export function createShade(renderer, scene, { size }) {
  // 灯：天光（上蓝下暖）、太阳、正面补一点光
  const sky = new THREE.HemisphereLight(0xf4f7fd, 0xe2d3ba, 1.25), sun = new THREE.DirectionalLight(0xfffaf0, 2.7), fill = new THREE.DirectionalLight(0xffffff, 0.7);
  fill.position.set(-25, 40, 90); scene.add(sky, sun, sun.target, fill);
  // hSet：天光暗多少、一米几格（取 log2）、太阳光跟着暗几成、环境贴图给漫反射留几成。sSet：太阳方向、深度图一格几米
  const U = { hMap: { value: null }, nMap: { value: null }, sMap: { value: null }, sMat: { value: new THREE.Matrix4() }, hBox: { value: new THREE.Vector4(0, 0, 1, 1) }, hSet: { value: new THREE.Vector4(0, 0, 0.35, 0.3) }, sSet: { value: new THREE.Vector4(0, 1, 0, 0) }, sDim: { value: 0 } };
  const HEAD = head(size); let dark = 0.9;
  // 所有受光的材质都接上（按钮、文字、线条不受光，不管）
  THREE.Material.prototype.onBeforeCompile = function (s) {
    if (!s.fragmentShader.includes('#include <lights_fragment_begin>')) return;
    Object.assign(s.uniforms, U);
    s.vertexShader = VARY + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 at = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nat = instanceMatrix * at;\n#endif\nvAt = (modelMatrix * at).xyz; }');
    s.fragmentShader = VARY + s.fragmentShader.replace('void main() {', HEAD + 'void main() {')
      .replace('#include <lights_fragment_begin>', 'vec3 worldN = inverseTransformDirection(normal, viewMatrix); float sunny = hSet.x > 0. ? mix(sDim, 1., sunAt(worldN)) : 1.;\n' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= sunny;\n#endif'))
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('getIBLIrradiance( geometryNormal )', 'getIBLIrradiance( geometryNormal ) * hSet.w'))
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nnook = mix(vec3(1.), vec3(.40, .34, .30), clamp(nookAt(worldN) * hSet.x, 0., 1.));\nreflectedLight.indirectDiffuse *= nook; reflectedLight.indirectSpecular *= nook; reflectedLight.directDiffuse *= mix(vec3(1.), nook, hSet.z);');
  };
  const high = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, format: THREE.RedFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapNearestFilter });
  const film = new THREE.WebGLRenderTarget(size / 4, size / 4, { // 天光本来就是柔的，小图就够；大一倍多花三倍力气，看不出差别
    format: THREE.RedFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const deep = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
  Object.assign(deep.depthTexture, { compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200), ray = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 360), paper = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: `varying float y; void main() { vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\np = modelMatrix * p; y = p.y + ${F(BASE)}; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: 'varying float y; void main() { gl_FragColor = vec4(y, 0., 0., 1.); }' });
  const develop = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { hMap: { value: high.texture }, hBox: U.hBox, hSet: U.hSet }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FILM, depthTest: false, depthWrite: false }));
  eye.up.set(0, 0, -1);
  return {
    U, sky, sun, fill,
    // 换了看的范围：全城，或者一个小区。范围越小，影子的边越清楚
    over({ x, z, w, d }) {
      const a = w / 2 + 8, b = d / 2 + 8, r = Math.hypot(w, d) / 2 + 8; Object.assign(eye, { left: -a, right: a, top: b, bottom: -b }); eye.position.set(x, 100, z); eye.lookAt(x, 0, z); eye.updateProjectionMatrix();
      U.hBox.value.set(x - a, z + b, 1 / (2 * a), 1 / (2 * b)); U.hSet.value.y = Math.log2(size / (2 * Math.max(a, b)));
      sun.target.position.set(x, 0, z); sun.position.copy(SUN).add(sun.target.position); Object.assign(ray, { left: -r, right: r, top: r, bottom: -r }); ray.position.copy(sun.position); ray.lookAt(sun.target.position); ray.updateProjectionMatrix(); ray.updateMatrixWorld();
      U.sMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(ray.projectionMatrix).multiply(ray.matrixWorldInverse); const n = SUN.clone().normalize(); U.sSet.value.set(n.x, n.y, n.z, (2 * r) / size);
    },
    // 拆开看时影子和暗角都淡一点：上面悬着的一层，不能把下面的全压黑
    mood(k) { dark = 0.9 * k; U.sDim.value = 1 - k; },
    // 重拍：只拍会投影子的（细小零件、玻璃、吊顶不算）
    shoot() {
      const hid = [], back = scene.background, was = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      scene.traverse((o) => { if ((o.isMesh || o.isLine) && !o.castShadow && o.layers.mask) { hid.push([o, o.layers.mask]); o.layers.mask = 0; } });
      scene.background = null; scene.overrideMaterial = paper; renderer.setClearColor(0, 1);
      for (const [to, cam] of [[high, eye], [deep, ray]]) { cam.layers.enableAll(); renderer.setRenderTarget(to); renderer.clear(); renderer.render(scene, cam); }
      scene.overrideMaterial = null; for (const [o, m] of hid) o.layers.mask = m;
      renderer.setRenderTarget(film); develop.render(renderer);
      renderer.setRenderTarget(was); renderer.setClearColor(color, alpha); scene.background = back;
      U.hMap.value = high.texture; U.nMap.value = film.texture; U.sMap.value = deep.depthTexture; U.hSet.value.x = dark;
    },
    // 环境贴图是在另一间“摄影棚”里拍的，那里用不上城里的影子
    apart(fn) { const k = U.hSet.value.x; U.hSet.value.x = 0; try { fn(); } finally { U.hSet.value.x = k; } },
  };
}
