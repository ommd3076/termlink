// Guide content model. Content strings may contain {origin}, which the
// template replaces with the canonical origin at build time.

export type GuideGroup =
  | 'AI agents'
  | 'Terminal'
  | 'Fix errors'
  | 'Alternatives'
  | 'Stacks'
  | 'Use cases'
  | 'Glossary';

export type Block =
  | { p: string }
  | { code: string; label?: string }
  | { ul: string[] }
  | { ol: string[] }
  | { table: { head: string[]; rows: string[][] } };

export interface GuideSection {
  heading: string;
  body: Block[];
}

export interface GuideFaq {
  q: string;
  a: string;
}

export interface Guide {
  slug: string;
  /** H1. Matches the search intent. */
  title: string;
  /** <title> text, 60 characters or fewer. Defaults to "<title> | Termlink". */
  seoTitle?: string;
  /** Meta description, 155 characters or fewer. */
  description: string;
  group: GuideGroup;
  /** Short answer shown directly under the H1. */
  answer: string;
  sections: GuideSection[];
  /** Termlink-specific steps, shown under "With Termlink". */
  withTermlink: Block[];
  faqs: GuideFaq[];
  /** Slugs of related guides. */
  related: string[];
  /** Adds HowTo JSON-LD. Only for guides that are real step-by-step tasks. */
  howTo?: { name: string; steps: string[] };
  /** ISO date (YYYY-MM-DD) the guide was first published. Defaults to the launch date. */
  published?: string;
  /** ISO date (YYYY-MM-DD) of the last substantive change. Defaults to the build date. */
  updated?: string;
  /** Search phrases this guide targets. Not rendered; used for planning and tests. */
  keywords?: string[];
}
