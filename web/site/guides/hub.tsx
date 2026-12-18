import React from 'react';
import { SITE_NAME } from '../config';
import type { PageMeta, SitePage, SiteContext } from '../types';
import { ALL_GUIDES } from './data';
import type { Guide } from './model';
import { groupName, groupSlug, groupsOf } from './groups';
import { hubCopy } from './hubCopy';
import { guideDates } from '../dates';

function hubJsonLd(origin: string, group: string, guides: Guide[]): object[] {
  const url = `${origin}/guides/${groupSlug(group)}/`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: hubCopy(group).h1,
      url,
      hasPart: guides.map((g) => ({ '@type': 'TechArticle', headline: g.title, url: `${origin}/guides/${g.slug}/` })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: `${origin}/guides/` },
        { '@type': 'ListItem', position: 3, name: groupName(group), item: url },
      ],
    },
  ];
}

function HubBody({ group, guides }: { group: string; guides: Guide[] }) {
  const copy = hubCopy(group);
  return (
    <div className="wrap prose">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href="/">{SITE_NAME}</a> / <a href="/guides/">Guides</a> / <span>{groupName(group)}</span>
      </nav>
      <h1>{copy.h1}</h1>
      {copy.intro.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <section aria-labelledby="hub-guides">
        <h2 id="hub-guides">Guides in this group</h2>
        <ul>
          {guides.map((g) => (
            <li key={g.slug}>
              <a href={`/guides/${g.slug}/`}>{g.title}</a>
              <span> {g.description}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** One hub page per distinct guide group, derived from the guide data. */
export function hubPages(guides: Guide[] = ALL_GUIDES): SitePage[] {
  return groupsOf(guides).map((group): SitePage => {
    const members = guides.filter((g) => g.group === group);
    const copy = hubCopy(group);
    const meta: PageMeta = {
      title: copy.title,
      description: copy.description,
      path: `/guides/${groupSlug(group)}/`,
      jsonLd: (origin: string) => hubJsonLd(origin, group, members),
    };
    return {
      file: `guides/${groupSlug(group)}/index.html`,
      sitemap: true,
      lastmod: (ctx) => members.map((g) => guideDates(g, ctx.date).updated).sort().pop() ?? ctx.date,
      meta,
      render: () => <HubBody group={group} guides={members} />,
    };
  });
}
