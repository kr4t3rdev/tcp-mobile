import { describe, expect, it } from 'vitest';
import { createAccountingClients } from './accounting-clients';

describe('createAccountingClients', () => {
  it('groups the existing accounting adapters by domain', () => {
    const clients = createAccountingClients('https://api.example.com', () => 'token', async () => undefined);

    expect(Object.keys(clients)).toEqual([
      'banking',
      'reconciliation',
      'receivablesPayables',
      'cashFinancing',
      'advances',
      'capital',
      'exchange',
      'paymentTypes',
      'logs',
      'reports',
    ]);
  });
});
