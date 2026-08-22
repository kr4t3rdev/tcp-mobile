import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';

export interface MockFetchCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

export interface MockFetchOptions {
  response?: unknown;
  status?: number;
  headers?: Record<string, string>;
}

export interface MockFetch {
  (url: string, init?: RequestInit): Promise<Response>;
  getCalls(): MockFetchCall[];
  reset(): void;
  setDefaultResponse(response: unknown, status?: number): void;
}

export function createMockFetch(defaultOptions: MockFetchOptions = {}): MockFetch {
  const calls: MockFetchCall[] = [];
  let currentResponse: { body: unknown; status: number; headers: Record<string, string> } = {
    body: defaultOptions.response ?? {},
    status: defaultOptions.status ?? 200,
    headers: defaultOptions.headers ?? { 'Content-Type': 'application/json' },
  };

  const mockFetch = async (url: string, init?: RequestInit): Promise<Response> => {
    const body = init?.body ? JSON.parse(init.body as string) : undefined;
    calls.push({
      url,
      method: init?.method ?? 'GET',
      headers: (init?.headers as Record<string, string>) ?? {},
      body,
    });

    return new Response(JSON.stringify(currentResponse.body), {
      status: currentResponse.status,
      headers: currentResponse.headers,
    });
  };

  mockFetch.getCalls = () => [...calls];
  mockFetch.reset = () => { calls.length = 0; };
  mockFetch.setDefaultResponse = (response: unknown, status = 200) => {
    currentResponse = {
      body: response,
      status,
      headers: { 'Content-Type': 'application/json' },
    };
  };

  return mockFetch as MockFetch;
}

export function createMockTokenProvider(token = 'test-token'): () => Promise<string> {
  return async () => token;
}

export function createMockUnauthorizedHandler(): { handler: () => void; getState: () => boolean } {
  const state = { called: false };
  return {
    handler: () => { state.called = true; },
    getState: () => state.called,
  };
}

export function assertRequest(
  calls: MockFetchCall[],
  index: number,
  expected: {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
  },
): void {
  const call = calls[index];
  if (!call) throw new Error(`No call at index ${index}`);

  if (expected.url !== undefined) {
    expect(call.url).toBe(expected.url);
  }
  if (expected.method !== undefined) {
    expect(call.method).toBe(expected.method);
  }
  if (expected.headers !== undefined) {
    for (const [key, value] of Object.entries(expected.headers)) {
      expect(call.headers[key]).toBe(value);
    }
  }
  if (expected.body !== undefined) {
    expect(call.body).toEqual(expected.body);
  }
}

export function createMockConfiguration(
  mockFetch: MockFetch,
  token = 'test-token',
): Configuration {
  return new Configuration({
    basePath: 'http://localhost:3000/api/mobile/v1',
    accessToken: async () => token,
    fetchApi: mockFetch as unknown as typeof fetch,
  });
}
