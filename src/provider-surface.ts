import type { Provider } from '../sdks/mobile-v1/typescript/src/models/Provider';
import type { ProvidersApiClient } from './providers-api';

export interface ProviderSurface {
  providers: Provider[];
  totalProviders: number;
  withContact: number;
  withContract: number;
}

export async function loadProviderSurface(api: ProvidersApiClient): Promise<ProviderSurface> {
  const [providersResult] = await Promise.allSettled([
    api.list(),
  ]);

  const providers = providersResult.status === 'fulfilled'
    ? (providersResult.value.items ?? [])
    : [];

  return {
    providers,
    totalProviders: providers.length,
    withContact: providers.filter((p) => Boolean(p.contacto)).length,
    withContract: providers.filter((p) => Boolean(p.contrato)).length,
  };
}
