// Client entry point: mounts the right engine per experiment element. Astro
// bundles this; it reads the language baked into the page (data-lang) so a
// rebuild-per-locale is unnecessary for correctness and params persist.

import { EXPERIMENTS } from '@/data/experiments';
import type { Experiment, Lang, ReadoutRow } from '@/lib/types';
import { mountPlot2D } from './plot2d';
import { mountParametric, mountPolar, mountSequence, mountField } from './plotmisc';

const BY_ID: Record<string, Experiment> = Object.fromEntries(EXPERIMENTS.map((e) => [e.id, e]));

function readoutBridge() {
  window.__vcReadout = window.__vcReadout || {};
  for (const e of EXPERIMENTS) {
    if (e.readout) {
      window.__vcReadout[e.id] = (p: Record<string, number>, lang: Lang): ReadoutRow[] => e.readout!(p, lang);
    }
  }
}

async function mountOne(node: HTMLElement, lang: Lang) {
  const id = node.dataset.exp;
  if (!id) return;
  const exp = BY_ID[id];
  if (!exp) return;
  node.dataset.exp = id; // keep id available to Plot2D storage key
  const viz = exp.viz;
  switch (viz.kind) {
    case 'function2d':
      mountPlot2D(node, viz, lang);
      break;
    case 'parametric':
      mountParametric(node, viz, lang);
      break;
    case 'polar':
      mountPolar(node, viz, lang);
      break;
    case 'sequence':
      mountSequence(node, viz, lang);
      break;
    case 'vectorField':
      mountField(node, viz, lang);
      break;
    case 'surface3d': {
      const { mountSurface3D, showSection } = await import('./surface3d');
      await mountSurface3D(node, viz, lang).catch(() => showSection(node,viz,lang));
      break;
    }
  }
}

export function initVisualizations() {
  readoutBridge();
  const lang = (document.documentElement.dataset.lang as Lang) || 'zh-CN';
  document.querySelectorAll<HTMLElement>('[data-exp]').forEach((n) => mountOne(n, lang));
  for(const panel of document.querySelectorAll<HTMLDetailsElement>('details[data-chapter-exp]')){
    panel.addEventListener('toggle',()=>{
      const plot=panel.querySelector<HTMLElement>('.vc-plot')!;
      if(!panel.open||plot.dataset.exp)return;
      plot.dataset.exp=panel.dataset.chapterExp;
      void mountOne(plot,lang);
    });
  }
}
