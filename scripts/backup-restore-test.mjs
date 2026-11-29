import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Verifies database backup and restoration using PGlite dumpDataDir / restore
 * when testing locally without native pg_dump/pg_restore.
 */
async function main() {
  const srcDir = path.resolve(process.cwd(), '.local-pgdata');
  const backupFile = path.resolve(process.cwd(), '.local-pgdata-backup.tar.gz');

  if (!fs.existsSync(srcDir)) {
    throw new Error('No .local-pgdata directory found to back up.');
  }

  console.log('[backup-test] Opening source database...');
  const srcDb = new PGlite(srcDir);
  await srcDb.waitReady;

  const beforeCountRes = await srcDb.query('SELECT COUNT(*)::int AS cnt FROM "Product";');
  const beforeCount = beforeCountRes.rows[0]?.cnt ?? 0;

  console.log(`[backup-test] Taking compressed data-dir dump (${beforeCount} products)...`);
  const dumpBlob = await srcDb.dumpDataDir('gzip');
  const arrayBuf = await dumpBlob.arrayBuffer();
  fs.writeFileSync(backupFile, Buffer.from(arrayBuf));
  await srcDb.close();

  console.log('[backup-test] Restoring dump into isolated verification PGlite instance...');
  const restoredBlob = new Blob([fs.readFileSync(backupFile)], { type: 'application/gzip' });
  const restoredDb = await PGlite.create({ loadDataDir: restoredBlob });
  await restoredDb.waitReady;

  const afterCountRes = await restoredDb.query('SELECT COUNT(*)::int AS cnt FROM "Product";');
  const afterCount = afterCountRes.rows[0]?.cnt ?? 0;
  await restoredDb.close();

  fs.unlinkSync(backupFile);

  if (afterCount !== beforeCount || afterCount === 0) {
    throw new Error(`Backup verification mismatch: before=${beforeCount}, after=${afterCount}`);
  }

  console.log(
    `[backup-test] SUCCESS: Restored database verified (${afterCount} products intact).`,
  );
}

main().catch((err) => {
  console.error('[backup-test] FAILED:', err);
  process.exit(1);
});
