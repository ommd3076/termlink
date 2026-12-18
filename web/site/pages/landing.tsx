import React from 'react';
import type { ReactNode } from 'react';
import { SITE_DESCRIPTION, SITE_NAME } from '../config';
import { LANDING_FAQS } from '../faq';
import { AdSlot } from '../AdSlot';
import type { PageMeta, SitePage, SiteContext } from '../types';
import { groupName, groupSlug, groupsOf, featuredGuides } from '../guides/groups';

export const LANDING_TITLE = 'Termlink: send code to any terminal with one command';

export const landingMeta: PageMeta = {
  title: LANDING_TITLE,
  description:
    'Drop files or paste text, get a code, and anyone runs one command to get them in their folder. Free, no sign-up.',
  path: '/',
  ads: true,
  feed: true,
};

function landingJsonLd(origin: string): object[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      url: origin,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any',
      description: SITE_DESCRIPTION,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: LANDING_FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];
}

function Command({ label, text }: { label: string; text: string }) {
  return (
    <div className="command">
      <pre>
        <code aria-label={label}>{text}</code>
      </pre>
    </div>
  );
}

function LimitsTable() {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Who</th>
          <th scope="col">Largest drop</th>
          <th scope="col">Files</th>
          <th scope="col">Lifetime</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Guest, no account</th>
          <td className="mono">512 KB</td>
          <td className="mono">20</td>
          <td>24 hours</td>
        </tr>
        <tr>
          <th scope="row">Signed in</th>
          <td className="mono">2 MB</td>
          <td className="mono">50</td>
          <td>7 days</td>
        </tr>
        <tr>
          <th scope="row">Site owner</th>
          <td className="mono">8 MB</td>
          <td className="mono">50</td>
          <td>20 days, or kept until removed</td>
        </tr>
      </tbody>
    </table>
  );
}

function Landing({ ctx }: { ctx: SiteContext }): ReactNode {
  const origin = ctx.origin;
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <h1 id="hero-title">Send code to any terminal with one command.</h1>
          <p className="lede">
            Drop files or paste text. Get a code. Anyone runs one command and the files appear in their folder.
            Free, no sign-up, deleted after 24 hours.
          </p>
          <div id="upload-tool" className="tool">
            <p className="tool__fallback">
              The upload tool needs JavaScript. You can still pull any drop from a terminal: see the{' '}
              <a href="/guides/share-files-to-powershell/">PowerShell guide</a> or the{' '}
              <a href="/guides/curl-file-sharing-from-terminal/">curl guide</a>.
            </p>
          </div>
        </div>
      </section>

      <div className="wrap prose">
        <section aria-labelledby="how-title">
          <h2 id="how-title">How it works</h2>
          <ol className="steps">
            <li>
              <strong>Drop.</strong> Add files, a folder or pasted text.
            </li>
            <li>
              <strong>Share.</strong> Send the code or the link.
            </li>
            <li>
              <strong>Pull.</strong> The recipient runs one command in their terminal.
            </li>
          </ol>
        </section>

        <section aria-labelledby="agents-title">
          <h2 id="agents-title">Works with AI coding agents</h2>
          <p>
            Coding agents that can run shell commands, such as Claude Code, Codex and Cursor, fetch a drop with one
            curl command. The result is one Markdown file with every file in a fenced block, which works as context.
            Chat assistants can use the same file if you paste it in.
          </p>
          <Command label="Markdown for AI agents" text={`curl -sL ${origin}/<code>/md`} />
        </section>

        <section aria-labelledby="folders-title">
          <h2 id="folders-title">Folders stay folders</h2>
          <p>
            Upload a whole folder and its structure is kept. A file at <code>models/User.js</code> is pulled to
            <code>models/User.js</code> in the new folder.
          </p>
        </section>

        <section aria-labelledby="safe-title">
          <h2 id="safe-title">Safe by design</h2>
          <p>
            A pull writes <code>&lt;code&gt;.md</code> to the current folder. In dynamic mode it also writes the drop's
            files into a new folder named after the code, <code>./&lt;code&gt;-files/</code>. It writes nowhere else, and
            the command never runs the code it downloads.
          </p>
        </section>

        <section aria-labelledby="limits-title">
          <h2 id="limits-title">Limits</h2>
          <p>These are the limits that apply to every drop. A single file can be at most 1 MB.</p>
          <LimitsTable />
        </section>

        <section aria-labelledby="popular-title">
          <h2 id="popular-title">Popular guides</h2>
          <ul>
            {featuredGuides(ctx.guides).map((g) => (
              <li key={g.slug}>
                <a href={`/guides/${g.slug}/`}>{g.title}</a>
              </li>
            ))}
          </ul>
          <p>
            Browse by topic:{' '}
            {groupsOf(ctx.guides).map((group, i) => (
              <React.Fragment key={group}>
                {i > 0 ? ', ' : null}
                <a href={`/guides/${groupSlug(group)}/`}>{groupName(group)}</a>
              </React.Fragment>
            ))}
            .
          </p>
        </section>

        <section aria-labelledby="faq-title">
          <h2 id="faq-title">Questions</h2>
          {LANDING_FAQS.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        <AdSlot client={ctx.adsenseClient} />
      </div>
    </>
  );
}

export const landingPage: SitePage = {
  file: 'index.html',
  sitemap: true,
  meta: { ...landingMeta, jsonLd: landingJsonLd },
  render: (ctx) => <Landing ctx={ctx} />,
};
