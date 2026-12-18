import React from 'react';
import { SITE_NAME } from '../config';
import type { PageMeta, SitePage, SiteContext } from '../types';
import type { Block, Guide } from './model';
import { guideDates } from '../dates';
import { REPO_URL } from '../schema';
import { groupName, groupSlug } from './groups';
import { relatedFor } from './related';

export function fill(text: string, origin: string): string {
  return text.split('{origin}').join(origin);
}

function BlockView({ block, origin }: { block: Block; origin: string }) {
  if ('p' in block) return <p>{fill(block.p, origin)}</p>;
  if ('code' in block) {
    const text = fill(block.code, origin);
    return (
      <div className="code-block">
        {block.label ? <p className="code-block__label">{block.label}</p> : null}
        <div className="command">
          <pre>
            <code>{text}</code>
          </pre>
          <button type="button" className="copy-btn" data-copy={text}>
            Copy
          </button>
        </div>
      </div>
    );
  }
  if ('ul' in block)
    return (
      <ul>
        {block.ul.map((item) => (
          <li key={item}>{fill(item, origin)}</li>
        ))}
      </ul>
    );
  if ('ol' in block)
    return (
      <ol>
        {block.ol.map((item) => (
          <li key={item}>{fill(item, origin)}</li>
        ))}
      </ol>
    );
  return (
    <table>
      <thead>
        <tr>
          {block.table.head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {block.table.rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) =>
              j === 0 ? (
                <th key={j} scope="row">
                  {cell}
                </th>
              ) : (
                <td key={j}>{fill(cell, origin)}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Copy buttons are the only script on guides. Static HTML works without it. */
const COPY_SCRIPT =
  "document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-copy]');if(!b||!navigator.clipboard)return;navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy'},1500)})});";

export function guideMeta(g: Guide): PageMeta {
  return {
    title: g.seoTitle ?? `${g.title} | ${SITE_NAME}`,
    description: g.description,
    path: `/guides/${g.slug}/`,
    ogImage: `/og/${g.slug}.png`,
    ogTitle: g.title,
    ogSubtitle: 'Termlink guide. Free, no sign-up.',
    feed: true,
    jsonLd: (origin: string, date: string) => {
      const url = `${origin}/guides/${g.slug}/`;
      const dates = guideDates(g, date);
      const blocks: object[] = [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Guides', item: `${origin}/guides/` },
            { '@type': 'ListItem', position: 3, name: groupName(g.group), item: `${origin}/guides/${groupSlug(g.group)}/` },
            { '@type': 'ListItem', position: 4, name: g.title, item: url },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: g.title,
          description: g.description,
          url,
          mainEntityOfPage: url,
          datePublished: dates.published,
          dateModified: dates.updated,
          image: `${origin}/og/${g.slug}.png`,
          author: { '@type': 'Organization', name: SITE_NAME, url: `${origin}/`, sameAs: [REPO_URL] },
          publisher: { '@id': `${origin}/#organization` },
          about: { '@type': 'SoftwareApplication', name: SITE_NAME, url: `${origin}/` },
        },
      ];
      if (g.faqs.length > 0) {
        blocks.push({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: g.faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: fill(f.a, origin) },
          })),
        });
      }
      if (g.howTo) {
        blocks.push({
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: g.howTo.name,
          step: g.howTo.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: fill(s, origin) })),
        });
      }
      return blocks;
    },
  };
}

export function GuideBody({ guide, ctx }: { guide: Guide; ctx: SiteContext }) {
  const origin = ctx.origin;
  const dates = guideDates(guide, ctx.date);
  const related = relatedFor(guide, ctx.guides);
  return (
    <article className="wrap prose">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href="/">{SITE_NAME}</a> / <a href="/guides/">Guides</a> /{' '}
        <a href={`/guides/${groupSlug(guide.group)}/`}>{groupName(guide.group)}</a> / <span>{guide.title}</span>
      </nav>
      <h1>{guide.title}</h1>
      <p className="lede">{fill(guide.answer, origin)}</p>
      <p className="guide-updated">
        Updated <time dateTime={dates.updated}>{dates.updated}</time>
      </p>

      {guide.sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          {s.body.map((b, i) => (
            <BlockView key={i} block={b} origin={origin} />
          ))}
        </section>
      ))}

      <section>
        <h2>With Termlink</h2>
        {guide.withTermlink.map((b, i) => (
          <BlockView key={i} block={b} origin={origin} />
        ))}
        <p>
          <a className="btn btn--primary" href="/#upload-tool">
            Create a drop
          </a>
        </p>
      </section>

      {guide.faqs.length > 0 ? (
        <section>
          <h2>Questions</h2>
          {guide.faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{fill(f.a, origin)}</p>
            </details>
          ))}
        </section>
      ) : null}

      {related.length > 0 ? (
        <section aria-labelledby="related-title">
          <h2 id="related-title">Related guides</h2>
          <ul>
            {related.map((g) => (
              <li key={g.slug}>
                <a href={`/guides/${g.slug}/`}>{g.title}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <script dangerouslySetInnerHTML={{ __html: COPY_SCRIPT }} />
    </article>
  );
}

export function guidePage(guide: Guide): SitePage {
  return {
    file: `guides/${guide.slug}/index.html`,
    sitemap: true,
    lastmod: (ctx) => guideDates(guide, ctx.date).updated,
    meta: guideMeta(guide),
    render: (ctx) => <GuideBody guide={guide} ctx={ctx} />,
  };
}
