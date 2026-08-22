import { describe, expect, it, vi } from 'vitest';
import { createHttpClient } from './http-client';

type FetchMock = ReturnType<typeof vi.fn<(input: string | URL, init?: RequestInit) => Promise<Response>>>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function makeFetch(handler?: (init?: RequestInit) => Response): FetchMock {
  return vi.fn(async (_url: string | URL, init?: RequestInit) =>
    handler ? handler(init) : jsonResponse({ ok: true }),
  );
}

describe('http-client', () => {
  it('sends bearer token and JSON content type on every request', async () => {
    const fetchMock = makeFetch();
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok-1',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    await client.get('/api/empleados');

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.test/api/empleados');
    expect(init?.method).toBe('GET');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer tok-1');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('serializes body and method for post', async () => {
    const fetchMock = makeFetch(() => jsonResponse({ empleadoId: 'e-1' }, 201));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    const result = await client.post('/api/empleados', { nombre: 'Ana' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ nombre: 'Ana' }));
    expect(result).toEqual({ empleadoId: 'e-1' });
  });

  it('supports put, patch and delete', async () => {
    const fetchMock = makeFetch(() => jsonResponse({}));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    await client.put('/x', { a: 1 });
    await client.patch('/x', { b: 2 });
    await client.del('/x');

    const methods = fetchMock.mock.calls.map(([, init]) => init?.method);
    expect(methods).toEqual(['PUT', 'PATCH', 'DELETE']);
  });

  it('parses json response into typed result', async () => {
    const payload = { items: [{ id: 1 }] };
    const fetchMock = makeFetch(() => jsonResponse(payload));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    const result = await client.get<{ items: Array<{ id: number }> }>('/things');
    expect(result).toEqual(payload);
  });

  it('throws HttpClientError with status for error responses', async () => {
    const fetchMock = makeFetch(() => jsonResponse({ error: 'No autorizado' }, 401));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    await expect(client.get('/secure')).rejects.toMatchObject({
      name: 'HttpClientError',
      status: 401,
      message: 'No autorizado',
    });
  });

  it('calls onUnauthorized once for 401 and 403 responses', async () => {
    const onUnauthorized = vi.fn();
    let status = 401;
    const fetchMock = makeFetch(() => jsonResponse({ error: 'x' }, status));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
      onUnauthorized,
    });

    await expect(client.get('/a')).rejects.toThrow();
    status = 403;
    await expect(client.get('/b')).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledTimes(2);

    status = 500;
    await expect(client.get('/c')).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledTimes(2);
  });

  it('extracts plain message when body is not json', async () => {
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => new Response('boom', { status: 500 }));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    await expect(client.get('/x')).rejects.toMatchObject({
      name: 'HttpClientError',
      status: 500,
      message: 'boom',
    });
  });

  it('wraps network failures as NetworkError-like HttpClientError with status 0', async () => {
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => {
      throw new TypeError('fetch failed');
    });
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    await expect(client.get('/x')).rejects.toMatchObject({
      name: 'HttpClientError',
      status: 0,
      message: 'fetch failed',
    });
  });

  it('does not send Authorization when token provider returns empty string', async () => {
    const fetchMock = makeFetch(() => jsonResponse({}));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => '',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    await client.get('/public');

    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get('Authorization')).toBeNull();
  });

  it('supports query params via qs option', async () => {
    const fetchMock = makeFetch(() => jsonResponse({}));
    const client = createHttpClient({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetchApi: fetchMock as unknown as typeof fetch,
    });

    await client.get('/search', { qs: { page: 1, q: 'café', empty: undefined } });

    const [url] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/search?page=1&q=caf%C3%A9');
    expect(String(url)).not.toContain('empty');
  });
});
