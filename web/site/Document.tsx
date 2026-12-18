import React from 'react';
import type { ReactNode } from 'react';
import { SITE_NAME } from './config';
import type { PageMeta, SiteContext } from './types';
import { Header, Footer } from './Chrome';
import { siteJsonLd } from './schema';

interface DocumentProps {
  meta: PageMeta;
  ctx: SiteContext;
  children: ReactNode;
}

/** Serialises JSON-LD safely inside a script tag. */
export function jsonLdHtml(value: object): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function absoluteUrl(origin: string, path: string): string {
  return new URL(path, origin).toString();
}

/** Full HTML document for one static page. No client JS except the island. */
export function Document({ meta, ctx, children }: DocumentProps) {
  const canonical = absoluteUrl(ctx.origin, meta.path);
  const image = absoluteUrl(ctx.origin, meta.ogImage ?? '/og/default.png');
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        {meta.noindex ? <meta name="robots" content="noindex" /> : null}
        {meta.path === '/' && ctx.verification?.google ? (
          <meta name="google-site-verification" content={ctx.verification.google} />
        ) : null}
        {meta.path === '/' && ctx.verification?.bing ? <meta name="msvalidate.01" content={ctx.verification.bing} /> : null}
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:image" content={image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={meta.title} />
        <meta name="twitter:description" content={meta.description} />
        <meta name="twitter:image" content={image} />
        <meta name="theme-color" content="#141413" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="manifest" href="/manifest.webmanifest" />
        {meta.feed ? <link rel="alternate" type="application/atom+xml" title="Termlink guides" href="/feed.xml" /> : null}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"
        />
        <link rel="stylesheet" href={ctx.cssHref} />
        {(ctx.islandCss ?? []).map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        {[...siteJsonLd(ctx.origin), ...(meta.jsonLd ? meta.jsonLd(ctx.origin, ctx.date) : [])].map((obj, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: jsonLdHtml(obj) }}
          />
        ))}
        {ctx.adsenseClient && meta.ads ? (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ctx.adsenseClient)}`}
            crossOrigin="anonymous"
          />
        ) : null}
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer guides={ctx.guides} />
        {ctx.islandSrc ? <script type="module" src={ctx.islandSrc} /> : null}
      </body>
    </html>
  );
}
