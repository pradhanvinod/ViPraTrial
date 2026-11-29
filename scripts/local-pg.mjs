import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), '.local-pgdata');
fs.mkdirSync(dataDir, { recursive: true });

const port = Number(process.env.PG_PORT || 5432);
const host = process.env.PG_HOST || '127.0.0.1';

async function main() {
  const db = new PGlite(dataDir);
  await db.waitReady;
  await db.exec('CREATE DATABASE pradhans_cafe;').catch(() => {});

  const server = new PGLiteSocketServer({
    db,
    port,
    host,
    maxConnections: 20,
  });

  await server.start();
  console.log(`[local-pg] PGlite PostgreSQL TCP server listening on ${host}:${port} (data: ${dataDir})`);

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[local-pg] Failed to start:', err);
  process.exit(1);
});
