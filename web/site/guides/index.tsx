import React from 'react';
import { SITE_NAME } from '../config';
import type { PageMeta, SitePage, SiteContext } from '../types';
import { ALL_GUIDES } from './data';

const GROUPS = ['AI agents', 'Terminal', 'Fix errors', 'Alternatives'] as const;

export const guidesIndexMeta: PageMeta = {
  title: 'Termlink guides: share files from the terminal',
  description:
    'Guides for sharing code and text files from the terminal: AI coding agents, PowerShell and curl pulls, error fixes and free alternatives.',
  path: '/guides/',
  jsonLd: (origin: string) => [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${SITE_NAME} guides`,
      url: `${origin}/guides/`,
      hasPart: ALL_GUIDES.map((g) => ({ '@type': 'WebPage', name: g.title, url: `${origin}/guides/${g.slug}/` })),
    },
  ],
};

function GuidesIndex(_: { ctx: SiteContext }) {
  return (
    <div className="wrap prose">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href="/">{SITE_NAME}</a> / <span>Guides</span>
      </nav>
      <h1>Guides</h1>
      <p className="lede">
        Short, practical guides for moving code and text files between machines, sharing them with AI coding agents,
        and fixing the errors that stop a pull from working.
      </p>
      {GROUPS.map((group) => (
        <section key={group} aria-labelledby={`group-${group.replace(/\s+/g, '-').toLowerCase()}`}>
          <h2 id={`group-${group.replace(/\s+/g, '-').toLowerCase()}`}>{group}</h2>
          <ul>
            {ALL_GUIDES.filter((g) => g.group === group).map((g) => (
              <li key={g.slug}>
                <a href={`/guides/${g.slug}/`}>{g.title}</a>
                <span> {g.description}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export const guidesIndexPage: SitePage = {
  file: 'guides/index.html',
  sitemap: true,
  meta: guidesIndexMeta,
  render: (ctx) => <GuidesIndex ctx={ctx} />,
};
