import { useCallback, useEffect, useState } from 'react';
import type { AdminApiClient } from './admin-api';
import { loadAdminSurface, type AdminSurfaceResult } from './admin-surface';

export interface AdminSurfaceState extends AdminSurfaceResult {
  loading: boolean;
}

export type AdminSurface = ReturnType<typeof useAdminSurface>;

/**
 * @description Coordinates initial and retryable loading for the global administration panel.
 * @param {AdminApiClient} api - Typed admin API adapter.
 * @returns {AdminSurfaceState & { retry: () => void }} Loading state and retry callback.
 */
export function useAdminSurface(api: AdminApiClient) {
  const [state, setState] = useState<AdminSurfaceState>({
    data: {
      health: null,
      licenseStats: null,
      users: null,
      tenants: null,
      pendingMemberships: null,
    },
    errors: {
      health: null,
      licenseStats: null,
      users: null,
      tenants: null,
      pendingMemberships: null,
    },
    loading: true,
  });
  const [retryKey, setRetryKey] = useState(0);

  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true }));
    loadAdminSurface(api).then((result) => {
      if (active) setState({ ...result, loading: false });
    });
    return () => { active = false; };
  }, [api, retryKey]);

  return { ...state, retry };
}
