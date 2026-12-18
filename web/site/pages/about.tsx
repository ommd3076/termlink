import React from 'react';
import { REPO_URL } from '../schema';
import { SITE_NAME } from '../config';
import type { PageMeta, SitePage, SiteContext } from '../types';

export const aboutMeta: PageMeta = {
  title: 'About Termlink: free terminal code sharing',
  description:
    'What Termlink is, how it differs from other projects with a similar name, who builds it, and how it stays free to use.',
  path: '/about/',
};

function About(_: { ctx: SiteContext }) {
  return (
    <div className="wrap prose">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href="/">{SITE_NAME}</a> / <span>About</span>
      </nav>
      <h1>What is Termlink</h1>
      <p className="lede">
        Termlink is a free file sharing service for code and text. Drop files on the home page, get a short code, and
        anyone can pull the files into a folder with one terminal command.
      </p>

      <section aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <p>
          A drop holds one or more UTF-8 text files, such as source code, configuration, or Markdown. The recipient runs
          a PowerShell command, a curl command, or fetches one Markdown file for an AI coding agent. Nothing is installed
          and no account is needed.
        </p>
      </section>

      <section aria-labelledby="name-title">
        <h2 id="name-title">Other projects called termlink</h2>
        <p>
          Other projects also use the name termlink, such as a Rust crate for terminal hyperlinks and an mdBook plugin,
          and none of them is this service. This Termlink is the file sharing site at termlink.tlnk.workers.dev, and its
          source code is public on GitHub.
        </p>
      </section>

      <section aria-labelledby="builder-title">
        <h2 id="builder-title">Who builds it</h2>
        <p>
          Termlink is an independent project built and maintained by its author, ommd3076 on GitHub. Questions, bug
          reports and abuse reports go through the links below.
        </p>
      </section>

      <section aria-labelledby="free-title">
        <h2 id="free-title">How it stays free</h2>
        <p>
          Termlink runs on Cloudflare's free tier and has no paid plan. Guest drops need no account and expire after 24
          hours, which keeps storage small. Usage limits protect the free allowance, and the service may show ads on the
          landing page to help cover hosting. No ad appears in the upload tool.
        </p>
      </section>

      <section aria-labelledby="links-title">
        <h2 id="links-title">Links</h2>
        <ul>
          <li>
            <a href="/guides/">Guides</a>, with step-by-step instructions for each command.
          </li>
          <li>
            <a href={REPO_URL}>Source code on GitHub</a>.
          </li>
          <li>
            <a href="/legal/terms/">Terms of use</a>, <a href="/legal/privacy/">privacy notice</a>, and{' '}
            <a href="/legal/abuse/">report abuse</a>.
          </li>
        </ul>
      </section>
    </div>
  );
}

export const aboutPage: SitePage = {
  file: 'about/index.html',
  sitemap: true,
  meta: aboutMeta,
  render: (ctx) => <About ctx={ctx} />,
};
