/// <reference types="node" />
// Guards the cascade order of the component CSS. A responsive override in an
// @media block only wins over a base rule that appears before it. If the base
// rule comes after the media block, the base wins at equal specificity, and the
// phone layout silently stops applying (this happened to the drops list).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

interface StyleRule {
  selectors: string[];
  offset: number;
  media: number | null; // offset of the outermost @media block containing the rule
}

export interface CascadeViolation {
  selector: string;
  mediaOffset: number;
  baseOffset: number;
}

function stripComments(css: string): string {
  // Replace comments with spaces so offsets stay aligned with the source.
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length));
}

function splitSelectors(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
}

export function parseStyleRules(css: string): StyleRule[] {
  const src = stripComments(css);
  const rules: StyleRule[] = [];
  // Each open block: an @media, another at-rule, or a style rule.
  const stack: { kind: 'media' | 'other' | 'rule'; offset: number }[] = [];
  let buf = '';
  let bufStart = -1;

  for (let i = 0; i < src.length; i++) {
    const c = src.charAt(i);
    if (c === '{') {
      const pre = buf.trim();
      const offset = bufStart < 0 ? i : bufStart;
      buf = '';
      bufStart = -1;
      if (pre.startsWith('@media')) {
        stack.push({ kind: 'media', offset });
      } else if (pre.startsWith('@')) {
        stack.push({ kind: 'other', offset });
      } else {
        const media = stack.find((f) => f.kind === 'media');
        const nested = stack.some((f) => f.kind !== 'media');
        if (!nested) {
          rules.push({
            selectors: splitSelectors(pre),
            offset,
            media: media ? media.offset : null,
          });
        }
        stack.push({ kind: 'rule', offset });
      }
    } else if (c === '}') {
      buf = '';
      bufStart = -1;
      stack.pop();
    } else if (c === ';') {
      buf = '';
      bufStart = -1;
    } else {
      if (bufStart < 0 && !/\s/.test(c)) bufStart = i;
      buf += c;
    }
  }
  return rules;
}

const isClassSelector = (s: string) => /\.[A-Za-z_-]/.test(s);

// Returns every class selector restyled inside an @media block whose base rule
// (same exact selector, same file, not inside a media block) comes after it.
export function findCascadeViolations(css: string): CascadeViolation[] {
  const rules = parseStyleRules(css);
  const violations: CascadeViolation[] = [];
  for (const media of rules.filter((r) => r.media !== null)) {
    for (const sel of media.selectors.filter(isClassSelector)) {
      for (const base of rules) {
        if (base.media !== null) continue;
        if (!base.selectors.includes(sel)) continue;
        if (base.offset > (media.media as number)) {
          violations.push({ selector: sel, mediaOffset: media.media as number, baseOffset: base.offset });
        }
      }
    }
  }
  return violations;
}

function cssFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...cssFiles(full));
    else if (entry.name.endsWith('.css')) out.push(full);
  }
  return out;
}

const srcRoot = fileURLToPath(new URL('..', import.meta.url));

describe('CSS cascade order', () => {
  it('detects a media block that precedes its base rule (self-check)', () => {
    const broken = `
      @media (max-width: 559px) { .row { flex-wrap: wrap; } }
      .row { display: flex; flex-wrap: nowrap; }
    `;
    const found = findCascadeViolations(broken);
    expect(found.map((v) => v.selector)).toEqual(['.row']);
  });

  it('accepts a media block that follows its base rule (self-check)', () => {
    const fixed = `
      .row { display: flex; flex-wrap: nowrap; }
      @media (max-width: 559px) { .row { flex-wrap: wrap; } }
    `;
    expect(findCascadeViolations(fixed)).toEqual([]);
  });

  it('has no media rule above its base rule in any web/src stylesheet', () => {
    const files = cssFiles(srcRoot);
    expect(files.length).toBeGreaterThan(0);
    const problems: string[] = [];
    for (const file of files) {
      const found = findCascadeViolations(readFileSync(file, 'utf8'));
      for (const v of found) {
        problems.push(`${file}: ${v.selector} is restyled in @media before its base rule`);
      }
    }
    expect(problems).toEqual([]);
  });
});
