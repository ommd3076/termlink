import type { GuideSummary } from '../types';
import { AI_GUIDES } from './ai';
import { ALTERNATIVE_GUIDES } from './alternatives';
import { ERROR_GUIDES } from './errors';
import { TERMINAL_GUIDES } from './terminal';
import type { Guide } from './model';

/** Every guide, in the order shown on the guides index. */
export const ALL_GUIDES: Guide[] = [...AI_GUIDES, ...TERMINAL_GUIDES, ...ERROR_GUIDES, ...ALTERNATIVE_GUIDES];

export const GUIDES: GuideSummary[] = ALL_GUIDES.map((g) => ({
  slug: g.slug,
  title: g.title,
  description: g.description,
  group: g.group,
}));
