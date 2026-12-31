import type { Lang, Loc } from '@/lib/types';

export const LANGS: Lang[] = ['zh-CN', 'en', 'bilingual'];
export const DEFAULT_LANG: Lang = 'zh-CN';
export const STORAGE_KEY = 'visualcalculus.lang';
import release from '../../release.json';
export const VERSION = release.calver?'v'+release.calver:release.milestone+'-dev.0';
export const CODENAME = release.codename;

export function isLang(v: string | undefined | null): v is Lang {
  return v === 'zh-CN' || v === 'en' || v === 'bilingual';
}

/** Site base path (e.g. "/matsh/") for building locale-aware URLs. */
export function base(): string {
  const b = (import.meta.env.BASE_URL as string) || '/';
  return b.endsWith('/') ? b : b + '/';
}

/** Build a URL for a given language and a path fragment (no leading slash). */
export function localePath(lang: Lang, fragment = ''): string {
  const clean = fragment.replace(/^\/+/, '');
  return base() + lang + (clean ? '/' + clean : '') + '/';
}

/** Interactive books use the same static pages and assets in every interface language. */
const interactiveBookRoutes = ['linear-algebra/', 'complex-analysis/'];
export function sectionPath(lang: string, route: string): string {
  return base() + (interactiveBookRoutes.some((p) => route.startsWith(p)) ? '' : lang + '/') + route;
}

/** Resolve the language for a pathname under the base path. */
export function langFromPath(pathname: string): Lang | null {
  const b = base();
  let rest = pathname;
  if (rest.startsWith(b)) rest = rest.slice(b.length);
  const first = rest.split('/')[0];
  return isLang(first) ? first : null;
}

/** Pick the visible text(s) for a Loc in a given mode. */
export function pick(loc: Loc | undefined, lang: Lang): string {
  if (!loc) return '';
  if (lang === 'zh-CN') return loc.zh;
  if (lang === 'en') return loc.en;
  return loc.zh + '\n' + loc.en;
}

/** Whether to render both blocks stacked (bilingual body). */
export function isBilingual(lang: Lang): boolean {
  return lang === 'bilingual';
}

/**
 * UI chrome strings. In bilingual mode chrome shows the combined form to keep
 * a single consistent control surface while the body doubles up.
 */
export const UI: Record<string, Loc> = {
  siteTitle: { en: 'VisualCalculus', zh: '可视化微积分' },
  siteSubtitle: {
    en: 'An interactive calculus textbook built from Calculus with Julia',
    zh: '基于《Julia 微积分》构建的交互式可视化微积分教材',
  },
  experiments: { en: 'Experiments', zh: '可视化实验' },
  chapters: { en: 'Textbook', zh: '教材' },
  home: { en: 'Home', zh: '首页' },
  search: { en: 'Search', zh: '搜索' },
  info: { en: 'About', zh: '信息' },
  github: { en: 'GitHub', zh: 'GitHub' },
  parameters: { en: 'Parameters', zh: '参数' },
  results: { en: 'Results', zh: '实时计算' },
  play: { en: 'Play', zh: '播放' },
  pause: { en: 'Pause', zh: '暂停' },
  reset: { en: 'Reset', zh: '重置' },
  definition: { en: 'Definition', zh: '定义' },
  theorem: { en: 'Theorem', zh: '定理' },
  concept: { en: 'Concept', zh: '概念' },
  derivation: { en: 'Derivation & original text', zh: '严谨推导与原文' },
  showDerivation: { en: 'Show rigorous derivation', zh: '展开严谨推导' },
  julia: { en: 'Julia', zh: 'Julia' },
  copy: { en: 'Copy', zh: '复制' },
  copied: { en: 'Copied', zh: '已复制' },
  download: { en: 'Download', zh: '下载' },
  exercise: { en: 'Exercise', zh: '练习' },
  source: { en: 'Source', zh: '原文引用' },
  sourceNote: {
    en: 'From Calculus with Julia (John Verzani, MIT).',
    zh: '引自《Calculus with Julia》（John Verzani，MIT 许可）。',
  },
  prev: { en: 'Previous', zh: '上一篇' },
  next: { en: 'Next', zh: '下一篇' },
  backToTop: { en: 'Back to top', zh: '返回顶部' },
  langLabel: { en: 'Language', zh: '语言' },
  loading3d: { en: 'Loading 3D…', zh: '正在加载三维场景…' },
  noScript: {
    en: 'Interactive graphics need JavaScript. The formulas and text above remain available.',
    zh: '交互图形需要 JavaScript，以上公式与正文仍可查看。',
  },
  staticFallback: { en: 'Static preview', zh: '静态预览' },
  resultsEmpty: { en: 'Drag a point or move a slider.', zh: '拖动圆点或调节滑块以查看结果。' },
  mathVerified: { en: 'Mathematically verified', zh: '数学验证通过' },
  supplementary: { en: 'Supplementary', zh: '补充内容' },
  allExperiments: { en: 'All experiments', zh: '全部实验' },
  viewExperiment: { en: 'Open experiment', zh: '进入实验' },
  chapterMap: { en: 'Full chapter map', zh: '全书章节映射' },
};

export function t(key: string, lang: Lang): string {
  return pick(UI[key], lang);
}
