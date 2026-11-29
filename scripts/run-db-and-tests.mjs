import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), '.local-pgdata');
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(dataDir, { recursive: true });

function waitForPort(host, port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.createConnection({ host, port });
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for ${host}:${port}`));
        } else {
          setTimeout(attempt, 250);
        }
      });
    };
    attempt();
  });
}

function runCmd(label, cmdLine, extraEnv = {}) {
  console.log(`\n=== [${label}] ${cmdLine} ===`);
  const res = spawnSync(cmdLine, {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...extraEnv },
  });
  if (res.status !== 0) {
    throw new Error(`[${label}] exited with code ${res.status}`);
  }
}

async function main() {
  const testEnv = {
    ...process.env,
    PG_PORT: '55432',
    DATABASE_URL:
      'postgresql://postgres:postgres@127.0.0.1:55432/pradhans_cafe?schema=public&pgbouncer=true&connection_limit=1',
  };

  const pgProc = spawn('node', ['scripts/local-pg.mjs'], {
    stdio: 'inherit',
    env: testEnv,
  });

  try {
    await waitForPort('127.0.0.1', 55432);
    runCmd('prisma:migrate', 'npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma', testEnv);
    runCmd('prisma:seed', 'npm run prisma:seed', testEnv);
    runCmd('api:unit', 'npm run test --workspace=apps/api', testEnv);
    runCmd('api:e2e', 'npm run test:e2e --workspace=apps/api', testEnv);
    runCmd('web:unit', 'npm run test --workspace=apps/web', testEnv);
  } finally {
    pgProc.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 800));
  }

  runCmd('db:backup-restore', 'node scripts/backup-restore-test.mjs', testEnv);
}

main().catch((err) => {
  console.error('\n[harness] FAILED:', err);
  process.exit(1);
});
