// Pure generators for Windows PowerShell pull scripts. Nothing in this module
// touches D1 or Env: callers hand in a PullPayload and get back script text.
//
// Target runtimes: Windows PowerShell 5.1 and PowerShell 7. Avoid `??`, ternary,
// `-AsHashtable`, and `&&` in anything emitted here.

import { decodedLength } from './base64';
import type { PullFile, PullPayload } from './pull';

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

/** Emit one byte-exact write: the Base64 literal never passes through an encoder. */
function writeBytesLine(targetVar: string, b64: string): string {
  return `[System.IO.File]::WriteAllBytes(${targetVar}, [Convert]::FromBase64String(${psQuote(b64)}))`;
}

/** Friendly per-file status line, e.g. `  + smoke-test-files\app.js  (12 bytes)`. */
function reportLine(displayName: string, b64: string): string {
  const size = decodedLength(b64);
  return `Write-Host ('  + ' + ${psQuote(displayName)} + '  (${size} bytes)')`;
}

function mdOnlyBody(payload: PullPayload): string[] {
  return [
    "Write-Host ('Termlink  pull ' + $slug + '  [MD-ONLY]')",
    "Write-Host ('  from ' + $origin)",
    "Write-Host ('  title: ' + $title)",
    '$mdPath = Join-Path $dest $mdName',
    writeBytesLine('$mdPath', payload.markdown_b64),
    reportLine(payload.markdown_filename, payload.markdown_b64),
    "Write-Host ('  Done. Wrote 1 file(s) to ' + $dest)",
  ];
}

/**
 * Dynamic mode: the markdown goes to $dest, every drop file goes into the
 * isolated `<slug>-files` folder. Nothing but `<slug>.md` lands in $dest root.
 */
function dynamicBody(payload: PullPayload, files: PullFile[]): string[] {
  const folderName = `${payload.slug}-files`;
  const lines = [
    "Write-Host ('Termlink  pull ' + $slug + '  [DYNAMIC - ISOLATED]')",
    "Write-Host ('  from ' + $origin)",
    "Write-Host ('  title: ' + $title)",
    '$mdPath = Join-Path $dest $mdName',
    writeBytesLine('$mdPath', payload.markdown_b64),
    reportLine(payload.markdown_filename, payload.markdown_b64),
    `$filesDirName = ${psQuote(folderName)}`,
    '$filesDir = Join-Path $dest $filesDirName',
    "New-Item -ItemType Directory -Force -Path $filesDir | Out-Null",
  ];
  for (const file of files) {
    lines.push(`$filePath = Join-Path $filesDir ${psQuote(file.filename)}`);
    lines.push(writeBytesLine('$filePath', file.content_b64));
    lines.push(reportLine(`${folderName}\\${file.filename}`, file.content_b64));
  }
  lines.push("Write-Host ('  Done. Wrote " + (files.length + 1) + " file(s) to ' + $dest)");
  return lines;
}

/**
 * Build the pull script for one drop. The script is wrapped in `& { ... }` so
 * `iex` does not leak variables into the caller's session.
 *
 * MD-ONLY (payload.files undefined): writes `<slug>.md` into the current
 * directory and nothing else.
 * DYNAMIC (payload.files present): writes `<slug>.md` into the current directory
 * and every file into `<slug>-files`.
 */
export function psPullScript(payload: PullPayload, opts: PullScriptOptions): string {
  const header = [
    '& {',
    "$ErrorActionPreference = 'Stop'",
    '$dest = (Get-Location).ProviderPath',
    `$origin = ${psQuote(opts.origin)}`,
    `$slug = ${psQuote(payload.slug)}`,
    `$title = ${psQuote(payload.title)}`,
    `$mdName = ${psQuote(payload.markdown_filename)}`,
  ];
  const body = payload.files === undefined ? mdOnlyBody(payload) : dynamicBody(payload, payload.files);
  return `${[...header, ...body, '}'].join('\n')}\n`;
}
