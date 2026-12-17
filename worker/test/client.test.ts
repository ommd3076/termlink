import { describe, it, expect } from 'vitest';
import { detectClient } from '../src/client';

const PS7 = 'Mozilla/5.0 (Windows NT 10.0; Microsoft Windows 10.0.26100; en-US) PowerShell/7.5.0';
const PS51 = 'Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.1';
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function detect(path: string, ua?: string): ReturnType<typeof detectClient> {
  const headers: Record<string, string> = {};
  if (ua !== undefined) headers['user-agent'] = ua;
  const url = new URL(`https://example.test${path}`);
  return detectClient(new Request(url, { headers }), url);
}

describe('detectClient', () => {
  it('recognises PowerShell 7 by its User-Agent', () => {
    expect(detect('/smoke', PS7)).toBe('powershell');
  });

  it('recognises Windows PowerShell 5.1 by its User-Agent', () => {
    expect(detect('/smoke', PS51)).toBe('powershell');
  });

  it('recognises curl and Wget as sh clients', () => {
    expect(detect('/smoke', 'curl/8.7.1')).toBe('sh');
    expect(detect('/smoke', 'Wget/1.21')).toBe('sh');
  });

  it('treats a regular browser User-Agent as browser', () => {
    expect(detect('/smoke', CHROME)).toBe('browser');
  });

  it('treats a request without a User-Agent as browser', () => {
    expect(detect('/smoke')).toBe('browser');
  });

  it('lets ?ps=1 force powershell over a curl User-Agent', () => {
    expect(detect('/smoke?ps=1', 'curl/8.7.1')).toBe('powershell');
  });

  it('lets ?sh=1 force sh over a PowerShell User-Agent', () => {
    expect(detect('/smoke?sh=1', PS7)).toBe('sh');
  });

  it('ignores flags whose value is not exactly 1', () => {
    expect(detect('/smoke?ps=0', CHROME)).toBe('browser');
    expect(detect('/smoke?sh=true', CHROME)).toBe('browser');
  });
});
