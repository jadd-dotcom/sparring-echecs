// Export avec un navigateur simulé : feuille de partage menée à terme, fermée, indisponible, ou en erreur (repli sur le
// téléchargement). Base IndexedDB simulée (fake-indexeddb).
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, importAll, type Game } from './db';
import { exportBackup, type ShareNavigator } from './backupService';
import { getMeta } from './metaKeys';
import { BACKUP_VERSION } from './lib/backup';

const game = (id: number): Game => ({
  id, source: 'app', date: 1_700_000_000_000 + id, myColor: 'w', startFen: 'startpos', uci: ['e2e4'], san: ['e4'],
  result: '1-0', score: 1, termination: 'Mat',
});
const NOW = new Date(2026, 10, 28, 9, 5); // 28/11/2026 09:05, heure locale
const NAME = 'sparring-echecs-2026-11-28-0905.json';
const OLD_BACKUP = 1_000;

/** Navigateur simulé : `canShare` accepte les fichiers, `share` fait ce qu'on lui dit. */
function fakeNav(share: (data: ShareData) => Promise<void>, canShare = true): ShareNavigator & { shared: ShareData[] } {
  const shared: ShareData[] = [];
  return {
    shared,
    canShare: vi.fn((d?: ShareData) => canShare && !!d?.files?.length),
    share: vi.fn(async (d?: ShareData) => { shared.push(d!); await share(d!); }),
  };
}
const abort = () => Promise.reject(new DOMException('Share canceled', 'AbortError'));

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await db.games.bulkPut([game(1), game(2)]);
  await db.meta.put({ key: 'lastBackupAt', value: OLD_BACKUP });
});

describe('export : feuille de partage ou téléchargement', () => {
  it('partage disponible et abouti : fichier JSON nommé avec l’heure, lastBackupAt mis à jour, pas de téléchargement', async () => {
    const nav = fakeNav(() => Promise.resolve());
    const download = vi.fn();
    const r = await exportBackup({ nav, download, now: () => NOW });
    expect(r).toMatchObject({ status: 'shared', games: 2, cards: 0, fileName: NAME });
    expect(download).not.toHaveBeenCalled();
    const file = nav.shared[0].files![0];
    expect(file.name).toBe(NAME);
    expect(file.type).toBe('application/json');
    const json = JSON.parse(await file.text());
    expect(json.version).toBe(BACKUP_VERSION);
    expect(json.games).toHaveLength(2);
    expect(await getMeta('lastBackupAt')).toBe(r.status === 'shared' ? r.at : NaN);
    expect(await getMeta('lastBackupAt')).not.toBe(OLD_BACKUP);
  });

  it('partage annulé (feuille fermée) : « annulé », lastBackupAt inchangé, pas de téléchargement', async () => {
    const nav = fakeNav(abort);
    const download = vi.fn();
    const r = await exportBackup({ nav, download, now: () => NOW });
    expect(r).toEqual({ status: 'cancelled' });
    expect(download).not.toHaveBeenCalled();
    expect(await getMeta('lastBackupAt')).toBe(OLD_BACKUP);
  });

  it('partage indisponible (pas d’API, ou fichiers refusés par canShare) : téléchargement classique', async () => {
    for (const nav of [undefined, fakeNav(() => Promise.resolve(), false), { canShare: undefined, share: undefined } as unknown as ShareNavigator]) {
      await db.meta.put({ key: 'lastBackupAt', value: OLD_BACKUP });
      const download = vi.fn();
      const r = await exportBackup({ nav, download, now: () => NOW });
      expect(r).toMatchObject({ status: 'downloaded', games: 2, cards: 0, fileName: NAME });
      expect(download).toHaveBeenCalledTimes(1);
      expect(download.mock.calls[0][1]).toBe(NAME);
      expect(nav && 'shared' in nav ? (nav as { shared: unknown[] }).shared : []).toHaveLength(0);
      expect(await getMeta('lastBackupAt')).not.toBe(OLD_BACKUP);
    }
  });

  it('erreur de partage autre qu’une annulation : repli sur le téléchargement', async () => {
    for (const err of [new DOMException('No user activation', 'NotAllowedError'), new TypeError('boom'), 'texte']) {
      await db.meta.put({ key: 'lastBackupAt', value: OLD_BACKUP });
      const nav = fakeNav(() => Promise.reject(err));
      const download = vi.fn();
      const r = await exportBackup({ nav, download, now: () => NOW });
      expect(nav.share).toHaveBeenCalledTimes(1);
      expect(r).toMatchObject({ status: 'downloaded', fileName: NAME });
      expect(download).toHaveBeenCalledTimes(1);
      expect(await getMeta('lastBackupAt')).not.toBe(OLD_BACKUP);
    }
  });

  it('le fichier exporté (partagé ou téléchargé) s’importe à l’identique, quel que soit son nom', async () => {
    const before = await db.games.toArray();
    const nav = fakeNav(() => Promise.resolve());
    await exportBackup({ nav, now: () => NOW });
    let blob: Blob | null = null;
    await exportBackup({ nav: undefined, download: (b) => { blob = b; }, now: () => NOW });
    for (const text of [await nav.shared[0].files![0].text(), await blob!.text()]) {
      await Promise.all(db.tables.map((t) => t.clear()));
      const r = await importAll(JSON.parse(text));
      expect(r).toMatchObject({ migratedFrom: BACKUP_VERSION, games: 2 });
      expect(await db.games.toArray()).toEqual(before);
    }
  });
});
