import { describe, expect, it, vi } from 'vitest';
import { createRefreshCoordinator } from './refresh-coordinator';

describe('refresh-coordinator', () => {
  it('executes refresh and resolves waiters with its result', async () => {
    const refreshFn = vi.fn(async () => ({ token: 'new-token' }));
    const coordinator = createRefreshCoordinator({ refreshFn });

    const result = await coordinator.refresh();

    expect(result).toEqual({ token: 'new-token' });
    expect(refreshFn).toHaveBeenCalledOnce();
  });

  it('deduplicates concurrent calls into a single in-flight refresh (single-flight)', async () => {
    let resolveRefresh!: (value: { token: string }) => void;
    const refreshFn = vi.fn(async () =>
      new Promise<{ token: string }>((resolve) => { resolveRefresh = resolve; }),
    );
    const coordinator = createRefreshCoordinator({ refreshFn });

    const p1 = coordinator.refresh();
    const p2 = coordinator.refresh();
    const p3 = coordinator.refresh();

    resolveRefresh({ token: 'shared' });
    const [r1, r2, r3] = await Promise.all([p1, p2, p3]);

    expect(r1).toEqual({ token: 'shared' });
    expect(r2).toBe(r1);
    expect(r3).toBe(r1);
    expect(refreshFn).toHaveBeenCalledTimes(1);
  });

  it('starts a new refresh after the previous one completes', async () => {
    const refreshFn = vi.fn(async () => ({ n: Math.random() }));
    const coordinator = createRefreshCoordinator({ refreshFn });

    await coordinator.refresh();
    await coordinator.refresh();

    expect(refreshFn).toHaveBeenCalledTimes(2);
  });

  it('propagates failure to all concurrent waiters and resets for the next call', async () => {
    let rejectRefresh!: (error: Error) => void;
    const failing = vi.fn()
      .mockImplementationOnce(async () => new Promise<never>((_res, rej) => { rejectRefresh = rej; }))
      .mockImplementation(async () => ({ ok: true }));
    const coordinator = createRefreshCoordinator({ refreshFn: failing });

    const p1 = coordinator.refresh();
    const p2 = coordinator.refresh();
    rejectRefresh(new Error('expired'));

    await expect(p1).rejects.toThrow('expired');
    await expect(p2).rejects.toThrow('expired');

    const third = await coordinator.refresh();
    expect(third).toEqual({ ok: true });
    expect(failing).toHaveBeenCalledTimes(2);
  });

  it('serializes a call that arrives while another is in flight but is not deduplicated after completion', async () => {
    const order: string[] = [];
    const refreshFn = vi.fn(async () => {
      order.push('start');
      await new Promise((r) => setTimeout(r, 5));
      order.push('end');
      return {};
    });
    const coordinator = createRefreshCoordinator({ refreshFn });

    await Promise.all([coordinator.refresh(), coordinator.refresh()]);
    expect(order.filter((x) => x === 'start')).toHaveLength(1);

    await coordinator.refresh();
    expect(order.filter((x) => x === 'start')).toHaveLength(2);
  });
});
