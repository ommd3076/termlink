import React from 'react';
import { SITE_NAME } from '../config';
import type { PageMeta, SitePage, SiteContext } from '../types';

function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="wrap prose">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href="/">{SITE_NAME}</a> / <span>{title}</span>
      </nav>
      <h1>{title}</h1>
      <p className="lede">Last updated {updated}. Plain language, and it describes how the service works today.</p>
      {children}
    </div>
  );
}

const termsMeta: PageMeta = {
  title: 'Terms of use | Termlink',
  description: 'The terms for using Termlink: acceptable use, what is not allowed, automatic deletion and the limits of our responsibility.',
  path: '/legal/terms/',
};

const privacyMeta: PageMeta = {
  title: 'Privacy notice | Termlink',
  description: 'What Termlink stores, for how long, what it does not track, and how Google may use cookies if ads are enabled.',
  path: '/legal/privacy/',
};

const abuseMeta: PageMeta = {
  title: 'Report abuse of a drop | Termlink',
  description: 'How to report a drop that contains malware, credentials, illegal or infringing content, and what happens next.',
  path: '/legal/abuse/',
};

function Terms({ ctx }: { ctx: SiteContext }) {
  return (
    <LegalPage title="Terms of use" updated={ctx.date}>
      <h2>What the service is</h2>
      <p>
        Termlink lets you upload text files and paste text, get a short code, and let anyone with the code pull the
        files with a terminal command. Guest use needs no account. Some features need a passkey account.
      </p>
      <h2>Acceptable use</h2>
      <p>Do not use Termlink to share:</p>
      <ul>
        <li>Malware, scripts or files built to harm a computer or the people who run them.</li>
        <li>Passwords, API keys, tokens, private keys or other credentials, whether yours or someone else's.</li>
        <li>Illegal content, or content that infringes someone else's rights, including copyright and privacy.</li>
        <li>Anything that exists to flood the service, probe it or work around its limits.</li>
      </ul>
      <p>
        Termlink accepts UTF-8 text only. Binary files are rejected. The limits for each kind of use are shown on the
        home page and may change, and the service enforces them automatically.
      </p>
      <h2>Removal</h2>
      <p>
        We may remove any drop, or block a code or an address, at any time and without notice when a drop breaks these
        terms or is reported and found to break them. We may also remove drops when needed to keep the service running.
      </p>
      <h2>Automatic deletion</h2>
      <p>
        Drops are deleted automatically when they expire. Guest drops expire 24 hours after they are created. Signed-in
        drops last longer. Once a drop is deleted it cannot be restored, so keep your own copy of anything you need.
      </p>
      <h2>No warranty</h2>
      <p>
        Termlink is provided as it is, without a promise of uptime, fitness for a purpose or that files will be
        available for any length of time. Check every file before you run it, and do not rely on Termlink as your only
        copy of anything.
      </p>
      <h2>Limits of responsibility</h2>
      <p>
        To the extent the law allows, we are not responsible for loss caused by a drop, a pull or the content of a
        drop. You are responsible for what you upload and for what you run on your own machine.
      </p>
      <h2>Changes</h2>
      <p>We may update these terms. The date at the top shows the latest version.</p>
    </LegalPage>
  );
}

function Privacy({ ctx }: { ctx: SiteContext }) {
  return (
    <LegalPage title="Privacy notice" updated={ctx.date}>
      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Drops.</strong> The file names, paths and text of each drop, until the drop expires or is deleted.
        </li>
        <li>
          <strong>Pull counts.</strong> A count of pulls for each drop.
        </li>
        <li>
          <strong>Accounts.</strong> If you create an account, we store the public key of your passkey and a display
          name. We do not store a password, because accounts use passkeys.
        </li>
        <li>
          <strong>Rate limits.</strong> Where a limit needs to count requests from one connection, the count is kept
          against a hashed form of the address, not the address itself, and it expires on its own.
        </li>
      </ul>
      <h2>How long we keep it</h2>
      <p>
        Drops are removed when they expire, by an hourly cleanup job. Pull counts go with the drop they belong to.
        Account records are kept while the account exists.
      </p>
      <h2>Cookies and tracking</h2>
      <p>
        Termlink does not set tracking cookies. A signed-in session uses one cookie, which keeps you signed in for
        up to 30 days.
      </p>
      <h2>Advertising</h2>
      <p>
        Some public pages may show advertising. If they do, Google may use cookies and similar technology to show ads,
        as its own policy describes. Consent for visitors in the European Economic Area and the United Kingdom is handled
        by Google's consent tool on those pages. The upload tool and the signed-in app never show ads.
      </p>
      <h2>Your choices</h2>
      <p>
        You can delete a guest drop yourself with its delete token, or let it expire.
      </p>
    </LegalPage>
  );
}

function Abuse({ ctx }: { ctx: SiteContext }) {
  return (
    <LegalPage title="Report abuse of a drop" updated={ctx.date}>
      <h2>How to report</h2>
      <p>
        Use the Report link on the drop page. You can also send a report directly with a POST request to the drop's
        report address, with a reason of up to 500 characters. Include the drop code and what is wrong with it.
      </p>
      <h2>What to report</h2>
      <ul>
        <li>Malware, or code that is designed to harm a computer.</li>
        <li>Credentials, such as passwords, tokens or private keys.</li>
        <li>Illegal content, or content that infringes your rights.</li>
        <li>Personal information that should not be public.</li>
      </ul>
      <h2>What happens next</h2>
      <p>
        We review reports and act within 24 hours. Action can mean hiding the drop, deleting it, or taking no action
        when the report does not match the terms.
      </p>
      <h2>If a credential was shared</h2>
      <p>
        Change the credential first. A drop can be removed, but anyone who copied it earlier may still have the secret.
        Then report the drop so it can be removed.
      </p>
    </LegalPage>
  );
}

function NotFound() {
  return (
    <div className="wrap prose">
      <h1>Page not found</h1>
      <p className="lede">The page does not exist, or the drop has expired and been deleted.</p>
      <p>
        Go to the <a href="/">home page</a>, or read the <a href="/guides/">guides</a>.
      </p>
    </div>
  );
}

export const legalPages: SitePage[] = [
  { file: 'legal/terms/index.html', sitemap: true, meta: termsMeta, render: (ctx) => <Terms ctx={ctx} /> },
  { file: 'legal/privacy/index.html', sitemap: true, meta: privacyMeta, render: (ctx) => <Privacy ctx={ctx} /> },
  { file: 'legal/abuse/index.html', sitemap: true, meta: abuseMeta, render: (ctx) => <Abuse ctx={ctx} /> },
];

export const notFoundPage: SitePage = {
  file: '404.html',
  sitemap: false,
  meta: { title: 'Page not found | Termlink', description: 'This page does not exist, or the drop has expired.', path: '/404.html', noindex: true },
  render: () => <NotFound />,
};
