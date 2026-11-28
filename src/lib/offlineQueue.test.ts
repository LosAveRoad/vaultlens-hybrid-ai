import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearOutbox,
  enqueueOutboxItem,
  listOutboxItems,
  removeOutboxItem,
  updateOutboxItem,
} from './offlineQueue';
import type { OfflineOutboxItem } from '../types/vault';

function makeItem(id: string): OfflineOutboxItem {
  return {
    id,
    createdAt: new Date().toISOString(),
    scenarioTitle: 'Rural ER Trauma Triage',
    domain: 'CLINICAL',
    sanitizedText: 'Patient [PERSON_1] with ST-elevation V2-V4.',
    vaultTokensCount: 6,
    question: 'Check STEMI protocol?',
    hasImageEvidence: false,
    rawPiiValuesSnapshot: ['Elena Vasquez-Morales'],
    status: 'QUEUED',
  };
}

describe('Persistent Offline Outbox Queue', () => {
  beforeEach(async () => {
    await clearOutbox();
  });

  it('persists, updates, lists, and deletes queued escalations', async () => {
    expect(await listOutboxItems()).toHaveLength(0);

    await enqueueOutboxItem(makeItem('item-1'));
    await enqueueOutboxItem(makeItem('item-2'));
    expect(await listOutboxItems()).toHaveLength(2);

    const updated = await updateOutboxItem('item-1', { status: 'FLUSHING' });
    expect(updated?.status).toBe('FLUSHING');

    const reloaded = await listOutboxItems();
    expect(reloaded.find((x) => x.id === 'item-1')?.status).toBe('FLUSHING');

    await removeOutboxItem('item-1');
    const remaining = await listOutboxItems();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe('item-2');
  });
});
