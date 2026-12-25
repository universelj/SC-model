// 镜头怎么从 A 平稳走到 B：先稍微拉远、移过去、再靠近（和地图软件的飞行一样），速度始终平缓。
// 转向很大时不在画面里转圈：旧画面往后退着淡出，新画面从稍远处推近，中间没有突然的跳变。
import * as THREE from 'three';

export const ease = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) ** 3;
const RHO = 1.15, TAU = Math.PI * 2;
const sph = (p, t) => new THREE.Spherical().setFromVector3(p.clone().sub(t));

// 返回 { turn 转角（弧度）, dur 建议时长（毫秒）, at(k, 位置, 目标) }
export function glide(p0, t0, p1, t1) {
  const a = sph(p0, t0), b = sph(p1, t1);
  let dth = (b.theta - a.theta) % TAU; if (dth > Math.PI) dth -= TAU; if (dth < -Math.PI) dth += TAU;
  const dph = b.phi - a.phi, turn = p0.clone().sub(t0).angleTo(p1.clone().sub(t1));
  const u1 = t0.distanceTo(t1), w0 = a.radius * 0.8, w1 = b.radius * 0.8;
  let S, zoom;
  if (u1 < 1e-3 * w0) { const q = Math.log(w1 / w0); S = Math.abs(q) / RHO; zoom = (k) => [k, w0 * Math.exp(q * k)]; } else {
    const r2 = RHO * RHO, b0 = (w1 * w1 - w0 * w0 + r2 * r2 * u1 * u1) / (2 * w0 * r2 * u1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * u1 * u1) / (2 * w1 * r2 * u1);
    const r0 = -Math.asinh(b0), r1 = -Math.asinh(b1); S = (r1 - r0) / RHO;
    zoom = (k) => { const s = RHO * S * k + r0; return [(w0 * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0))) / (r2 * u1), (w0 * Math.cosh(r0)) / Math.cosh(s)]; };
  }
  const s = new THREE.Spherical();
  return {
    turn, dur: Math.min(2100, Math.max(750, S * 580, (turn * 57.3 / 24) * 1000)),
    at(k, pos, tgt) {
      const [u, w] = zoom(k);
      tgt.lerpVectors(t0, t1, k >= 1 ? 1 : u);
      s.set(w / 0.8, a.phi + dph * k, a.theta + dth * k); pos.setFromSpherical(s).add(tgt);
    },
  };
}
