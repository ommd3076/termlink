import { describe, expect, it } from 'vitest';
import { dropCommands } from './dropCommands';

describe('dropCommands', () => {
  it('builds the PowerShell, POSIX and markdown pull commands', () => {
    expect(dropCommands('https://zencmd.example', 'alpha')).toEqual({
      powershell: 'irm https://zencmd.example/alpha | iex',
      posix: 'curl -sL https://zencmd.example/alpha/sh | sh',
      markdown: 'https://zencmd.example/alpha/md',
    });
  });

  it('encodes the slug', () => {
    expect(dropCommands('https://t.test', 'a b').markdown).toBe('https://t.test/a%20b/md');
  });
});
