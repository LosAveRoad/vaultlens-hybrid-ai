import type { OfflineOutboxItem } from '../types/vault';

const DB_NAME = 'vaultlens_offline_outbox_v1';
const STORE_NAME = 'escalations';
const STORAGE_FALLBACK_KEY = 'vaultlens.outbox.fallback.v1';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openOutboxDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readLocalStorageFallback(): OfflineOutboxItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineOutboxItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalStorageFallback(items: OfflineOutboxItem[]): void {
  try {
    localStorage.setItem(STORAGE_FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // Storage quota or unavailable in headless test context
  }
}

export async function listOutboxItems(): Promise<OfflineOutboxItem[]> {
  if (!hasIndexedDb()) {
    return readLocalStorageFallback().sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  try {
    const db = await openOutboxDb();
    return await new Promise<OfflineOutboxItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as OfflineOutboxItem[]).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        );
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readLocalStorageFallback();
  }
}

export async function enqueueOutboxItem(item: OfflineOutboxItem): Promise<void> {
  if (!hasIndexedDb()) {
    const items = readLocalStorageFallback().filter((x) => x.id !== item.id);
    items.unshift(item);
    writeLocalStorageFallback(items);
    return;
  }

  try {
    const db = await openOutboxDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const items = readLocalStorageFallback().filter((x) => x.id !== item.id);
    items.unshift(item);
    writeLocalStorageFallback(items);
  }
}

export async function updateOutboxItem(
  id: string,
  patch: Partial<OfflineOutboxItem>,
): Promise<OfflineOutboxItem | null> {
  const existing = (await listOutboxItems()).find((item) => item.id === id);
  if (!existing) return null;
  const updated: OfflineOutboxItem = { ...existing, ...patch };
  await enqueueOutboxItem(updated);
  return updated;
}

export async function removeOutboxItem(id: string): Promise<void> {
  if (!hasIndexedDb()) {
    const next = readLocalStorageFallback().filter((x) => x.id !== id);
    writeLocalStorageFallback(next);
    return;
  }

  try {
    const db = await openOutboxDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const next = readLocalStorageFallback().filter((x) => x.id !== id);
    writeLocalStorageFallback(next);
  }
}

export async function clearOutbox(): Promise<void> {
  writeLocalStorageFallback([]);
  if (!hasIndexedDb()) return;
  try {
    const db = await openOutboxDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup errors
  }
}
