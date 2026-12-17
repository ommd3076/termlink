// Pure generators for Windows PowerShell pull scripts. Nothing in this module
// touches D1 or Env: callers hand in a PullPayload and get back script text.
//
// Target runtimes: Windows PowerShell 5.1 and PowerShell 7. Avoid `??`, ternary,
// `-AsHashtable`, and `&&` in anything emitted here.

import { decodedLength } from './base64';
import type { PullPayload } from './pull';

export interface PullScriptOptions {
  origin: string;
}

/**
 * Quote a value for a PowerShell single-quoted literal. Single quotes are
 * doubled, including the typographic single quotes PowerShell also treats as
 * quote characters, and CR/LF are flattened to a space so a title can never
 * split a line of the generated script.
 */
export function psQuote(value: string): string {
  const flat = value.replace(/[\r\n]/g, ' ');
  const escaped = flat.replace(/['‘’‚‛]/g, (ch) => ch + ch);
  return `'${escaped}'`;
}

/**
 * Build the pull script for one drop. The script is wrapped in `& { ... }` so
 * `iex` does not leak variables into the caller's session.
 *
 * MD-ONLY (payload.files undefined): writes `<slug>.md` into the current
 * directory and nothing else.
 */
export function psPullScript(payload: PullPayload, opts: PullScriptOptions): string {
  if (payload.files !== undefined) {
    throw new Error('dynamic-write pull script is not implemented yet');
  }

  const size = decodedLength(payload.markdown_b64);
  const lines = [
    '& {',
    "$ErrorActionPreference = 'Stop'",
    '$dest = (Get-Location).ProviderPath',
    `$origin = ${psQuote(opts.origin)}`,
    `$slug = ${psQuote(payload.slug)}`,
    `$title = ${psQuote(payload.title)}`,
    `$mdName = ${psQuote(payload.markdown_filename)}`,
    "Write-Host ('Termlink  pull ' + $slug + '  [MD-ONLY]')",
    "Write-Host ('  from ' + $origin)",
    "Write-Host ('  title: ' + $title)",
    '$mdPath = Join-Path $dest $mdName',
    `[System.IO.File]::WriteAllBytes($mdPath, [Convert]::FromBase64String(${psQuote(payload.markdown_b64)}))`,
    `Write-Host ('  + ' + $mdName + '  (${size} bytes)')`,
    "Write-Host ('  Done. Wrote 1 file(s) to ' + $dest)",
    '}',
  ];
  return `${lines.join('\n')}\n`;
}
