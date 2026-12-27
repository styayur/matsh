import entries from '../../books/julia/index.json';
import { base } from '@/i18n';
import type { Lang } from '@/lib/types';

export const pages = entries;
export const reading = entries.filter(p => p.kind !== 'setup');
export type BookPage = typeof entries[number];
export const edition = (lang: Lang) => lang === 'en' ? 'en' : 'zh';
export function pageURL(lang: Lang, slug: string) {
  return base() + lang + '/read/' + slug + '/';
}
export function pageTitle(lang: Lang, page: BookPage) {
  return lang === 'bilingual' ? page.zh.title + ' · ' + page.en.title : page[edition(lang)].title;
}
export const byChapter = new Map(entries.map(p => [p.id,p]));
