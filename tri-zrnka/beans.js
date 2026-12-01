// Three procedurally modelled 3D coffee beans; they turn with the pointer and the scroll
// Classic script with dynamic import, so the page also works when opened from disk
(async () => {
const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');

const box = document.querySelector('.beans');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
box.append(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
camera.position.z = 8;
scene.add(new THREE.HemisphereLight(0xffe2c4, 0x140a05, 0.9));
const key = new THREE.DirectionalLight(0xffd2a0, 3.2);
key.position.set(-3, 4, 4);
const rim = new THREE.DirectionalLight(0xffb27a, 1.8);
rim.position.set(4, -1, -2);
scene.add(key, rim);

// Cheap layered noise for the wrinkled roasted surface
const noise = (x, y, z) =>
  Math.sin(x * 9 + Math.sin(y * 7)) * Math.sin(y * 11 + Math.sin(z * 8)) * Math.sin(z * 10 + Math.sin(x * 6));

function beanGeometry(seed) {
  const geo = new THREE.SphereGeometry(1, 320, 240);
  const pos = geo.attributes.position;
  const colors = [];
  const base = new THREE.Color(0x2e160a);
  const oily = new THREE.Color(0x4a2412);
  const dark = new THREE.Color(0x120804);
  const inner = new THREE.Color(0xa0683c);
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const line = 0.17 * Math.sin(v.y * Math.PI) * (1 - Math.abs(v.y) * 0.3);
    const d = v.x - line;
    const front = THREE.MathUtils.smoothstep(v.z, 0, 0.4);
    const crease = front * Math.exp(-((d / 0.095) ** 2)) * (1 - v.y ** 8);
    const lip = front * Math.exp(-(((Math.abs(d) - 0.13) / 0.06) ** 2));
    const n = noise(v.x + seed, v.y, v.z);
    c.copy(base).lerp(oily, 0.5 + 0.5 * noise(v.z, v.x + seed, v.y * 0.6));
    c.lerp(dark, Math.min(1, crease * 1.2));
    c.lerp(inner, front * Math.exp(-(((d - 0.03) / 0.03) ** 2)) * 0.1);
    colors.push(c.r, c.g, c.b);
    // Flatter on the creased side, domed on the back
    const depth = v.z > 0 ? 0.42 : 0.56;
    pos.setXYZ(i,
      v.x * 0.74 * (1 + n * 0.008),
      v.y * (1 + n * 0.008),
      v.z * depth * (1 + n * 0.022) - crease * 0.18 + lip * 0.035);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Grainy bump so the surface reads as roasted, not as smooth clay
const grain = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
const ctx = grain.getContext('2d');
for (let x = 0; x < 256; x += 2) {
  for (let y = 0; y < 256; y += 2) {
    const g = 90 + Math.random() * 80;
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(x, y, 2, 2);
  }
}
const material = new THREE.MeshPhysicalMaterial({
  vertexColors: true, roughness: 0.58, clearcoat: 0.18, clearcoatRoughness: 0.45,
  bumpMap: new THREE.CanvasTexture(grain), bumpScale: 1.2,
});
const beans = [
  { p: [-0.7, 0.55, 0.2], r: [0.15, 0.3, 0.5], s: 1.25 },
  { p: [1.25, -0.1, -0.8], r: [-0.3, -0.5, -0.7], s: 1.1 },
  { p: [-0.1, -1.45, 0.9], r: [0.4, 0.1, -1.3], s: 0.7 },
].map((o, i) => {
  const mesh = new THREE.Mesh(beanGeometry(i * 1.7), material);
  mesh.position.set(...o.p);
  mesh.scale.setScalar(o.s);
  mesh.userData = o;
  scene.add(mesh);
  return mesh;
});

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointer = { x: 0, y: 0, active: false };
const hero = document.querySelector('.hero');
hero.addEventListener('pointermove', (e) => {
  Object.assign(pointer, { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5, active: true });
});
hero.addEventListener('pointerleave', () => Object.assign(pointer, { x: 0, y: 0, active: false }));

new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = box;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.position.z = Math.max(8, 7.4 / camera.aspect);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}).observe(box);

let t = 0;
const turn = { x: 0, y: 0 };
function frame() {
  // Idle drift pauses while the visitor is steering
  if (!pointer.active) t += 0.008;
  turn.x += (pointer.y - turn.x) * 0.06;
  turn.y += (pointer.x - turn.y) * 0.06;
  const scroll = Math.min(scrollY / innerHeight, 1);
  beans.forEach((mesh, i) => {
    const { p, r } = mesh.userData;
    mesh.rotation.set(r[0] + turn.x * 1.2 + scroll * (i + 1), r[1] + turn.y * 1.6 + Math.sin(t + i * 2) * 0.25, r[2] + scroll * (i - 1));
    mesh.position.set(p[0] * (1 + scroll * 0.9), p[1] + Math.sin(t * 1.3 + i * 2) * 0.1 + scroll * (i === 2 ? -1.2 : 1), p[2]);
  });
  renderer.render(scene, camera);
}

if (!still) {
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null)).observe(hero);
} else {
  beans.forEach((mesh) => mesh.rotation.set(...mesh.userData.r));
  renderer.render(scene, camera);
}
})();
