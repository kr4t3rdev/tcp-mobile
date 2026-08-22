export interface RefreshCoordinator<T> {
  refresh(): Promise<T>;
}

export interface RefreshCoordinatorOptions<T> {
  refreshFn: () => Promise<T>;
}

/**
 * @description Coordinates single-flight token refresh: concurrent callers share one in-flight operation.
 * @param {RefreshCoordinatorOptions<T>} options - The underlying async refresh operation.
 * @returns {RefreshCoordinator<T>} Coordinator whose refresh() deduplicates concurrent calls.
 */
export function createRefreshCoordinator<T>({ refreshFn }: RefreshCoordinatorOptions<T>): RefreshCoordinator<T> {
  let inFlight: Promise<T> | null = null;

  return {
    refresh(): Promise<T> {
      if (inFlight) return inFlight;
      inFlight = (async () => {
        try {
          return await refreshFn();
        } finally {
          inFlight = null;
        }
      })();
      return inFlight;
    },
  };
}
