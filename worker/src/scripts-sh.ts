// Pure generators for POSIX shell pull and menu scripts (`curl -sL .../sh | sh`).
// Nothing in this module touches D1 or Env: callers hand in a PullPayload and get
// back script text. Only POSIX sh constructs are emitted (no bashisms), so the
// output runs under dash, busybox ash, bash and zsh alike.

import { decodedLength } from './base64';
import type { PullPayload } from './pull';
import { fileSummary, flatten, menuTable, modeLabel } from './presentation';
import { pathSegments } from './sanitize';
import type { MenuDrop } from './scripts-ps';
import type { ModeServed } from './types';

export interface ShScriptOptions {
  origin: string;
}

export interface ShMenuScriptOptions {
  origin: string;
  mode: ModeServed;
}

/**
 * Quote a value for a POSIX single-quoted literal. Each embedded single quote
 * becomes `'\''`, and CR/LF are flattened to a space so a title can never split
 * a line of the generated script.
 */
export function shQuote(value: string): string {
  const flat = value.replace(/[\r\n]/g, ' ');
  return `'${flat.replace(/'/g, `'\\''`)}'`;
}

/**
 * Portable Base64 decoder. GNU coreutils uses `-d`, BSD/macOS uses `-D`, and
 * openssl is the last resort. The probe decodes a tiny literal so the choice is
 * made once per call without touching the real payload.
 */
const TL_B64_FUNCTION = [
  'tl_b64() {',
  "  if printf 'QQ==' | base64 -d >/dev/null 2>&1; then base64 -d",
  "  elif printf 'QQ==' | base64 -D >/dev/null 2>&1; then base64 -D",
  '  else openssl base64 -d -A',
  '  fi',
  '}',
];

/** One byte-exact write: the Base64 literal is decoded straight into the target file. */
function writeBytesLine(target: string, b64: string): string {
  return `printf '%s' ${shQuote(b64)} | tl_b64 > ${target}`;
}

/** Status line for one written file, e.g. `  + smoke-test-files/app.js  (12 bytes)`. */
function reportLine(displayName: string, b64: string): string {
  const size = decodedLength(b64);
  return `printf '  + %s  (%s bytes)\\n' ${shQuote(displayName)} ${size}`;
}

/**
 * Build the pull script for one drop. The body runs in a subshell so `set -eu`
 * and the helper function never leak into the shell that is executing it.
 *
 * MD-ONLY (payload.files undefined): writes `<slug>.md` into the current
 * directory and nothing else: no mkdir, no per-file writes.
 * DYNAMIC (payload.files present): writes `<slug>.md` into the current directory
 * and every file into `<slug>-files`.
 */
export function shPullScript(payload: PullPayload, opts: ShScriptOptions): string {
  const files = payload.files;
  const folderName = `${payload.slug}-files`;
  const mdTarget = `"$dest"/${shQuote(payload.markdown_filename)}`;

  const lines: string[] = [
    '#!/bin/sh',
    '# Termlink pull script (POSIX sh). Generated for one drop.',
    '(',
    'set -eu',
    ...TL_B64_FUNCTION,
    'dest=$(pwd)',
    `printf '%s\\n' ${shQuote(`Termlink - pulling drop ${payload.slug}`)}`,
    `printf '%s\\n' ${shQuote(`  Title : ${flatten(payload.title)}`)}`,
    `printf '%s\\n' ${shQuote(`  Files : ${fileSummary(payload.file_names, payload.file_count)}`)}`,
    `printf '%s\\n' ${shQuote(`  Mode  : ${modeLabel(payload, '/')}`)}`,
    ...(payload.expires_in_hours === undefined
      ? []
      : [`printf '%s\\n' ${shQuote(`  Expires in ${payload.expires_in_hours}h`)}`]),
    'printf \'  Into  : %s\\n\' "$dest"',
    writeBytesLine(mdTarget, payload.markdown_b64),
    reportLine(payload.markdown_filename, payload.markdown_b64),
  ];

  if (files !== undefined) {
    const folderQuoted = shQuote(folderName);
    lines.push(`mkdir -p "$dest"/${folderQuoted}`);
    const made = new Set<string>();
    for (const file of files) {
      const segments = pathSegments(file.filename);
      for (let i = 1; i < segments.length; i++) {
        const dir = segments.slice(0, i).join('/');
        if (made.has(dir)) continue;
        made.add(dir);
        lines.push(`mkdir -p "$dest"/${folderQuoted}/${segments.slice(0, i).map(shQuote).join('/')}`);
      }
      const target = `"$dest"/${folderQuoted}/${segments.map(shQuote).join('/')}`;
      lines.push(writeBytesLine(target, file.content_b64));
      lines.push(reportLine(`${folderName}/${file.filename}`, file.content_b64));
    }
  }

  const written = files === undefined ? 1 : files.length + 1;
  lines.push(`printf '  Done. Wrote %s file(s) to %s\\n' ${written} "$dest"`, ')');
  return `${lines.join('\n')}\n`;
}

/**
 * Interactive menu for `curl -sL <host>/sh | sh`. Lists the live drops, reads a
 * number or slug from /dev/tty (stdin is the piped script), then fetches the
 * chosen drop's `/<slug>/sh` script and pipes it into sh.
 */
export function shMenuScript(drops: MenuDrop[], opts: ShMenuScriptOptions): string {
  const modeLine =
    opts.mode === 'dynamic-write'
      ? 'Mode: DYNAMIC - files go to ./<slug>-files/'
      : 'Mode: MD-ONLY - pulls write <slug>.md only';
  const host = new URL(opts.origin).host;
  const lines: string[] = [
    '#!/bin/sh',
    '# Termlink menu (POSIX sh). Generated for this host.',
    '(',
    'set -eu',
    `origin=${shQuote(opts.origin)}`,
    `printf '%s\\n' ${shQuote(`Termlink  ${host}`)}`,
    `printf '%s\\n' ${shQuote(modeLine)}`,
  ];

  if (drops.length === 0) {
    lines.push(`printf '%s\\n' ${shQuote('No drops are live right now.')}`, ')');
    return `${lines.join('\n')}\n`;
  }

  for (const row of menuTable(drops)) {
    lines.push(`printf '%s\\n' ${shQuote(row)}`);
  }

  const slugArgs = drops.map((d) => shQuote(d.slug)).join(' ');
  lines.push(
    `set -- ${slugArgs}`,
    `printf '%s' ${shQuote('Pick a number or slug (Enter to cancel): ')}`,
    'if ! read -r pick 2>/dev/null < /dev/tty; then',
    `  printf '\\n%s\\n' ${shQuote('No terminal available for input. Run this from an interactive shell.')}`,
    '  exit 0',
    'fi',
    "pick=$(printf '%s' \"$pick\" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')",
    'if [ -z "$pick" ]; then',
    `  printf '%s\\n' ${shQuote('Cancelled.')}`,
    '  exit 0',
    'fi',
    "choice=''",
    'case $pick in',
    '  *[!0-9]*)',
    '    for s in "$@"; do if [ "$s" = "$pick" ]; then choice=$s; fi; done',
    '    ;;',
    '  *)',
    '    n=0',
    '    for s in "$@"; do n=$((n + 1)); if [ "$n" = "$pick" ]; then choice=$s; fi; done',
    '    ;;',
    'esac',
    'if [ -z "$choice" ]; then',
    `  printf '%s\\n' ${shQuote('Unknown choice.')}`,
    '  exit 1',
    'fi',
    'case $choice in',
    ...drops.map((d) => `  ${shQuote(d.slug)}) title=${shQuote(flatten(d.title))} ;;`),
    'esac',
    'printf \'Selected %s - %s\\n\' "$choice" "$title"',
    'if command -v curl >/dev/null 2>&1; then',
    '  script=$(curl -fsSL "$origin/$choice/sh") || { printf \'Could not fetch %s.\\n\' "$choice"; exit 1; }',
    'elif command -v wget >/dev/null 2>&1; then',
    '  script=$(wget -qO- "$origin/$choice/sh") || { printf \'Could not fetch %s.\\n\' "$choice"; exit 1; }',
    'else',
    `  printf '%s\\n' ${shQuote('Need curl or wget to fetch the drop.')}`,
    '  exit 1',
    'fi',
    'printf \'%s\\n\' "$script" | sh',
    ')',
  );
  return `${lines.join('\n')}\n`;
}
