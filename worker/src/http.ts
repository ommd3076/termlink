// Response helpers shared by the Worker's API routes.

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('content-type', 'application/json; charset=utf-8');
  headers.set('cache-control', 'no-store');
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function jsonError(status: number, message: string, headers?: HeadersInit): Response {
  return json({ error: message }, { status, headers });
}

/** The API error shape from the public contract: a short code and a readable message. */
export function apiError(status: number, error: string, message: string, headers?: HeadersInit): Response {
  return json({ error, message }, { status, headers });
}

export function text(body: string, status = 200, headers?: HeadersInit): Response {
  const h = new Headers(headers);
  h.set('content-type', 'text/plain; charset=utf-8');
  h.set('cache-control', 'no-store');
  return new Response(body, { status, headers: h });
}

export function methodNotAllowed(allowed: string[]): Response {
  return jsonError(405, 'method not allowed', { allow: allowed.join(', ') });
}
