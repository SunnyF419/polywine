import { spawn } from 'node:child_process';

const run = (command, args, name) => {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, API_BASE_URL: process.env.API_BASE_URL || 'http://localhost:8787' }
  });
  child.on('exit', (code) => {
    if (code && !shuttingDown) process.exit(code);
  });
  return child;
};

let shuttingDown = false;
const api = run('node', ['server/index.mjs'], 'api');
const web = run('npx', ['vite'], 'web');

const shutdown = () => {
  shuttingDown = true;
  api.kill();
  web.kill();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
