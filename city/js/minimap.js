// 小地图：真实俯视布局（主路、小区、建筑轮廓、站点），可收起
import * as THREE from 'three';

export function createMinimap(mini, { D, ORDER, ROADS, SHORT, isMobile, state, go }) {
  const B = { x0: -124, x1: 124, z0: -72, z1: 97 };
  const MW = 240, MH = Math.round((MW * (B.z1 - B.z0)) / (B.x1 - B.x0));
  const mx = (x) => (((x - B.x0) / (B.x1 - B.x0)) * MW).toFixed(1), mz = (z) => (((z - B.z0) / (B.z1 - B.z0)) * MH).toFixed(1);
  const sx = (w) => ((w / (B.x1 - B.x0)) * MW).toFixed(1), sz = (d) => ((d / (B.z1 - B.z0)) * MH).toFixed(1);
  // 每个小区取较大的建筑块，画成小方块轮廓
  const FOOT = {};
  {
    const box = new THREE.Box3(), sz3 = new THREE.Vector3();
    for (const id of ORDER) {
      const list = [];
      D[id].group.traverseVisible((o) => {
        if (!o.isMesh || o.isInstancedMesh) return;
        box.setFromObject(o); box.getSize(sz3);
        if (sz3.y < 0.6 || sz3.x * sz3.z < 2.5 || sz3.x > 60 || sz3.z > 60) return;
        list.push([box.min.x, box.min.z, sz3.x, sz3.z, sz3.x * sz3.z]);
      });
      list.sort((a, b) => b[4] - a[4]);
      FOOT[id] = list.slice(0, 70);
    }
  }
  // 默认收起，免得挡住模型
  let userOpen = null;
  function renderMini() {
    const { cur, idx } = state(), miniOpen = userOpen ?? false;
    if (!miniOpen) { mini.classList.add('closed'); mini.innerHTML = `<button class="mtoggle" id="miniT" aria-label="打开小地图">地图</button>`; return; }
    mini.classList.remove('closed');
    let svg = `<div class="cap"><span>小地图 · 点哪去哪</span><button class="mtoggle" id="miniT" aria-label="收起小地图">收起</button></div><svg viewBox="0 0 ${MW} ${MH}" role="img" aria-label="半导体城小地图">`;
    for (const r of ROADS) {
      const [x0, z0, x1, z1] = r;
      svg += `<line class="road" x1="${mx(x0)}" y1="${mz(z0)}" x2="${mx(x1)}" y2="${mz(z1)}"/>`;
    }
    svg += `<line class="road" x1="${mx(-115)}" y1="${mz(0)}" x2="${mx(115)}" y2="${mz(0)}" opacity=".5"/>`;
    for (const id of ORDER) {
      const p = D[id].info.plot, on = cur === id;
      svg += `<g class="pg${on ? ' on' : ''}" data-d="${id}"><rect class="plot" x="${mx(p.x - p.w / 2)}" y="${mz(p.z - p.d / 2)}" width="${sx(p.w)}" height="${sz(p.d)}" rx="2"/>`;
      for (const [x, z, w, d] of FOOT[id]) svg += `<rect class="bld" x="${mx(x)}" y="${mz(z)}" width="${sx(w)}" height="${sz(d)}"/>`;
      svg += `<text class="ptxt" x="${mx(p.x)}" y="${(+mz(p.z + p.d / 2)) - 3}" text-anchor="middle">${SHORT[id]}</text></g>`;
    }
    if (cur) for (const s of D[cur].stations) {
      if (s.index === 0) continue;
      svg += `<circle class="st${s.index === idx ? ' on' : ''}" data-d="${cur}" data-i="${s.index}" cx="${mx(s.world.x)}" cy="${mz(s.world.z)}" r="${s.index === idx ? 3.6 : 2.6}"/>`;
    }
    svg += `<circle class="eye" id="eye" r="5" cx="-20" cy="-20"/></svg>`;
    mini.innerHTML = svg;
  }
  mini.addEventListener('click', (e) => {
    if (e.target.closest('#miniT')) { userOpen = mini.classList.contains('closed'); renderMini(); return; }
    const t = e.target.closest('[data-d]'); if (!t) return;
    go(t.dataset.d, t.dataset.i ? +t.dataset.i : 0);
  });
  let eyeT = 0;
  function updateEye(now, target) {
    if (now - eyeT < 200) return; eyeT = now;
    const e = document.getElementById('eye'); if (!e) return;
    e.setAttribute('cx', mx(target.x)); e.setAttribute('cy', mz(target.z));
  }
  return { render: renderMini, eye: updateEye, close: () => { userOpen = false; } }; // close：手机换站时收起，免得挡模型
}
