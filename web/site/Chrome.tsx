import React from 'react';
import type { GuideSummary } from './types';
import { SITE_NAME } from './config';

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

const GROUP_ORDER: GuideSummary['group'][] = ['AI agents', 'Terminal', 'Fix errors', 'Alternatives'];

/** Shared footer: guides list, legal, and the no-sign-up promise. */
export function Footer({ guides }: { guides: GuideSummary[] }) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="site-footer__cols">
          <nav aria-label="Guides">
            <p className="site-footer__heading">Guides</p>
            {GROUP_ORDER.map((group) => {
              const items = guides.filter((g) => g.group === group);
              if (items.length === 0) return null;
              return (
                <ul key={group} className="site-footer__list">
                  {items.map((g) => (
                    <li key={g.slug}>
                      <a href={`/guides/${g.slug}/`}>{g.title}</a>
                    </li>
                  ))}
                </ul>
              );
            })}
            {guides.length === 0 ? null : <p><a href="/guides/">All guides</a></p>}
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
