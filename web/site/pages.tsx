import { landingPage } from './pages/landing';
import type { SitePage } from './types';

/** Every static page the build emits. Pages are added by their own modules. */
export function sitePages(): SitePage[] {
  return [landingPage];
}
