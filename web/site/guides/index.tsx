import React from 'react';
import { SITE_NAME } from '../config';
import type { PageMeta, SitePage, SiteContext } from '../types';
import { ALL_GUIDES } from './data';
import { groupName, groupSlug, groupsOf } from './groups';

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
      hasPart: groupsOf(ALL_GUIDES).map((group) => ({
        '@type': 'CollectionPage',
        name: groupName(group),
        url: `${origin}/guides/${groupSlug(group)}/`,
      })),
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
      {groupsOf(ALL_GUIDES).map((group) => {
        const id = `group-${groupSlug(group)}`;
        return (
          <section key={group} aria-labelledby={id}>
            <h2 id={id}>
              <a href={`/guides/${groupSlug(group)}/`}>{groupName(group)}</a>
            </h2>
            <ul>
              {ALL_GUIDES.filter((g) => g.group === group).map((g) => (
                <li key={g.slug}>
                  <a href={`/guides/${g.slug}/`}>{g.title}</a>
                  <span> {g.description}</span>
                </li>
              ))}
            </ul>
            <p>
              <a href={`/guides/${groupSlug(group)}/`}>All {groupName(group)} guides</a>
            </p>
          </section>
        );
      })}
    </div>
  );
}

export const guidesIndexPage: SitePage = {
  file: 'guides/index.html',
  sitemap: true,
  meta: guidesIndexMeta,
  render: (ctx) => <GuidesIndex ctx={ctx} />,
};
