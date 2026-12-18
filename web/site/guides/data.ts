import type { GuideSummary } from '../types';
import { AI_GUIDES } from './ai';
import { AI_WAVE1 } from './ai-wave1';
import { AI_WAVE2 } from './ai-wave2';
import { ALTERNATIVE_GUIDES } from './alternatives';
import { ALTERNATIVES_WAVE1 } from './alternatives-wave1';
import { ALTERNATIVES_WAVE2 } from './alternatives-wave2';
import { ERROR_GUIDES } from './errors';
import { TERMINAL_GUIDES } from './terminal';
import type { Guide } from './model';

/** Every guide, in the order shown on the guides index. */
export const ALL_GUIDES: Guide[] = [
  ...AI_GUIDES,
  ...AI_WAVE1,
  ...AI_WAVE2,
  ...TERMINAL_GUIDES,
  ...ERROR_GUIDES,
  ...ALTERNATIVE_GUIDES,
  ...ALTERNATIVES_WAVE1,
  ...ALTERNATIVES_WAVE2,
];

export const GUIDES: GuideSummary[] = ALL_GUIDES.map((g) => ({
  slug: g.slug,
  title: g.title,
  description: g.description,
  group: g.group,
}));
