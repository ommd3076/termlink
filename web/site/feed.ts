// Atom feed of every guide. Entries are the guides, newest update first, and
// each entry's updated date comes from the guide's resolved dates.
import type { GuideSummary } from './types';
import { SITE_NAME, SITE_DESCRIPTION } from './config';

export function xmlEscape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function atomDate(day: string): string {
  return `${day}T00:00:00Z`;
}

export function feedXml(origin: string, guides: GuideSummary[], date: string): string {
  const sorted = [...guides].sort((a, b) => {
    const au = a.updated ?? date;
    const bu = b.updated ?? date;
    if (au !== bu) return au < bu ? 1 : -1;
    return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
  });
  const latest = sorted[0]?.updated ?? date;
  const entries = sorted.map((g) => {
    const url = `${origin}/guides/${g.slug}/`;
    return [
      '  <entry>',
      `    <title>${xmlEscape(g.title)}</title>`,
      `    <link href="${xmlEscape(url)}" rel="alternate" type="text/html"/>`,
      `    <id>${xmlEscape(url)}</id>`,
      `    <published>${atomDate(g.published ?? date)}</published>`,
      `    <updated>${atomDate(g.updated ?? date)}</updated>`,
      `    <summary>${xmlEscape(g.description)}</summary>`,
      '  </entry>',
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `  <title>${xmlEscape(`${SITE_NAME} guides`)}</title>`,
    `  <subtitle>${xmlEscape(SITE_DESCRIPTION)}</subtitle>`,
    `  <link href="${xmlEscape(`${origin}/feed.xml`)}" rel="self" type="application/atom+xml"/>`,
    `  <link href="${xmlEscape(`${origin}/guides/`)}" rel="alternate" type="text/html"/>`,
    `  <id>${xmlEscape(`${origin}/guides/`)}</id>`,
    `  <updated>${atomDate(latest)}</updated>`,
    `  <author><name>${SITE_NAME}</name></author>`,
    ...entries,
    '</feed>',
    '',
  ].join('\n');
}
