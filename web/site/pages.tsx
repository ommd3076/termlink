import React from 'react';
import { landingPage } from './pages/landing';
import { legalPages, notFoundPage } from './pages/legal';
import { ALL_GUIDES } from './guides/data';
import { guidePage } from './guides/GuideTemplate';
import { guidesIndexPage } from './guides/index';
import type { SitePage } from './types';

/** Every static page the build emits. */
export function sitePages(): SitePage[] {
  return [landingPage, guidesIndexPage, ...ALL_GUIDES.map(guidePage), ...legalPages, notFoundPage];
}
