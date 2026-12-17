export const LANGUAGE_BY_EXT: Readonly<Record<string, string>> = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'jsx',
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  tsx: 'tsx',
  json: 'json',
  md: 'markdown',
  html: 'html',
  htm: 'html',
  css: 'css',
  scss: 'scss',
  py: 'python',
  rb: 'ruby',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  cs: 'csharp',
  cpp: 'cpp',
  cc: 'cpp',
  hpp: 'cpp',
  h: 'cpp',
  c: 'c',
  php: 'php',
  sh: 'bash',
  bash: 'bash',
  zsh: 'zsh',
  ps1: 'powershell',
  psm1: 'powershell',
  sql: 'sql',
  yml: 'yaml',
  yaml: 'yaml',
  toml: 'toml',
  xml: 'xml',
  njsproj: 'xml',
  csproj: 'xml',
  ini: 'ini',
  cfg: 'ini',
  env: 'dotenv',
  txt: 'text',
  vue: 'vue',
  svelte: 'svelte',
  graphql: 'graphql',
  gql: 'graphql',
  dockerfile: 'dockerfile',
};

const SPECIAL_NAMES: Readonly<Record<string, string>> = {
  dockerfile: 'dockerfile',
  makefile: 'makefile',
  '.gitignore': 'gitignore',
  '.env': 'dotenv',
};

/**
 * Language for a fence. Only the last path segment counts, so a folder with a
 * dot in its name (`v1.2/README`) does not change the answer.
 */
export function languageFor(path: string): string {
  const lower = path.slice(path.lastIndexOf('/') + 1).toLowerCase();
  const special = SPECIAL_NAMES[lower];
  if (special !== undefined) return special;
  if (lower.startsWith('.env.')) return 'dotenv';
  const dot = lower.lastIndexOf('.');
  if (dot < 0) return '';
  return LANGUAGE_BY_EXT[lower.slice(dot + 1)] ?? '';
}
