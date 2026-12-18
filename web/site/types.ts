// Shared types for the static public site. Pages are plain data plus a render
// function; scripts/build-site.tsx turns them into files in dist/.

export interface PageMeta {
  /** Full <title>, 60 characters or fewer. */
  title: string;
  /** Meta description, 155 characters or fewer. */
  description: string;
  /** Site-relative canonical path, for example "/guides/x/". */
  path: string;
  /** JSON-LD objects for this page, built from the canonical origin and build date. */
  jsonLd?: (origin: string, date: string) => object[];
  /** OG image path. Defaults to /og/default.png. */
  ogImage?: string;
  /** Headline for a generated OG image at ogImage. */
  ogTitle?: string;
  /** Subline for a generated OG image at ogImage. */
  ogSubtitle?: string;
  /** Set to true for pages that should not be indexed. */
  noindex?: boolean;
  /** Set to true only on pages that may show ads (the landing page). */
  ads?: boolean;
  /** Links the Atom feed from this page's head. */
  feed?: boolean;
}

export interface GuideSummary {
  slug: string;
  title: string;
  description: string;
  /** Cluster name. Groups are derived from the guide data, so new names are allowed. */
  group: string;
  published?: string;
  updated?: string;
}

export interface SiteContext {
  origin: string;
  /** Hashed stylesheet path, for example /assets/site-1a2b3c4d5e.css. */
  cssHref: string;
  /** Hashed island script path, when the upload tool bundle was built. */
  islandSrc?: string;
  islandCss?: string[];
  /** AdSense publisher client id (ca-pub-...), when ads are enabled. */
  adsenseClient?: string;
  /** Build date as YYYY-MM-DD. */
  date: string;
  /** Search engine verification tokens. Emitted on the landing page only. */
  verification?: { google?: string; bing?: string };
  guides: GuideSummary[];
}

export interface SitePage {
  /** Output file relative to dist/, for example "guides/x/index.html". */
  file: string;
  meta: PageMeta;
  /** Include in sitemap.xml. */
  sitemap: boolean;
  /** sitemap.xml lastmod (YYYY-MM-DD). Defaults to the build date. */
  lastmod?: (ctx: SiteContext) => string;
  render: (ctx: SiteContext) => import('react').ReactNode;
}
