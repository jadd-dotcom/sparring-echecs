// Export d'une sauvegarde JSON (feuille de partage du système si possible, sinon téléchargement) et import sûr
// (sauvegarde de l'état actuel d'abord, puis rechargement).
import { exportAll, importAll } from './db';
import { getMeta, putMeta } from './metaKeys';
import { backupFileName, migrateBackup, type ExportOutcome } from './lib/backup';

/** Partage de fichiers du navigateur (Web Share) : seules les deux méthodes utilisées. */
export type ShareNavigator = Pick<Navigator, 'share' | 'canShare'>;

/** Dépendances de l'export, remplaçables dans les tests. */
export interface ExportDeps {
  /** Navigateur à utiliser pour le partage ; undefined : pas de partage. Par défaut : `navigator`. */
  nav?: ShareNavigator;
  /** Téléchargement classique. Par défaut : lien `<a download>`. */
  download?: (blob: Blob, fileName: string) => void;
  /** Date utilisée pour le nom du fichier. */
  now?: () => Date;
}

/** Téléchargement classique d'un fichier par un lien `<a download>`. */
function triggerDownload(blob: Blob, fileName: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Fichier à partager si le navigateur sait partager des fichiers (`canShare` avec `files`), sinon null. */
function shareableFile(nav: ShareNavigator | undefined, json: string, fileName: string): File | null {
  if (!nav || typeof nav.share !== 'function' || typeof nav.canShare !== 'function' || typeof File === 'undefined') return null;
  const file = new File([json], fileName, { type: 'application/json' });
  try { return nav.canShare({ files: [file] }) ? file : null; } catch { return null; }
}

async function markBackup(): Promise<number> {
  const at = Date.now();
  await putMeta('lastBackupAt', at);
  return at;
}

/**
 * Export de toutes les données (format inchangé, `exportAll`). Si le navigateur sait partager un fichier, ouvre la
 * feuille de partage (sur iPad : « Enregistrer dans Fichiers ») ; feuille fermée → « annulé », `lastBackupAt` inchangé ;
 * autre erreur de partage → téléchargement classique. Sans partage : téléchargement classique.
 */
export async function exportBackup(deps: ExportDeps = {}): Promise<ExportOutcome> {
  const nav = 'nav' in deps ? deps.nav : typeof navigator === 'undefined' ? undefined : navigator;
  const download = deps.download ?? triggerDownload;
  const data = await exportAll();
  const json = JSON.stringify(data, null, 1);
  const fileName = backupFileName(deps.now?.() ?? new Date());
  const counts = { games: data.games.length, cards: data.cards.length };
  const file = shareableFile(nav, json, fileName);
  if (file) {
    try {
      await nav!.share({ files: [file] });
      return { status: 'shared', ...counts, fileName, at: await markBackup() };
    } catch (e) {
      if ((e as { name?: string } | null)?.name === 'AbortError') return { status: 'cancelled' };
      // Autre erreur (partage refusé, geste expiré…) : repli sur le téléchargement.
    }
  }
  download(new Blob([json], { type: 'application/json' }), fileName);
  return { status: 'downloaded', ...counts, fileName, at: await markBackup() };
}

/** Télécharge toutes les données en JSON et retient la date de cette sauvegarde (sauvegarde « avant-import »). */
export async function downloadBackup(label = ''): Promise<{ games: number; cards: number; at: number }> {
  const data = await exportAll();
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  triggerDownload(blob, `sparring-echecs-${new Date().toISOString().slice(0, 10)}${label ? '-' + label : ''}.json`);
  const at = Date.now();
  await putMeta('lastBackupAt', at);
  return { games: data.games.length, cards: data.cards.length, at };
}

/**
 * Import d'un fichier : sauvegarde de l'état actuel téléchargée d'abord, puis remplacement (version contrôlée, ancien
 * format migré). La date de la sauvegarde automatique est conservée après l'import.
 */
export async function safeImport(text: string): Promise<{ migratedFrom: number; games: number; cards: number }> {
  const parsed = JSON.parse(text) as unknown;
  migrateBackup(parsed); // refus (fichier invalide, version plus récente) avant toute sauvegarde ou écriture
  const before = await downloadBackup('avant-import');
  const r = await importAll(parsed);
  await putMeta('lastBackupAt', before.at);
  return r;
}

export const lastBackupAt = () => getMeta('lastBackupAt');
