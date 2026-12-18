import type { GuideSummary } from '../types';
import { AI_GUIDES } from './ai';
import { AI_WAVE1 } from './ai-wave1';
import { AI_WAVE2 } from './ai-wave2';
import { ALTERNATIVE_GUIDES } from './alternatives';
import { ALTERNATIVES_WAVE1 } from './alternatives-wave1';
import { ALTERNATIVES_WAVE2 } from './alternatives-wave2';
import { ERROR_GUIDES } from './errors';
import { ERRORS_WAVE1 } from './errors-wave1';
import { TERMINAL_GUIDES } from './terminal';
import { TERMINAL_WAVE1 } from './terminal-wave1';
import { STACK_GUIDES } from './stacks';
import { USECASE_GUIDES } from './usecases';
import { GLOSSARY_GUIDES } from './glossary';
import type { Guide } from './model';

/** Every guide, in the order shown on the guides index. */
export const ALL_GUIDES: Guide[] = [
  ...AI_GUIDES,
  ...AI_WAVE1,
  ...AI_WAVE2,
  ...TERMINAL_GUIDES,
  ...TERMINAL_WAVE1,
  ...ERROR_GUIDES,
  ...ERRORS_WAVE1,
  ...ALTERNATIVE_GUIDES,
  ...ALTERNATIVES_WAVE1,
  ...ALTERNATIVES_WAVE2,
  ...STACK_GUIDES,
  ...USECASE_GUIDES,
  ...GLOSSARY_GUIDES,
];

export const GUIDES: GuideSummary[] = ALL_GUIDES.map((g) => ({
  slug: g.slug,
  title: g.title,
  description: g.description,
  group: g.group,
}));
