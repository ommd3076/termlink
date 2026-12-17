import { describe, expect, it } from 'vitest';
import { dropCommands } from './dropCommands';

describe('dropCommands', () => {
  it('builds the PowerShell, POSIX and markdown pull commands', () => {
    expect(dropCommands('https://termlink.example', 'alpha')).toEqual({
      powershell: 'irm https://termlink.example/alpha | iex',
      posix: 'curl -sL https://termlink.example/alpha/sh | sh',
      markdown: 'https://termlink.example/alpha/md',
    });
  });

  it('encodes the slug', () => {
    expect(dropCommands('https://t.test', 'a b').markdown).toBe('https://t.test/a%20b/md');
  });
});
