// Three.js surface renderer. Loaded via dynamic import so the 3D dependency is
// code-split and only shipped for experiments that actually request a surface.

import type { Surface3DSpec, Lang, SliderSpec } from '@/lib/types';
import { pick } from '@/i18n';
import { fmt } from './svg';

export async function mountSurface3D(root: HTMLElement, spec: Surface3DSpec, lang: Lang): Promise<void> {
  root.classList.add('vc-plot', 'vc-plot--3d');
  const hint = document.createElement('div');
  hint.className = 'vc-plot__loading';
  hint.textContent = pick({ en: 'Loading 3D…', zh: '正在加载三维场景…' }, lang);
  root.appendChild(hint);

  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');

  hint.remove();
  const box = root.getBoundingClientRect();
  const w = Math.max(320, Math.round(box.width || 640));
  const h = Math.round(w * 0.62);

  const params: Record<string, number> = {};
  for (const s of spec.sliders ?? []) params[s.key] = s.value;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  const cx = (spec.xMin + spec.xMax) / 2;
  const cy = (spec.yMin + spec.yMax) / 2;
  camera.position.set(cx + 3.2, cy - 3.4, 3.0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(w, h);
  const holder = document.createElement('div');
  holder.className = 'vc-plot__chart';
  holder.appendChild(renderer.domElement);
  root.appendChild(holder);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const dir = new THREE.DirectionalLight(0xffffff, 0.7);
  dir.position.set(5, 6, 8);
  scene.add(dir);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(cx, cy, 0);
  controls.enableDamping = true;

  let mesh: import('three').Mesh | null = null;
  const res = spec.resolution ?? 60;
  let zLo = spec.zMin ?? 0;
  let zHi = spec.zMax ?? 1;

  function buildMesh() {
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as import('three').Material).dispose();
    }
    // two passes: find z-range if not fixed, then color
    const zs: number[] = [];
    for (let i = 0; i <= res; i++)
      for (let j = 0; j <= res; j++) {
        const x = spec.xMin + ((spec.xMax - spec.xMin) * i) / res;
        const y = spec.yMin + ((spec.yMax - spec.yMin) * j) / res;
        const z = spec.z(x, y, params);
        zs.push(Number.isFinite(z) ? z : 0);
      }
    if (spec.zMin === undefined || spec.zMax === undefined) {
      zLo = Math.min(...zs);
      zHi = Math.max(...zs);
    }
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array((res + 1) * (res + 1) * 3);
    const colors = new Float32Array((res + 1) * (res + 1) * 3);
    const c1 = new THREE.Color(0x1a6fb0);
    const c2 = new THREE.Color(0xb5451b);
    let p = 0;
    for (let i = 0; i <= res; i++)
      for (let j = 0; j <= res; j++) {
        const x = spec.xMin + ((spec.xMax - spec.xMin) * i) / res;
        const y = spec.yMin + ((spec.yMax - spec.yMin) * j) / res;
        const z = zs[p];
        positions[p * 3] = x;
        positions[p * 3 + 1] = y;
        positions[p * 3 + 2] = z;
        const t = zHi > zLo ? (z - zLo) / (zHi - zLo) : 0.5;
        const col = c1.clone().lerp(c2, t);
        colors[p * 3] = col.r;
        colors[p * 3 + 1] = col.g;
        colors[p * 3 + 2] = col.b;
        p++;
      }
    const idx: number[] = [];
    for (let i = 0; i < res; i++)
      for (let j = 0; j < res; j++) {
        const a = i * (res + 1) + j;
        const b = a + 1;
        const c = a + (res + 1);
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.75,
      metalness: 0.0,
      wireframe: false,
    });
    mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    const grid = new THREE.GridHelper(Math.max(spec.xMax - spec.xMin, spec.yMax - spec.yMin), 10, 0xcccccc, 0xeeeeee);
    grid.position.set(cx, cy, zLo);
    scene.add(grid);
  }
  buildMesh();

  const panel = document.createElement('div');
  panel.className = 'vc-plot__panel';
  if (spec.sliders?.length) {
    const sect = document.createElement('div');
    sect.className = 'vc-plot__sect';
    sect.textContent = pick({ en: 'Parameters', zh: '参数' }, lang);
    panel.appendChild(sect);
    const wrap = document.createElement('div');
    wrap.className = 'vc-plot__sliders';
    panel.appendChild(wrap);
    spec.sliders.forEach((s: SliderSpec) => {
      const row = document.createElement('div');
      row.className = 'vc-plot__slider';
      const lab = document.createElement('label');
      lab.className = 'vc-plot__slider-label';
      lab.textContent = pick(s.label, lang);
      const val = document.createElement('span');
      val.className = 'vc-plot__slider-val';
      val.textContent = fmt(params[s.key]);
      lab.appendChild(val);
      row.appendChild(lab);
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(s.min);
      input.max = String(s.max);
      input.step = String(s.step);
      input.value = String(s.value);
      input.setAttribute('aria-label', pick(s.label, lang));
      input.addEventListener('input', () => {
        params[s.key] = parseFloat(input.value);
        val.textContent = fmt(params[s.key]);
        buildMesh();
      });
      row.appendChild(input);
      wrap.appendChild(row);
    });
  }
  const tip = document.createElement('div');
  tip.className = 'vc-plot__hint';
  tip.textContent = pick({ en: 'Drag to orbit · scroll to zoom', zh: '拖动旋转 · 滚轮缩放' }, lang);
  panel.appendChild(tip);
  root.appendChild(panel);

  const loop = () => {
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  loop();

  const onResize = () => {
    const nb = root.getBoundingClientRect();
    const nw = Math.max(320, Math.round(nb.width || w));
    const nh = Math.round(nw * 0.62);
    renderer.setSize(nw, nh);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', onResize);
}
