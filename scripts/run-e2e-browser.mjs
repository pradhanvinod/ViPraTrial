import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';

function waitForPort(host, port, timeoutMs = 20000) {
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
          setTimeout(attempt, 300);
        }
      });
    };
    attempt();
  });
}

async function waitForHttp(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for HTTP ${url}`);
}

async function main() {
  const env = {
    ...process.env,
    PG_PORT: '55432',
    DATABASE_URL:
      'postgresql://postgres:postgres@127.0.0.1:55432/pradhans_cafe?schema=public&pgbouncer=true&connection_limit=1',
    API_PORT: '4000',
    NEXT_PUBLIC_API_URL: 'http://localhost:4000/api/v1',
  };

  const pgProc = spawn(process.execPath, ['scripts/local-pg.mjs'], { stdio: 'inherit', env });
  let apiProc = null;
  let webProc = null;

  try {
    await waitForPort('127.0.0.1', 55432);
    apiProc = spawn(process.execPath, ['apps/api/dist/src/main.js'], { stdio: 'inherit', env });
    await waitForHttp('http://127.0.0.1:4000/api/v1/health/db');

    webProc = spawn(
      process.execPath,
      ['../../node_modules/next/dist/bin/next', 'start', '-p', '3000'],
      {
        cwd: 'apps/web',
        stdio: 'inherit',
        env,
      },
    );
    await waitForHttp('http://127.0.0.1:3000');

    console.log('\n=== Running Playwright E2E & Axe Accessibility Tests ===');
    const pw = spawnSync('npm run test:e2e --workspace=apps/web', {
      stdio: 'inherit',
      shell: true,
      env,
    });
    if (pw.status !== 0) {
      throw new Error(`Playwright exited with code ${pw.status}`);
    }
  } finally {
    if (webProc) webProc.kill('SIGKILL');
    if (apiProc) apiProc.kill('SIGKILL');
    pgProc.kill('SIGKILL');
    await new Promise((r) => setTimeout(r, 800));
  }
}

main().catch((err) => {
  console.error('[e2e-runner] FAILED:', err);
  process.exit(1);
});
