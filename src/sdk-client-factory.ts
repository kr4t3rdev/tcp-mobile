import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export interface SdkClientOptions {
  baseUrl: string;
  getToken: () => Promise<string>;
  fetchApi?: FetchAPI;
  onUnauthorized?: UnauthorizedHandler;
}

export function createSdkConfiguration(options: SdkClientOptions): Configuration {
  return new Configuration({
    basePath: normalizeBasePath(options.baseUrl),
    accessToken: options.getToken,
    fetchApi: options.fetchApi,
  });
}

export function normalizeBasePath(baseUrl: string): string {
  const normalized = baseUrl.replace(/\/+$/, '');
  return normalized.endsWith('/api/mobile/v1') ? normalized : `${normalized}/api/mobile/v1`;
}

export async function safelyCall<T>(
  request: Promise<T>,
  onUnauthorized?: UnauthorizedHandler,
): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (isUnauthorizedResponse(error)) await onUnauthorized?.();
    throw error;
  }
}
