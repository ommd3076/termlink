// Pure generators for Windows PowerShell pull scripts. Nothing in this module
// touches D1 or Env: callers hand in a PullPayload and get back script text.
//
// Target runtimes: Windows PowerShell 5.1 and PowerShell 7. Avoid `??`, ternary,
// `-AsHashtable`, and `&&` in anything emitted here.

import { decodedLength } from './base64';
import { pathSegments } from './sanitize';
import type { PullFile, PullPayload } from './pull';
import { fileSummary, flatten, menuTable, modeLabel } from './presentation';
import type { ModeServed } from './types';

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

/** Windows form of a stored relative path: `models/User.js` becomes `models\User.js`. */
function winPath(path: string): string {
  return pathSegments(path).join('\\');
}

/** Friendly per-file status line, e.g. `  + smoke-test-files\app.js  (12 bytes)`. */
function reportLine(displayName: string, b64: string): string {
  const size = decodedLength(b64);
  return `Write-Host ('  + ' + ${psQuote(displayName)} + '  (${size} bytes)')`;
}

/**
 * Announce block printed before any write: what is being pulled, what it holds,
 * whether files are isolated, and the destination folder.
 */
function psBanner(payload: PullPayload): string[] {
  const expiry =
    payload.expires_in_hours === undefined ? [] : [`Write-Host ${psQuote(`  Expires in ${payload.expires_in_hours}h`)}`];
  return [
    `Write-Host ${psQuote(`Termlink - pulling drop ${payload.slug}`)}`,
    "Write-Host ('  Title : ' + $title)",
    `Write-Host ${psQuote(`  Files : ${fileSummary(payload.file_names, payload.file_count)}`)}`,
    `Write-Host ${psQuote(`  Mode  : ${modeLabel(payload, '\\')}`)}`,
    ...expiry,
    "Write-Host ('  Into  : ' + $dest)",
  ];
}

function mdOnlyBody(payload: PullPayload): string[] {
  return [
    ...psBanner(payload),
    '$mdPath = Join-Path $dest $mdName',
    writeBytesLine('$mdPath', payload.markdown_b64),
    reportLine(payload.markdown_filename, payload.markdown_b64),
  ];
}

/**
 * Dynamic mode: the markdown goes to $dest, every drop file goes into the
 * isolated `<slug>-files` folder, in its subfolder when the path has one.
 * Nothing but `<slug>.md` lands in $dest root. Each target is checked to sit
 * under the drop folder before anything is written.
 */
function dynamicBody(payload: PullPayload, files: PullFile[]): string[] {
  const folderName = `${payload.slug}-files`;
  const lines = [
    ...psBanner(payload),
    '$mdPath = Join-Path $dest $mdName',
    writeBytesLine('$mdPath', payload.markdown_b64),
    reportLine(payload.markdown_filename, payload.markdown_b64),
    `$filesDirName = ${psQuote(folderName)}`,
    '$filesDir = Join-Path $dest $filesDirName',
    'New-Item -ItemType Directory -Force -Path $filesDir | Out-Null',
    "$filesRoot = [System.IO.Path]::GetFullPath($filesDir).TrimEnd('\\') + '\\'",
  ];
  for (const file of files) {
    const rel = winPath(file.filename);
    lines.push(`$filePath = Join-Path $filesDir ${psQuote(rel)}`);
    lines.push(
      `if (-not [System.IO.Path]::GetFullPath($filePath).StartsWith($filesRoot, [StringComparison]::OrdinalIgnoreCase)) { throw ${psQuote('Refusing to write outside the drop folder')} }`,
    );
    if (pathSegments(file.filename).length > 1) {
      lines.push('New-Item -ItemType Directory -Force -Path (Split-Path -Parent $filePath) | Out-Null');
    }
    lines.push(writeBytesLine('$filePath', file.content_b64));
    lines.push(reportLine(`${folderName}\\${rel}`, file.content_b64));
  }
  return lines;
}

/**
 * Visual Studio project update. Runs only when a *.njsproj sits directly in the
 * destination. It backs the project up once, then appends one ItemGroup with
 * the Content/Folder entries this script just wrote that are not yet listed.
 * It never removes anything, and any failure is reported as a warning.
 */
function njsprojBody(payload: PullPayload): string[] {
  const folderName = `${payload.slug}-files`;
  const wanted = [payload.markdown_filename];
  const wantedFolders: string[] = [];
  if (payload.files !== undefined) {
    const seen = new Set<string>();
    const addFolder = (dir: string): void => {
      if (!seen.has(dir.toLowerCase())) {
        seen.add(dir.toLowerCase());
        wantedFolders.push(dir);
      }
    };
    addFolder(`${folderName}\\`);
    for (const file of payload.files) {
      wanted.push(`${folderName}\\${winPath(file.filename)}`);
      const segments = pathSegments(file.filename);
      for (let i = 1; i < segments.length; i++) {
        addFolder(`${folderName}\\${segments.slice(0, i).join('\\')}\\`);
      }
    }
  }
  const wantedList = wanted.map((w) => psQuote(w)).join(', ');
  const folderList = wantedFolders.map((w) => psQuote(w)).join(', ');
  return [
    'try {',
    "  $proj = Get-ChildItem -LiteralPath $dest -Filter '*.njsproj' -File | Select-Object -First 1",
    '  if ($proj) {',
    '    $projPath = $proj.FullName',
    '    $projName = $proj.Name',
    "    $bakName = $projName + '.bak'",
    '    $bakPath = Join-Path $dest $bakName',
    '    if (-not (Test-Path -LiteralPath $bakPath)) { Copy-Item -LiteralPath $projPath -Destination $bakPath }',
    '    [xml]$xml = Get-Content -LiteralPath $projPath -Raw',
    '    $ns = $xml.DocumentElement.NamespaceURI',
    '    $present = @{}',
    "    $xml.SelectNodes('//*[@Include]') | ForEach-Object { $present[$_.GetAttribute('Include').ToLowerInvariant()] = $true }",
    `    $wanted = @(${wantedList})`,
    `    $wantedFolders = @(${folderList})`,
    '    $missing = @($wanted | Where-Object { -not $present.ContainsKey($_.ToLowerInvariant()) })',
    '    $missingFolders = @($wantedFolders | Where-Object { -not $present.ContainsKey($_.ToLowerInvariant()) })',
    '    $added = $missing.Count + $missingFolders.Count',
    '    if ($added -eq 0) {',
    "      Write-Host ('  = ' + $projName + ' already lists these files')",
    '    } else {',
    "      $group = $xml.CreateElement('ItemGroup', $ns)",
    '      $missing | ForEach-Object {',
    "        $el = $xml.CreateElement('Content', $ns)",
    "        $el.SetAttribute('Include', $_)",
    '        [void]$group.AppendChild($el)',
    '      }',
    '      $missingFolders | ForEach-Object {',
    "        $fe = $xml.CreateElement('Folder', $ns)",
    "        $fe.SetAttribute('Include', $_)",
    '        [void]$group.AppendChild($fe)',
    '      }',
    '      [void]$xml.DocumentElement.AppendChild($group)',
    '      $xml.Save($projPath)',
    "      Write-Host ('  ~ ' + $projName + '  (+' + $added + ' item(s), backup: ' + $bakName + ')')",
    '    }',
    '  }',
    '} catch {',
    "  Write-Warning ('Could not update the Visual Studio project: ' + $_.Exception.Message)",
    '}',
  ];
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
    `$title = ${psQuote(flatten(payload.title))}`,
    `$mdName = ${psQuote(payload.markdown_filename)}`,
  ];
  const body = payload.files === undefined ? mdOnlyBody(payload) : dynamicBody(payload, payload.files);
  const doneCount = payload.files === undefined ? 1 : payload.files.length + 1;
  const done = `Write-Host ('  Done. Wrote ${doneCount} file(s) to ' + $dest)`;
  return `${[...header, ...body, ...njsprojBody(payload), done, '}'].join('\n')}\n`;
}

export interface MenuDrop {
  slug: string;
  title: string;
  file_count: number;
  updated_at: number;
}

export interface MenuScriptOptions {
  origin: string;
  mode: ModeServed;
}

/**
 * Interactive menu for `irm <host> | iex`. Lists the live drops, asks for a
 * number or slug, and then pulls the chosen drop through the same origin.
 * Every value that reaches the script goes through psQuote.
 */
export function psMenuScript(drops: MenuDrop[], opts: MenuScriptOptions): string {
  const modeLine =
    opts.mode === 'dynamic-write'
      ? 'Mode: DYNAMIC - files go to .\\<slug>-files\\'
      : 'Mode: MD-ONLY - pulls write <slug>.md only';
  const lines: string[] = [
    '& {',
    "$ErrorActionPreference = 'Stop'",
    'try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }',
    `$origin = ${psQuote(opts.origin)}`,
    '$hostName = ([Uri]$origin).Host',
    "Write-Host ('Termlink  ' + $hostName)",
    `Write-Host ${psQuote(modeLine)}`,
  ];

  if (drops.length === 0) {
    lines.push("Write-Host 'No drops are live right now.'", 'return', '}');
    return `${lines.join('\n')}\n`;
  }

  for (const row of menuTable(drops)) {
    lines.push(`Write-Host ${psQuote(row)}`);
  }

  const slugList = drops.map((d) => psQuote(d.slug)).join(', ');
  const titleList = drops.map((d) => psQuote(flatten(d.title))).join(', ');
  lines.push(
    `$slugs = @(${slugList})`,
    `$titles = @(${titleList})`,
    "$pick = (Read-Host 'Pick a number or slug (Enter to cancel)').Trim()",
    'if ($pick -eq \'\') { Write-Host \'Cancelled.\'; return }',
    '$choice = $null',
    '$n = 0',
    'if ([int]::TryParse($pick, [ref]$n)) { if ($n -ge 1 -and $n -le $slugs.Count) { $choice = $slugs[$n - 1] } }',
    'elseif ($slugs -contains $pick) { $choice = $pick }',
    'if ($null -eq $choice) { Write-Host \'Unknown choice.\'; return }',
    '$idx = [array]::IndexOf($slugs, $choice)',
    "Write-Host ('Selected ' + $choice + ' - ' + $titles[$idx])",
    "Invoke-RestMethod -Uri ($origin + '/' + $choice) -UseBasicParsing | Invoke-Expression",
    '}',
  );
  return `${lines.join('\n')}\n`;
}
