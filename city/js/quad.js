// 铺满画布的一张面，用来做整屏效果
import * as THREE from 'three';
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.PlaneGeometry(2, 2);
export class FullScreenQuad {
  constructor(material) { this.mesh = new THREE.Mesh(geo, material); this.mesh.frustumCulled = false; }
  get material() { return this.mesh.material; }
  render(r) { r.render(this.mesh, cam); }
}
