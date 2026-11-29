import { spawn } from 'node:child_process';

const processes = [];

function start(name, cmd, args) {
  const child = spawn(cmd, args, {
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  processes.push(child);
  return child;
}

start('local-pg', 'node', ['scripts/local-pg.mjs']);

setTimeout(() => {
  start('api', 'npm', ['run', 'dev:api']);
  start('web', 'npm', ['run', 'dev:web']);
}, 2000);

function shutdown() {
  for (const proc of processes) {
    proc.kill('SIGTERM');
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
