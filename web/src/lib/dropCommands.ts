export interface DropCommands {
  powershell: string;
  posix: string;
  markdown: string;
}

/** Public pull commands for a drop, relative to the page origin. */
export function dropCommands(origin: string, slug: string): DropCommands {
  const base = `${origin}/${encodeURIComponent(slug)}`;
  return {
    powershell: `irm ${base} | iex`,
    posix: `curl -sL ${base}/sh | sh`,
    markdown: `${base}/md`,
  };
}
