import React from 'react';
import type { GuideSummary } from './types';
import { SITE_NAME } from './config';
import { groupsOf, featuredGuides, groupName, groupSlug } from './guides/groups';

/** Shared header: wordmark, Guides, Sign in. */
export function Header() {
  return (
    <header className="site-header">
      <div className="wrap site-header__inner">
        <a className="wordmark" href="/">
          {SITE_NAME}
        </a>
        <nav className="site-nav" aria-label="Primary">
          <a href="/guides/">Guides</a>
          <a href="/app">Sign in</a>
        </nav>
      </div>
    </header>
  );
}

/** Shared footer: every cluster hub, the featured guides, legal and the no-sign-up promise. */
export function Footer({ guides }: { guides: GuideSummary[] }) {
  const hubs = groupsOf(guides);
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="site-footer__cols">
          <nav aria-label="Guide topics">
            <p className="site-footer__heading">Guide topics</p>
            <ul className="site-footer__list">
              {hubs.map((group) => (
                <li key={group}>
                  <a href={`/guides/${groupSlug(group)}/`}>{groupName(group)}</a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Popular guides">
            <p className="site-footer__heading">Popular guides</p>
            <ul className="site-footer__list">
              {featuredGuides(guides).map((g) => (
                <li key={g.slug}>
                  <a href={`/guides/${g.slug}/`}>{g.title}</a>
                </li>
              ))}
            </ul>
            {guides.length === 0 ? null : (
              <p>
                <a href="/guides/">All guides</a>
              </p>
            )}
          </nav>
          <nav aria-label="Legal">
            <p className="site-footer__heading">Legal</p>
            <ul className="site-footer__list">
              <li>
                <a href="/about/">About</a>
              </li>
              <li>
                <a href="/legal/terms/">Terms</a>
              </li>
              <li>
                <a href="/legal/privacy/">Privacy</a>
              </li>
              <li>
                <a href="/legal/abuse/">Report abuse</a>
              </li>
            </ul>
          </nav>
        </div>
        <p className="site-footer__note">Free, no sign-up. Files are deleted after 24 hours.</p>
      </div>
    </footer>
  );
}
