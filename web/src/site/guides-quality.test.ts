import { describe, expect, it } from 'vitest';
import { ALL_GUIDES } from '../../site/guides/data';
import type { Block, Guide } from '../../site/guides/model';

// Body, FAQ and code checks apply to guides added in this wave (those with a published date).
const NEW_GUIDES = ALL_GUIDES.filter((g) => g.published);

const BANNED = [/\bbest\b/i, /#1/, /most innovative/i, /number one/i, /guaranteed/i];

function blockText(block: Block): string[] {
  if ('p' in block) return [block.p];
  if ('ul' in block) return block.ul;
  if ('ol' in block) return block.ol;
  if ('table' in block) return [...block.table.head, ...block.table.rows.flat()];
  return [];
}

/** Words in the body text of a guide: answer, sections, and the Termlink section (p, ul, ol, table). */
function bodyWords(g: Guide): number {
  const parts = [g.answer, ...g.sections.flatMap((s) => s.body.flatMap(blockText)), ...g.withTermlink.flatMap(blockText)];
  return parts.join(' ').split(/\s+/).filter(Boolean).length;
}

function allText(g: Guide): string {
  const parts = [
    g.title,
    g.description,
    g.answer,
    ...g.sections.flatMap((s) => [s.heading, ...s.body.flatMap(blockText)]),
    ...g.withTermlink.flatMap(blockText),
    ...g.faqs.flatMap((f) => [f.q, f.a]),
  ];
  return parts.join(' ');
}

describe('guides: content quality', () => {
  it('has unique slugs, titles and descriptions', () => {
    const slugs = ALL_GUIDES.map((g) => g.slug);
    const titles = ALL_GUIDES.map((g) => g.title);
    const descriptions = ALL_GUIDES.map((g) => g.description);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s has a title of 60 characters or fewer, and a <title> of 60 or fewer', (slug) => {
    const g = ALL_GUIDES.find((x) => x.slug === slug);
    expect(g).toBeDefined();
    expect(g!.title.length).toBeLessThanOrEqual(60);
    const pageTitle = g!.seoTitle ?? `${g!.title} | Termlink`;
    expect(pageTitle.length).toBeLessThanOrEqual(60);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s has a description of 70 to 155 characters', (slug) => {
    const g = ALL_GUIDES.find((x) => x.slug === slug);
    expect(g!.description.length).toBeGreaterThanOrEqual(70);
    expect(g!.description.length).toBeLessThanOrEqual(155);
  });

  it.each(NEW_GUIDES.map((g) => g.slug))('%s has at least 600 words of body text', (slug) => {
    const g = ALL_GUIDES.find((x) => x.slug === slug);
    expect(bodyWords(g!)).toBeGreaterThanOrEqual(600);
  });

  it.each(NEW_GUIDES.map((g) => g.slug))('%s has three to five FAQs and at least one code block', (slug) => {
    const g = ALL_GUIDES.find((x) => x.slug === slug)!;
    expect(g.faqs.length).toBeGreaterThanOrEqual(3);
    expect(g.faqs.length).toBeLessThanOrEqual(5);
    const hasCode = [...g.sections.flatMap((s) => s.body), ...g.withTermlink].some((b) => 'code' in b);
    expect(hasCode).toBe(true);
  });

  it('does not repeat an opening paragraph across guides', () => {
    const openers = ALL_GUIDES.map((g) => g.answer);
    expect(new Set(openers).size).toBe(openers.length);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s avoids banned claim phrases', (slug) => {
    const g = ALL_GUIDES.find((x) => x.slug === slug)!;
    const text = allText(g);
    for (const re of BANNED) expect(text).not.toMatch(re);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s uses a valid group and ISO published date when set', (slug) => {
    const g = ALL_GUIDES.find((x) => x.slug === slug)!;
    expect(['AI agents', 'Terminal', 'Fix errors', 'Alternatives', 'Stacks', 'Use cases', 'Glossary']).toContain(g.group);
    if (g.published) expect(g.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
