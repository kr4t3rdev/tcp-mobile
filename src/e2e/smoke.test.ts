import { describe, expect, it } from 'vitest';
import { createGeneratedAuthClient } from '../sdk-client';
import { createGeneratedProductsApi } from '../products-api';
import { createGeneratedClientsApi } from '../clients-api';
import { createGeneratedDashboardApi } from '../dashboard-api';

const BASE_URL = process.env.SMOKE_BASE_URL;
const EMAIL = process.env.SMOKE_EMAIL ?? '';
const PASSWORD = process.env.SMOKE_PASSWORD ?? '';

describe.skipIf(!BASE_URL || !EMAIL || !PASSWORD)('e2e smoke (staging)', () => {
  const baseUrl = BASE_URL as string;
  let accessToken: string | null = null;

  const getAccessToken = () => accessToken;

  it('logs in and keeps an access token in memory', async () => {
    const auth = createGeneratedAuthClient(baseUrl, () => null);
    const session = await auth.login(EMAIL, PASSWORD);

    expect(session.accessToken.token).toBeTruthy();
    expect(session.refreshToken.token).toBeTruthy();
    accessToken = session.accessToken.token;
  });

  it('fetches dashboard stats', async () => {
    const api = createGeneratedDashboardApi(baseUrl, getAccessToken);
    const stats = await api.getStats();

    expect(stats).toBeDefined();
    expect(typeof stats.total).toBe('number');
  });

  it('fetches products', async () => {
    const api = createGeneratedProductsApi(baseUrl, getAccessToken);
    const products = await api.list();

    expect(Array.isArray(products.items)).toBe(true);
  });

  it('fetches clients', async () => {
    const api = createGeneratedClientsApi(
      baseUrl,
      async () => accessToken as string,
      undefined,
      undefined,
    );
    const clients = await api.list();

    expect(clients.items !== undefined).toBe(true);
  });
});
