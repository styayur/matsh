// Parametric, polar, sequence/series and vector/direction-field renderers.
// Shares the pure SVG helpers with Plot2D; all functions come from the tested
// math layer, so curves reflect real models rather than decoration.

import type { ParametricSpec, PolarSpec, SequenceSpec, VectorFieldSpec, Lang, SliderSpec } from '@/lib/types';
import { linearScale, niceTicks, fmt, type Scale } from './svg';
import { pick } from '@/i18n';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag: string, attrs: Record<string, string | number> = {}, p?: Element) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  p && p.appendChild(e);
  return e;
};
const el = (tag: string, attrs: Record<string, string | number> = {}, p?: Element) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  p && p.appendChild(e);
  return e;
};

interface MiscState {
  params: Record<string, number>;
}

function buildSliders(wrap: HTMLElement, sliders: SliderSpec[], lang: Lang, state: MiscState, onRender: () => void) {
  state.params = {};
  for (const s of sliders) state.params[s.key] = s.value;
  sliders.forEach((s) => {
    const row = el('div', { class: 'vc-plot__slider' }, wrap);
    const lab = el('label', { class: 'vc-plot__slider-label' }, row);
    lab.textContent = pick(s.label, lang);
    const val = el('span', { class: 'vc-plot__slider-val' }, lab);
    val.textContent = fmt(state.params[s.key]);
    const input = el('input', { type: 'range', min: s.min, max: s.max, step: s.step, value: s.value, 'aria-label': pick(s.label, lang) }, row) as HTMLInputElement;
    input.addEventListener('input', () => {
      state.params[s.key] = parseFloat(input.value);
      val.textContent = fmt(state.params[s.key]);
      onRender();
    });
  });
}

// Live Results panel — mirrors Plot2D.updateReadout so every viz kind, not just
// function2d, surfaces the numbers its experiment declares.
function buildReadout(panel: HTMLElement, root: HTMLElement, lang: Lang, state: MiscState): () => void {
  const id = root.dataset.exp ?? '';
  const fn = window.__vcReadout?.[id];
  if (typeof fn !== 'function') return () => {};
  el('div', { class: 'vc-plot__sect' }, panel).textContent = pick({ en: 'Results', zh: '实时计算' }, lang);
  const box = el('div', { class: 'vc-plot__readout' }, panel);
  return () => {
    box.innerHTML = '';
    for (const r of fn(state.params, lang)) {
      const line = el('div', { class: 'vc-readout__row' }, box);
      el('span', { class: 'vc-readout__k' }, line).textContent = r.label;
      el('span', { class: 'vc-readout__v' }, line).textContent = r.value;
    }
  };
}

// Sample y=f(x) across the plot box into a discontinuity-aware path, shared by
// the vector-field solution curves.
function samplePath(fn: (x: number) => number, xMin: number, xMax: number, xs: Scale, ys: Scale, samples = 300): string {
  let d = '';
  let pen = false;
  let prevPy: number | null = null;
  const h = (xMax - xMin) / samples;
  for (let i = 0; i <= samples; i++) {
    const x = xMin + i * h;
    const y = fn(x);
    if (!Number.isFinite(y)) {
      pen = false;
      prevPy = null;
      continue;
    }
    const py = ys(y);
    if (prevPy !== null && Math.abs(py - prevPy) > Math.abs(ys.range[1] - ys.range[0]) * 0.75) pen = false;
    d += `${pen ? 'L' : 'M'}${xs(x).toFixed(2)} ${py.toFixed(2)} `;
    pen = true;
    prevPy = py;
  }
  return d;
}

function frame(svg: SVGSVGElement, w: number, h: number, pad: number, xLo: number, xHi: number, yLo: number, yHi: number) {
  const xs = linearScale([xLo, xHi], [pad, w - pad]);
  const ys = linearScale([yLo, yHi], [h - pad, pad]);
  svgEl('g', {}, svg);
  for (const t of niceTicks(xLo, xHi, 6)) {
    svgEl('line', { x1: xs(t), y1: pad, x2: xs(t), y2: h - pad, stroke: '#eef1f4' }, svg);
    svgEl('text', { x: xs(t), y: h - pad + 12, 'text-anchor': 'middle', class: 'vc-tick' }, svg).textContent = fmt(t, 3);
  }
  for (const t of niceTicks(yLo, yHi, 5)) {
    svgEl('line', { x1: pad, y1: ys(t), x2: w - pad, y2: ys(t), stroke: '#eef1f4' }, svg);
    svgEl('text', { x: pad - 5, y: ys(t) + 3, 'text-anchor': 'end', class: 'vc-tick' }, svg).textContent = fmt(t, 3);
  }
  svgEl('line', { x1: pad, y1: ys(0), x2: w - pad, y2: ys(0), stroke: 'var(--figure-axis)' }, svg);
  svgEl('line', { x1: xs(0), y1: pad, x2: xs(0), y2: h - pad, stroke: 'var(--figure-axis)' }, svg);
  return { xs, ys };
}

function sizeBox(root: HTMLElement) {
  const w = Math.max(320, Math.round(root.getBoundingClientRect().width || 640));
  return { w, h: Math.round(w * 0.62) };
}

export function mountParametric(root: HTMLElement, spec: ParametricSpec, lang: Lang) {
  const state: MiscState = { params: {} };
  root.classList.add('vc-plot');
  const chart = el('div', { class: 'vc-plot__chart' }, root);
  const panel = el('div', { class: 'vc-plot__panel' }, root);
  const { w, h } = sizeBox(root);
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%', height: h }, chart);
  let updateReadout = () => {};
  const render = () => {
    svg.innerHTML = '';
    frame(svg as SVGSVGElement, w, h, 40, spec.xMin, spec.xMax, spec.yMin, spec.yMax);
    const xs = linearScale([spec.xMin, spec.xMax], [40, w - 40]);
    const ys = linearScale([spec.yMin, spec.yMax], [h - 40, 40]);
    const N = 600;
    let d = '';
    let pen = false;
    for (let i = 0; i <= N; i++) {
      const t = spec.tMin + ((spec.tMax - spec.tMin) * i) / N;
      const x = spec.x(t, state.params);
      const y = spec.y(t, state.params);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${xs(x).toFixed(2)} ${ys(y).toFixed(2)} `;
      pen = true;
    }
    svgEl('path', { d, fill: 'none', stroke: spec.color ?? '#1a6fb0', 'stroke-width': 2 }, svg);
    updateReadout();
  };
  if (spec.sliders?.length) {
    el('div', { class: 'vc-plot__sect' }, panel).textContent = pick({ en: 'Parameters', zh: '参数' }, lang);
    buildSliders(el('div', { class: 'vc-plot__sliders' }, panel), spec.sliders, lang, state, render);
  }
  updateReadout = buildReadout(panel, root, lang, state);
  render();
}

export function mountPolar(root: HTMLElement, spec: PolarSpec, lang: Lang) {
  const state: MiscState = { params: {} };
  root.classList.add('vc-plot');
  const chart = el('div', { class: 'vc-plot__chart' }, root);
  const panel = el('div', { class: 'vc-plot__panel' }, root);
  const { w, h } = sizeBox(root);
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%', height: h }, chart);
  let updateReadout = () => {};
  const render = () => {
    svg.innerHTML = '';
    frame(svg as SVGSVGElement, w, h, 40, -spec.span, spec.span, -spec.span, spec.span);
    const xs = linearScale([-spec.span, spec.span], [40, w - 40]);
    const ys = linearScale([-spec.span, spec.span], [h - 40, 40]);
    const N = 900;
    let d = '';
    let pen = false;
    let prev: number | null = null;
    for (let i = 0; i <= N; i++) {
      const th = spec.thetaMin + ((spec.thetaMax - spec.thetaMin) * i) / N;
      const r = spec.r(th, state.params);
      if (!Number.isFinite(r) || Math.abs(r) > spec.span * 1.5) {
        pen = false;
        prev = null;
        continue;
      }
      if (prev !== null && Math.abs(r - prev) > spec.span) pen = false;
      const x = r * Math.cos(th);
      const y = r * Math.sin(th);
      d += `${pen ? 'L' : 'M'}${xs(x).toFixed(2)} ${ys(y).toFixed(2)} `;
      pen = true;
      prev = r;
    }
    svgEl('path', { d, fill: 'none', stroke: spec.color ?? '#8a5cd6', 'stroke-width': 2 }, svg);
    updateReadout();
  };
  if (spec.sliders?.length) {
    el('div', { class: 'vc-plot__sect' }, panel).textContent = pick({ en: 'Parameters', zh: '参数' }, lang);
    buildSliders(el('div', { class: 'vc-plot__sliders' }, panel), spec.sliders, lang, state, render);
  }
  updateReadout = buildReadout(panel, root, lang, state);
  render();
}

export function mountSequence(root: HTMLElement, spec: SequenceSpec, lang: Lang) {
  const state: MiscState = { params: {} };
  root.classList.add('vc-plot');
  const chart = el('div', { class: 'vc-plot__chart' }, root);
  const panel = el('div', { class: 'vc-plot__panel' }, root);
  const { w, h } = sizeBox(root);
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%', height: h }, chart);
  let updateReadout = () => {};
  const render = () => {
    svg.innerHTML = '';
    const nMin = spec.nMin ?? 1;
    const xs = linearScale([nMin - 0.5, spec.nMax + 0.5], [40, w - 40]);
    const ys = linearScale([spec.yMin, spec.yMax], [h - 40, 40]);
    for (const t of niceTicks(spec.yMin, spec.yMax, 5))
      svgEl('line', { x1: 40, y1: ys(t), x2: w - 40, y2: ys(t), stroke: '#eef1f4' }, svg);
    if (spec.limit !== undefined) {
      svgEl('line', { x1: 40, y1: ys(spec.limit), x2: w - 40, y2: ys(spec.limit), stroke: '#b5451b', 'stroke-dasharray': '5 4' }, svg);
      svgEl('text', { x: w - 42, y: ys(spec.limit) - 5, 'text-anchor': 'end', class: 'vc-legend' }, svg).textContent =
        pick({ en: 'limit', zh: '极限' }, lang);
    }
    let acc = 0;
    for (let n = nMin; n <= spec.nMax; n++) {
      let v = spec.term(n, state.params);
      if (spec.partial) {
        acc += v;
        v = acc;
      }
      if (!Number.isFinite(v)) continue;
      const cx = xs(n);
      svgEl('circle', { cx, cy: ys(v), r: 3.2, fill: spec.color ?? '#1a6fb0' }, svg);
      if (spec.partial)
        svgEl('line', { x1: cx, y1: ys(0), x2: cx, y2: ys(v), stroke: 'rgba(26,111,176,0.35)' }, svg);
    }
    updateReadout();
  };
  if (spec.sliders?.length) {
    el('div', { class: 'vc-plot__sect' }, panel).textContent = pick({ en: 'Parameters', zh: '参数' }, lang);
    buildSliders(el('div', { class: 'vc-plot__sliders' }, panel), spec.sliders, lang, state, render);
  }
  updateReadout = buildReadout(panel, root, lang, state);
  render();
}

export function mountField(root: HTMLElement, spec: VectorFieldSpec, lang: Lang) {
  const state: MiscState = { params: {} };
  root.classList.add('vc-plot');
  const chart = el('div', { class: 'vc-plot__chart' }, root);
  const panel = el('div', { class: 'vc-plot__panel' }, root);
  const { w, h } = sizeBox(root);
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%', height: h }, chart);
  let updateReadout = () => {};
  const render = () => {
    svg.innerHTML = '';
    const pad = 34;
    frame(svg as SVGSVGElement, w, h, pad, spec.xMin, spec.xMax, spec.yMin, spec.yMax);
    const xs = linearScale([spec.xMin, spec.xMax], [pad, w - pad]);
    const ys = linearScale([spec.yMin, spec.yMax], [h - pad, pad]);
    const g = spec.grid ?? 16;
    for (let i = 0; i <= g; i++) {
      for (let j = 0; j <= g; j++) {
        const x = spec.xMin + ((spec.xMax - spec.xMin) * i) / g;
        const y = spec.yMin + ((spec.yMax - spec.yMin) * j) / g;
        if (spec.field) {
          const [P, Q] = spec.field(x, y, state.params);
          if (!Number.isFinite(P) || !Number.isFinite(Q)) continue;
          const len = Math.hypot(P, Q) || 1;
          const norm = Math.min(1, len) * (24 / g) * 2;
          const ex = xs(x) + (P / len) * norm;
          const ey = ys(y) - (Q / len) * norm;
          svgEl('line', { x1: xs(x), y1: ys(y), x2: ex, y2: ey, stroke: '#1a6fb0', 'stroke-width': 1.3, 'marker-end': 'url(#vc-arrow)' }, svg);
        } else if (spec.scalar) {
          const s = spec.scalar(x, y, state.params);
          if (!Number.isFinite(s)) continue;
          const a = Math.atan(s);
          const dl = 12;
          svgEl('line', { x1: xs(x) - dl * Math.cos(a), y1: ys(y) + dl * Math.sin(a), x2: xs(x) + dl * Math.cos(a), y2: ys(y) - dl * Math.sin(a), stroke: '#2e7d4f', 'stroke-width': 1.3 }, svg);
        }
      }
    }
    // overlaid solution / integral curves
    for (const c of spec.curves ?? []) {
      const d = samplePath((x) => c.fn(x, state.params), spec.xMin, spec.xMax, xs, ys);
      if (!d) continue;
      svgEl('path', { d, fill: 'none', stroke: c.color ?? '#2e7d4f', 'stroke-width': c.width ?? 2.4, 'stroke-dasharray': c.dash ?? '' }, svg);
    }
    const defs = svgEl('defs', {}, svg);
    const m = svgEl('marker', { id: 'vc-arrow', markerWidth: 6, markerHeight: 6, refX: 4, refY: 3, orient: 'auto' }, defs);
    svgEl('path', { d: 'M0 0 L6 3 L0 6 Z', fill: '#1a6fb0' }, m);
    updateReadout();
  };
  if (spec.sliders?.length) {
    el('div', { class: 'vc-plot__sect' }, panel).textContent = pick({ en: 'Parameters', zh: '参数' }, lang);
    buildSliders(el('div', { class: 'vc-plot__sliders' }, panel), spec.sliders, lang, state, render);
  }
  updateReadout = buildReadout(panel, root, lang, state);
  render();
}
