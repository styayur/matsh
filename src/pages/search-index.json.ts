import { EXPERIMENTS } from '@/data/experiments';
import { PARTS } from '@/data/chapters';

export const prerender = true;

interface Row { en: string; zh: string; kind: string; href: string; tags: string; }

export function GET(): Response {
  const rows: Row[] = [];
  for (const e of EXPERIMENTS)
    rows.push({ en: e.title.en, zh: e.title.zh, kind: 'experiment', href: 'experiments/' + e.id, tags: [e.chapterId, e.summary.en, e.summary.zh].join(' ') });
  for (const p of PARTS)
    for (const c of p.chapters)
      rows.push({ en: c.title.en, zh: c.title.zh, kind: 'chapter', href: 'chapters#' + c.id, tags: [p.id, p.title.en, c.file].join(' ') });
  return new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json' } });
}
