// Reusable 2D SVG plot engine. Framework-free: the Astro island imports the
// typed registry and calls mount(). All math is evaluated live from the same
// functions the Vitest suite verifies.

import type {
  Function2DSpec,
  Lang,
  OverlaySpec,
  CurveSpec,
} from '@/lib/types';
import { linearScale, niceTicks, curvePaths, fmt } from './svg';
import {
  derivative,
  riemannRects,
  taylorCoeffs,
  newton,
} from '@/math/calculus';
import { pick } from '@/i18n';

const NS = 'http://www.w3.org/2000/svg';
const PALETTE = ['#1a6fb0', '#b5451b', '#2e7d4f', '#8a5cd6', '#b08b1a'];
const accentDot = PALETTE[1];

// Slider read-out precision follows the step: integer steps show integers,
// fractional steps show just enough decimals (no 8.0000 noise).
function dispSlider(v: number, step: number): string {
  if (!Number.isFinite(v)) return fmt(v);
  const dec = step >= 1 ? 0 : Math.min(4, Math.max(0, Math.ceil(-Math.log10(step))));
  let s = v.toFixed(dec);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s === '' || s === '-0' ? '0' : s;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  parent?: Element
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (parent) parent.appendChild(e);
  return e;
}

function svgEl(tag: string, attrs: Record<string, string | number> = {}, parent?: Element): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (parent) parent.appendChild(e);
  return e;
}

interface ParamState {
  [key: string]: number;
}

export interface MountOptions {
  animateDefault?: boolean;
}

export class Plot2D {
  private root: HTMLElement;
  private spec: Function2DSpec;
  private lang: Lang;
  private params: ParamState = {};
  private svg!: SVGSVGElement;
  private plotLayer!: SVGGElement;
  private overlayLayer!: SVGGElement;
  private labelLayer!: SVGGElement;
  private readout!: HTMLElement;
  private slidersWrap!: HTMLElement;
  private animId = 0;
  private playing = false;
  private w = 0;
  private h = 0;
  private readonly pad = { l: 46, r: 14, t: 12, b: 30 };

  constructor(root: HTMLElement, spec: Function2DSpec, lang: Lang, opts: MountOptions = {}) {
    this.root = root;
    this.spec = spec;
    this.lang = lang;
    for (const s of spec.sliders ?? []) this.params[s.key] = s.value;
    this.build();
    if (opts.animateDefault) this.start();
  }

  setLang(lang: Lang) {
    this.lang = lang;
    this.build();
  }

  private storageKey() {
    return 'vc2d:' + (this.root.dataset.exp ?? '');
  }

  private persist() {
    try {
      localStorage.setItem(this.storageKey(), JSON.stringify(this.params));
    } catch {
      /* ignore */
    }
  }

  private restore() {
    try {
      const raw = localStorage.getItem(this.storageKey());
      if (raw) Object.assign(this.params, JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }

  private size() {
    const box = this.root.getBoundingClientRect();
    this.w = Math.max(320, Math.round(box.width || 640));
    this.h = Math.max(260, Math.round((box.height || 0) || this.w * 0.52));
  }

  private build() {
    this.restore();
    this.root.classList.add('vc-plot');
    this.root.innerHTML = '';
    this.size();

    const chart = el('div', { class: 'vc-plot__chart' }, this.root);
    this.svg = svgEl('svg', {
      viewBox: `0 0 ${this.w} ${this.h}`,
      width: '100%',
      role: 'img',
    }) as SVGSVGElement;
    this.svg.setAttribute('height', String(this.h));
    chart.appendChild(this.svg);
    this.plotLayer = svgEl('g', { class: 'vc-plot__curves' }, this.svg) as SVGGElement;
    this.overlayLayer = svgEl('g', { class: 'vc-plot__overlay' }, this.svg) as SVGGElement;
    this.labelLayer = svgEl('g', { class: 'vc-plot__labels' }, this.svg) as SVGGElement;

    const panel = el('div', { class: 'vc-plot__panel' }, this.root);
    if ((this.spec.sliders ?? []).length) {
      el('div', { class: 'vc-plot__sect' }, panel).textContent = pick(
        { en: 'Parameters', zh: '参数' },
        this.lang
      );
      this.slidersWrap = el('div', { class: 'vc-plot__sliders' }, panel);
      this.buildSliders();
    }
    this.buildControls(panel);
    el('div', { class: 'vc-plot__sect' }, panel).textContent = pick(
      { en: 'Results', zh: '实时计算' },
      this.lang
    );
    this.readout = el('div', { class: 'vc-plot__readout' }, panel);

    this.render();
    window.addEventListener('resize', this.onResize);
    this.root.addEventListener('pointerdown', (e) => this.onPointerDown(e as PointerEvent));
  }

  private onResize = () => {
    if (!this.root.isConnected) return;
    window.removeEventListener('resize', this.onResize);
    this.build();
  };

  destroy() {
    window.removeEventListener('resize', this.onResize);
    this.stop();
    this.root.innerHTML = '';
    this.root.removeEventListener('pointerdown', () => {});
  }

  private buildSliders() {
    for (const s of this.spec.sliders ?? []) {
      const row = el('div', { class: 'vc-plot__slider' }, this.slidersWrap);
      const lab = el('label', { class: 'vc-plot__slider-label' }, row);
      lab.textContent = pick(s.label, this.lang);
      const val = el('span', { class: 'vc-plot__slider-val' }, lab);
      val.textContent = dispSlider(this.params[s.key], s.step);
      const input = el('input', {
        type: 'range',
        min: s.min,
        max: s.max,
        step: s.step,
        value: this.params[s.key],
        'aria-label': pick(s.label, this.lang),
      }, row) as HTMLInputElement;
      input.addEventListener('input', () => {
        this.params[s.key] = parseFloat(input.value);
        val.textContent = dispSlider(this.params[s.key], s.step);
        this.persist();
        this.render();
      });
    }
  }

  private buildControls(panel: HTMLElement) {
    const animate = this.spec.animate;
    if (!animate) return;
    const bar = el('div', { class: 'vc-plot__controls' }, panel);
    const play = el('button', { class: 'vc-btn', type: 'button' }, bar);
    play.textContent = pick({ en: 'Play', zh: '播放' }, this.lang);
    const reset = el('button', { class: 'vc-btn vc-btn--ghost', type: 'button' }, bar);
    reset.textContent = pick({ en: 'Reset', zh: '重置' }, this.lang);
    play.addEventListener('click', () => (this.playing ? this.stop() : this.start()));
    reset.addEventListener('click', () => {
      this.stop();
      for (const s of this.spec.sliders ?? []) this.params[s.key] = s.value;
      const inps = this.slidersWrap?.querySelectorAll('input[type=range]');
      (this.spec.sliders ?? []).forEach((s, i) => {
        const target = inps?.[i] as HTMLInputElement | undefined;
        if (target) target.value = String(s.value);
      });
      this.persist();
      this.render();
      this.buildSlidersRefresh();
    });
    this.playBtn = play;
  }

  private playBtn?: HTMLButtonElement;

  private buildSlidersRefresh() {
    if (!this.slidersWrap) return;
    this.slidersWrap.innerHTML = '';
    this.buildSliders();
  }

  private start() {
    const a = this.spec.animate;
    if (!a) return;
    this.playing = true;
    if (this.playBtn) this.playBtn.textContent = pick({ en: 'Pause', zh: '暂停' }, this.lang);
    const s = (this.spec.sliders ?? []).find((x) => x.key === a.key);
    if (!s) return;
    const speed = a.speed ?? (s.max - s.min) / 8;
    let last = performance.now();
    const tick = (now: number) => {
      if (!this.playing) return;
      const dt = (now - last) / 1000;
      last = now;
      let v = this.params[a.key] + speed * dt;
      if (v > s.max) v = s.min;
      this.params[a.key] = v;
      const inp = this.slidersWrap?.querySelectorAll('input[type=range]');
      const idx = (this.spec.sliders ?? []).findIndex((x) => x.key === a.key);
      const target = inp?.[idx] as HTMLInputElement | undefined;
      if (target) target.value = String(v);
      const lab = this.slidersWrap?.querySelectorAll('.vc-plot__slider-val')[idx];
      if (lab) lab.textContent = dispSlider(v, s.step);
      this.render();
      this.animId = requestAnimationFrame(tick);
    };
    this.animId = requestAnimationFrame(tick);
  }

  private stop() {
    this.playing = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.animId = 0;
    if (this.playBtn) this.playBtn.textContent = pick({ en: 'Play', zh: '播放' }, this.lang);
  }

  // ---- coordinate helpers ----
  private xs() {
    return linearScale([this.spec.xMin, this.spec.xMax], [this.pad.l, this.w - this.pad.r]);
  }
  private ys() {
    return linearScale([this.spec.yMin, this.spec.yMax], [this.h - this.pad.b, this.pad.t]);
  }

  private render() {
    this.plotLayer.innerHTML = '';
    this.overlayLayer.innerHTML = '';
    this.labelLayer.innerHTML = '';
    this.drawAxes();
    this.drawCurves();
    this.drawOverlays();
    this.drawPoints();
    this.updateReadout();
  }

  private drawAxes() {
    const xs = this.xs();
    const ys = this.ys();
    const axisColor = '#9aa3ad';
    const gridColor = '#eef1f4';
    const xt = niceTicks(this.spec.xMin, this.spec.xMax, 8);
    const yt = niceTicks(this.spec.yMin, this.spec.yMax, 6);
    for (const t of yt) {
      const y = ys(t);
      svgEl('line', { x1: this.pad.l, y1: y, x2: this.w - this.pad.r, y2: y, stroke: gridColor, 'stroke-width': 1 }, this.plotLayer);
      svgEl('text', { x: this.pad.l - 6, y: y + 3, 'text-anchor': 'end', class: 'vc-tick' }, this.plotLayer).textContent = fmt(t, 4);
    }
    for (const t of xt) {
      const x = xs(t);
      svgEl('line', { x1: x, y1: this.pad.t, x2: x, y2: this.h - this.pad.b, stroke: gridColor, 'stroke-width': 1 }, this.plotLayer);
      svgEl('text', { x, y: this.h - this.pad.b + 14, 'text-anchor': 'middle', class: 'vc-tick' }, this.plotLayer).textContent = fmt(t, 4);
    }
    // axes at 0 when visible
    if (this.spec.yMin < 0 && this.spec.yMax > 0)
      svgEl('line', { x1: this.pad.l, y1: ys(0), x2: this.w - this.pad.r, y2: ys(0), stroke: axisColor, 'stroke-width': 1.2 }, this.plotLayer);
    if (this.spec.xMin < 0 && this.spec.xMax > 0)
      svgEl('line', { x1: xs(0), y1: this.pad.t, x2: xs(0), y2: this.h - this.pad.b, stroke: axisColor, 'stroke-width': 1.2 }, this.plotLayer);
  }

  private evalCurve(c: CurveSpec): (x: number) => number {
    return (x: number) => c.fn(x, this.params);
  }

  private drawCurves() {
    const xs = this.xs();
    const ys = this.ys();
    this.spec.curves.forEach((c, i) => {
      const color = c.color ?? PALETTE[i % PALETTE.length];
      const paths = curvePaths(this.evalCurve(c), this.spec.xMin, this.spec.xMax, xs, ys, {
        samples: 500,
      });
      for (const d of paths) {
        svgEl('path', {
          d,
          fill: 'none',
          stroke: color,
          'stroke-width': c.width ?? 2,
          'stroke-dasharray': c.dash ?? '',
          'stroke-linecap': 'round',
        }, this.plotLayer);
      }
      if (c.legend && c.label) {
        const yy = 16 + i * 15;
        svgEl('rect', { x: this.w - this.pad.r - 130, y: yy - 8, width: 10, height: 3, fill: color }, this.labelLayer);
        svgEl('text', { x: this.w - this.pad.r - 116, y: yy - 3, class: 'vc-legend' }, this.labelLayer).textContent =
          pick(c.label, this.lang);
      }
    });
  }

  private pointParam(key: string, fallback: number): number {
    return key in this.params ? this.params[key] : fallback;
  }

  // live slider value wins; otherwise an explicit overlay number; otherwise default
  private numParam(keys: string[], explicit: number | undefined, dflt: number): number {
    for (const k of keys) if (k in this.params) return this.params[k];
    return explicit ?? dflt;
  }

  private drawOverlays() {
    const xs = this.xs();
    const ys = this.ys();
    const overlays = this.spec.overlays ?? [];
    overlays.forEach((ov) => this.applyOverlay(ov, xs, ys));
  }

  private applyOverlay(ov: OverlaySpec, xs: Scale, ys: Scale) {
    const base = this.spec.curves[ov.curveIndex ?? 0];
    if (!base) return;
    const f = this.evalCurve(base);
    const accent = '#b5451b';
    const secondary = '#2e7d4f';

    switch (ov.kind) {
      case 'secant': {
        const a = this.pointParam(ov.fromKey ?? 'a', this.spec.xMin + 0.2 * (this.spec.xMax - this.spec.xMin));
        const b = this.pointParam(ov.toKey ?? 'b', a + 1);
        const y1 = f(a);
        const y2 = f(b);
        if (Number.isFinite(y1) && Number.isFinite(y2) && b !== a) {
          const slope = (y2 - y1) / (b - a);
          const ext = 200;
          svgEl('line', {
            x1: xs(a - ext),
            y1: ys(y1 - slope * ext),
            x2: xs(b + ext),
            y2: ys(y2 + slope * ext),
            stroke: accent,
            'stroke-width': 1.5,
          }, this.overlayLayer);
          this.markPoint(xs(a), ys(y1), accent);
          this.markPoint(xs(b), ys(y2), accent);
        }
        break;
      }
      case 'tangent': {
        const a = this.pointParam(ov.fromKey ?? 'a', 1);
        const y0 = f(a);
        const m = derivative(f, a, { order: 1 });
        if (Number.isFinite(y0) && Number.isFinite(m)) {
          const span = (this.spec.xMax - this.spec.xMin) * 0.28;
          svgEl('line', {
            x1: xs(a - span),
            y1: ys(y0 - m * span),
            x2: xs(a + span),
            y2: ys(y0 + m * span),
            stroke: accent,
            'stroke-width': 1.6,
          }, this.overlayLayer);
          this.markPoint(xs(a), ys(y0), accent);
        }
        break;
      }
      case 'riemann': {
        const a = this.pointParam(ov.fromKey ?? 'a', this.spec.xMin);
        const b = this.pointParam(ov.toKey ?? 'b', this.spec.xMax);
        const n = Math.max(1, Math.round(this.numParam(['n', 'count'], ov.n ?? ov.count, 10)));
        const rects = riemannRects(f, a, b, n, 'mid');
        const y0 = ys(0);
        rects.forEach((r) => {
          const x = xs(r.x0);
          const wpx = xs(r.x0 + r.w) - x;
          const yv = Number.isFinite(r.y) ? r.y : 0;
          svgEl('rect', {
            x,
            y: Math.min(y0, ys(yv)),
            width: Math.abs(wpx),
            height: Math.abs(ys(yv) - y0),
            fill: 'rgba(26,111,176,0.18)',
            stroke: 'rgba(26,111,176,0.55)',
            'stroke-width': 0.6,
          }, this.overlayLayer);
        });
        break;
      }
      case 'area': {
        const a = this.pointParam(ov.fromKey ?? 'a', this.spec.xMin);
        const b = this.pointParam(ov.toKey ?? 'b', this.spec.xMax);
        const h = (b - a) / 200;
        let d = `M ${xs(a)} ${ys(0)}`;
        for (let x = a; x <= b + 1e-9; x += h) {
          const y = f(x);
          d += ` L ${xs(x)} ${ys(Number.isFinite(y) ? y : 0)}`;
        }
        d += ` L ${xs(b)} ${ys(0)} Z`;
        svgEl('path', { d, fill: 'rgba(46,125,79,0.22)', stroke: 'none' }, this.overlayLayer);
        break;
      }
      case 'derivativeCurve': {
        const dfn = (x: number) => derivative(f, x, { order: 1 });
        const paths = curvePaths(dfn, this.spec.xMin, this.spec.xMax, xs, ys, { samples: 400 });
        for (const d of paths)
          svgEl('path', { d, fill: 'none', stroke: secondary, 'stroke-width': 1.8, 'stroke-dasharray': '5 3' }, this.overlayLayer);
        break;
      }
      case 'taylorPoly': {
        const x0 = this.pointParam(ov.fromKey ?? 'a', 0);
        const order = Math.max(0, Math.round(this.numParam(['order', 'count'], ov.count, 3)));
        const coeffs = taylorCoeffs(f, x0, order);
        const tfn = (x: number) => coeffs.reduce((acc, c, k) => acc + c * Math.pow(x - x0, k), 0);
        const paths = curvePaths(tfn, this.spec.xMin, this.spec.xMax, xs, ys, { samples: 300 });
        for (const d of paths)
          svgEl('path', { d, fill: 'none', stroke: accent, 'stroke-width': 1.8 }, this.overlayLayer);
        break;
      }
      case 'newtonSteps': {
        const x0 = this.pointParam(ov.fromKey ?? 'x0', 0.85);
        const count = Math.max(1, Math.round(ov.count ?? ov.n ?? 4));
        const fp = (x: number) => derivative(f, x, { order: 1, h: 1e-6 });
        const { xs: iter } = newton(f, fp, x0, count);
        for (let i = 0; i < Math.min(iter.length - 1, count); i++) {
          const x = iter[i];
          const y = f(x);
          const m = derivative(f, x, { order: 1 });
          if (Number.isFinite(y) && Number.isFinite(m) && m !== 0) {
            svgEl('line', { x1: xs(x), y1: ys(y), x2: xs(iter[i + 1]), y2: ys(0), stroke: accent, 'stroke-width': 1.1, 'stroke-dasharray': '3 3' }, this.overlayLayer);
            this.markPoint(xs(x), ys(y), PALETTE[0]);
            this.markPoint(xs(iter[i + 1]), ys(0), accent);
          }
        }
        break;
      }
      case 'arrow': {
        (this.spec.vectors ?? []).forEach((v) => {
          this.drawArrow(xs(0), ys(0), xs(v.x), ys(v.y), v.color ?? accent);
        });
        break;
      }
    }
  }

  private markPoint(px: number, py: number, color: string) {
    svgEl('circle', { cx: px, cy: py, r: 4, fill: color, stroke: '#fff', 'stroke-width': 1.2 }, this.overlayLayer);
  }

  // Spec-declared annotations: holes (open ring), extrema/inflection/tangent
  // points (labelled dots). Static — live dragging is handled by overlays.
  private drawPoints() {
    const pts = this.spec.points ?? [];
    if (!pts.length) return;
    const xs = this.xs();
    const ys = this.ys();
    const base = this.spec.curves[0];
    for (const pt of pts) {
      let yv = pt.y;
      if (yv === undefined && base) yv = base.fn(pt.x, this.params);
      if (yv === undefined || !Number.isFinite(yv)) continue;
      const cx = xs(pt.x);
      const cy = ys(yv);
      if (cy < this.pad.t - 40 || cy > this.h - this.pad.b + 40) continue;
      svgEl(
        'circle',
        {
          cx,
          cy,
          r: pt.draggable ? 5.5 : 4,
          fill: pt.draggable ? accentDot : '#fff',
          stroke: pt.draggable ? accentDot : PALETTE[0],
          'stroke-width': 2,
        },
        this.labelLayer
      );
      if (pt.label) {
        svgEl('text', { x: cx + 8, y: cy - 8, class: 'vc-pt-label' }, this.labelLayer).textContent = pick(
          pt.label,
          this.lang
        );
      }
    }
  }

  private drawArrow(x1: number, y1: number, x2: number, y2: number, color: string) {
    svgEl('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': 2 }, this.overlayLayer);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const s = 7;
    const p1 = `${x2},${y2}`;
    const p2 = `${x2 - s * Math.cos(ang - 0.4)},${y2 - s * Math.sin(ang - 0.4)}`;
    const p3 = `${x2 - s * Math.cos(ang + 0.4)},${y2 - s * Math.sin(ang + 0.4)}`;
    svgEl('polygon', { points: `${p1} ${p2} ${p3}`, fill: color }, this.overlayLayer);
  }

  private onPointerDown(e: PointerEvent) {
    if (!this.svg) return;
    const rect = this.svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * this.w;
    const plotW = this.w - this.pad.l - this.pad.r;
    const frac = (px - this.pad.l) / plotW;
    const x = this.spec.xMin + frac * (this.spec.xMax - this.spec.xMin);
    const clampX = Math.max(this.spec.xMin, Math.min(this.spec.xMax, x));
    const draggableKeys: string[] = [];
    for (const ov of this.spec.overlays ?? []) {
      if (ov.kind === 'secant' || ov.kind === 'tangent') {
        if (ov.fromKey) draggableKeys.push(ov.fromKey);
        if (ov.toKey) draggableKeys.push(ov.toKey);
      }
    }
    if (!draggableKeys.length) return;
    let best = draggableKeys[0];
    let bestD = Infinity;
    for (const k of draggableKeys) {
      const d = Math.abs((this.params[k] ?? 0) - clampX);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    this.params[best] = clampX;
    const inps = this.slidersWrap?.querySelectorAll('input[type=range]');
    const idx = (this.spec.sliders ?? []).findIndex((s) => s.key === best);
    if (inps && idx >= 0) (inps[idx] as HTMLInputElement).value = String(clampX);
    const labs = this.slidersWrap?.querySelectorAll('.vc-plot__slider-val');
    if (labs && idx >= 0) {
      const sl = (this.spec.sliders ?? [])[idx];
      (labs[idx] as HTMLElement).textContent = sl ? dispSlider(clampX, sl.step) : fmt(clampX);
    }
    this.persist();
    this.render();
    if (e.type !== 'pointerdown') return;
    const move = (ev: PointerEvent) => this.onPointerDown(ev);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  // Readouts supplied by the experiment registry via data attributes.
  private updateReadout() {
    const fn = window.__vcReadout?.[this.root.dataset.exp ?? ''];
    if (typeof fn !== 'function') {
      this.readout.innerHTML = '';
      el('p', { class: 'vc-readout__hint' }, this.readout).textContent = this.spec.sliders?.length
        ? pick({ en: 'Move a slider to update the values.', zh: '调节滑块以更新数值。' }, this.lang)
        : '';
      return;
    }
    const rows = fn(this.params, this.lang);
    this.readout.innerHTML = '';
    for (const r of rows) {
      const line = el('div', { class: 'vc-readout__row' }, this.readout);
      el('span', { class: 'vc-readout__k' }, line).textContent = r.label;
      el('span', { class: 'vc-readout__v' }, line).textContent = r.value;
    }
  }
}

type Scale = ReturnType<typeof linearScale>;

declare global {
  interface Window {
    __vcReadout?: Record<
      string,
      (params: Record<string, number>, lang: Lang) => { label: string; value: string }[]
    >;
  }
}

export function mountPlot2D(
  root: HTMLElement,
  spec: Function2DSpec,
  lang: Lang,
  opts: MountOptions = {}
): Plot2D {
  return new Plot2D(root, spec, lang, opts);
}
