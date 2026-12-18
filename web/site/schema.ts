// Site-wide structured data. Organization and WebSite describe the brand on
// every page, so search engines can tie the name "Termlink" to one entity and
// to the file sharing service rather than to the other projects of that name.
import { SITE_DESCRIPTION, SITE_NAME } from './config';

export const REPO_URL = 'https://github.com/ommd3076/termlink';

/** Organization and WebSite JSON-LD, emitted on every static page. */
export function siteJsonLd(origin: string): object[] {
  const root = `${origin}/`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${root}#organization`,
      name: SITE_NAME,
      url: root,
      logo: { '@type': 'ImageObject', url: `${origin}/favicon.svg` },
      sameAs: [REPO_URL],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${root}#website`,
      name: SITE_NAME,
      alternateName: ['Termlink file sharing', 'termlink.tlnk'],
      url: root,
      description: SITE_DESCRIPTION,
      publisher: { '@id': `${root}#organization` },
    },
  ];
}
