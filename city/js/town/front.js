// 走到一颗芯片跟前：看到的就是首页台座上的那一颗，一模一样，只是单独拿出来，好让周围虚化。头顶一块小牌子，提示点一下能拆开。
// 镜头停稳以后，这里什么都不会自己变；人再点一下，才换成拆解台（chips/stage.js）
import * as THREE from 'three';
import { stand } from './index.js';
import { solid } from './solid.js';

const deg = THREE.MathUtils.degToRad, [AZ, EL] = [deg(-28), deg(33)], DIR = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL)), NS = 'http://www.w3.org/2000/svg', p = new THREE.Vector3();
const eight = ({ min, max }) => [0, 1, 2, 3, 4, 5, 6, 7].map((j) => new THREE.Vector3(j & 1 ? max.x : min.x, j & 2 ? max.y : min.y, j & 4 ? max.z : min.z));

/* host 放牌子的那一层；part() 点了牌子；room() 牌子能放的范围 */
export function createFront(place, color, { host, part, room }) {
  const raw = stand(place, color); raw.updateMatrixWorld(true); const base = new THREE.Box3(), body = new THREE.Box3(); for (const o of raw.children) (o === raw.userData.chip ? body : base).expandByObject(o, true);
  const group = solid(raw), list = [...group.children], sets = [eight(body), eight(base)], pts = sets.flat(), top = new THREE.Vector3((body.min.x + body.max.x) / 2, body.max.y, (body.min.z + body.max.z) / 2);
  const layer = document.createElement('div'), svg = document.createElementNS(NS, 'svg'), line = document.createElementNS(NS, 'path'), cue = document.createElement('button'); let w = 0, h = 0;
  layer.className = 'calls front'; svg.setAttribute('aria-hidden', 'true'); cue.type = 'button'; cue.className = 'call cue'; cue.tabIndex = -1; cue.textContent = '点一下芯片，拆开看'; cue.addEventListener('click', part); svg.append(line); layer.append(svg, cue); host.after(layer);
  return {
    id: place.id, group, list, view: () => ({ pts, sets, c: new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3()), dir: DIR }),
    hit: (ray) => (ray.intersectObjects(list, false).length ? 1 : -1),
    tags(camera, W, H) {
      w ||= cue.offsetWidth; h ||= cue.offsetHeight; const f = room(); let x0 = Infinity, x1 = -Infinity, y = Infinity; for (const q of sets[0]) { p.copy(q).project(camera); const X = ((p.x + 1) * W) / 2; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y = Math.min(y, ((1 - p.y) * H) / 2); }
      p.copy(top).project(camera); const cx = Math.max(f.x0 + w / 2, Math.min(f.full - w / 2, (x0 + x1) / 2)), t = Math.max(f.y0, y - h - 12); cue.style.transform = `translate(${Math.round(cx - w / 2)}px, ${Math.round(t)}px)`; line.setAttribute('d', `M${cx} ${t + h}L${((p.x + 1) * W) / 2} ${((1 - p.y) * H) / 2}`);
    },
    show(yes) { group.visible = yes; layer.hidden = !yes; }, mute() { layer.remove(); }, drop() { layer.remove(); for (const o of list) o.geometry.dispose(); },
  };
}
