// Classifies a pull request by the client that made it. Query flags win over
// the User-Agent so scripts can be forced into a flavour for testing.

export type ClientKind = 'powershell' | 'sh' | 'browser';

export function detectClient(request: Request, url: URL): ClientKind {
  if (url.searchParams.get('ps') === '1') return 'powershell';
  if (url.searchParams.get('sh') === '1') return 'sh';

  const ua = request.headers.get('user-agent') ?? '';
  if (/PowerShell|WindowsPowerShell/i.test(ua)) return 'powershell';
  if (/curl|Wget/i.test(ua)) return 'sh';
  return 'browser';
}
