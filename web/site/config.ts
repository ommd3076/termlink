// Public site constants shared by pages, the build script and tests.

export const SITE_NAME = 'ZenCMD';
export const DEFAULT_ORIGIN = 'https://zencmd.zcmd.workers.dev';
export const SITE_TAGLINE = 'Send code to any terminal with one command.';
export const SITE_DESCRIPTION =
  'Drop files or paste text, get a code, and anyone runs one command to get the files into their folder. Free, no sign-up, deleted after 24 hours.';

/**
 * IndexNow key. It is public by design: it is served as /<key>.txt so search
 * engines can confirm that this site may submit its URLs. Rotating it means
 * changing this value and redeploying.
 */
export const INDEXNOW_KEY = '0c3f21f75b9ede12f86ecbd223e1db4b';
