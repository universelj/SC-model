// 小地图（电脑上才有）：俯视的城墙、主路、小区、楼和站点，墙外的芯片和机器，点哪去哪。默认收起，免得挡住模型
import { DISTRICTS, ROADS, RIVER, RING } from '../content/map.js';
import { WALL, TOWN, KINDS, ZONES, MACHINES } from '../content/town.js';

const B = { x0: -127, x1: 127, z0: -118, z1: 182 }, W = 300, H = Math.round((W * (B.z1 - B.z0)) / (B.x1 - B.x0));
const mx = (x) => +(((x - B.x0) / (B.x1 - B.x0)) * W).toFixed(1), mz = (z) => +(((z - B.z0) / (B.z1 - B.z0)) * H).toFixed(1), k = W / (B.x1 - B.x0), sz = (w) => +(w * k).toFixed(1);
export function createMinimap(box, baked, { state, go }) {
  let open = false, eye = null;
  function render() {
    const { did, i, town } = state(); box.classList.toggle('open', open); eye = null;
    if (!open) { box.innerHTML = '<button type="button" data-mini="1" aria-expanded="false">小地图</button>'; return; }
    const E = WALL.gates.map((g) => g.x), area = (x0, z0, x1, z1, c) => `<rect class="${c}" x="${mx(x0)}" y="${mz(z0)}" width="${sz(x1 - x0)}" height="${sz(z1 - z0)}" rx="3"/>`;
    let s = area(-WALL.x, WALL.z0, WALL.x, WALL.z1, 'wall') + area(-TOWN.x, TOWN.z0, TOWN.x, TOWN.z1, 'pave') + `<path class="road" fill="none" d="M${mx(-109)} ${mz(0)}H${mx(E[0])}V${mz(TOWN.road)}H${mx(E[1])}V${mz(0)}H${mx(109)}"/><rect class="river" x="${mx(-WALL.x)}" y="${mz(RIVER.z - RIVER.w / 2)}" width="${sz(WALL.x * 2)}" height="${sz(RIVER.w)}"/><path class="road" fill="none" d="M${mx(E[0])} ${mz(0)}V${mz(RING)}H${mx(E[1])}V${mz(0)}M${mx(0)} ${mz(-31)}V${mz(-54)}M${mx(76)} ${mz(RING)}V${mz(-54)}"/>` + ROADS.map(([x0, z0, x1, z1]) => `<line class="road" x1="${mx(x0)}" y1="${mz(z0)}" x2="${mx(x1)}" y2="${mz(z1)}"/>`).join('');
    let dots = '';
    for (const d of DISTRICTS) {
      const p = d.plot, b = baked.d[d.id];
      s += `<g class="pg${did === d.id ? ' on' : ''}" data-go="${d.id}/${d.stations[0].id}"><rect class="plot" x="${mx(p.x - p.w / 2)}" y="${mz(p.z - p.d / 2)}" width="${sz(p.w)}" height="${sz(p.d)}" rx="3"/>${b.foot.map(([x, z, w, h]) => `<rect class="bld" x="${mx(x / 10)}" y="${mz(z / 10)}" width="${sz(w / 10)}" height="${sz(h / 10)}"/>`).join('')}</g>`;
      if (did === d.id) dots = d.stations.slice(1).map((st) => { const w = b.st[st.index].w, on = st.index === i; return `<circle class="st${on ? ' on' : ''}" data-go="${d.id}/${st.id}" cx="${mx(w[0] / 100)}" cy="${mz(w[2] / 100)}" r="${on ? 5.5 : 4}"><title>${st.name}</title></circle>`; }).join('');
    }
    for (const q of ZONES) s += q.chips.map((c) => `<rect class="chip${town === `chip/${c.id}` ? ' on' : ''}" data-hash="chip/${c.id}" style="--c:${KINDS.find((x) => x.id === q.kind).css}" x="${mx(c.x - 9)}" y="${mz(c.z - 8)}" width="${sz(18)}" height="${sz(16)}" rx="3"><title>${c.name}</title></rect>`).join('');
    for (const m of MACHINES) s += `<g class="pg${town === `machine/${m.id}` ? ' on' : ''}" data-hash="machine/${m.id}">${area(m.x - m.w / 2, m.z - m.d / 2, m.x + m.w / 2, m.z + m.d / 2, 'plot')}<text class="mt" x="${mx(m.x)}" y="${mz(m.z) + 5}">${m.name}</text></g>`;
    // 名字骑在小区的下边框上，不压住里面的楼和站点
    for (const d of DISTRICTS) { const p = d.plot, x = mx(p.x), y = mz(p.z + p.d / 2) + 4; s += `<g class="nm${did === d.id ? ' on' : ''}" data-go="${d.id}/${d.stations[0].id}"><rect x="${x - 17}" y="${y - 8}" width="34" height="17" rx="8.5"/><text x="${x}" y="${y + 5}">${d.short}</text></g>`; }
    box.innerHTML = `<p><span>点哪去哪</span><button type="button" data-mini="1" aria-expanded="true">收起</button></p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="半导体城小地图">${s}${dots}<circle class="eye" r="6" cx="-20" cy="-20"/></svg>`; eye = box.querySelector('.eye');
  }
  box.addEventListener('click', (e) => { if (e.target.closest('[data-mini]')) { open = !open; render(); box.querySelector('button').focus(); return; } const t = e.target.closest('[data-go]'); if (t) { e.stopPropagation(); go(t.dataset.go); } });
  return { render, eye(p) { if (eye) { eye.setAttribute('cx', mx(p.x)); eye.setAttribute('cy', mz(p.z)); } } };
}
