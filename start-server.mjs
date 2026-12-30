import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const port = process.env.PORT || '8080';
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const nextBin = path.resolve(process.cwd(), 'node_modules', '.bin', 'next');
const cmd = existsSync(nextBin) ? nextBin : 'npx';
const args = existsSync(nextBin)
  ? ['start', '-p', port, '-H', host]
  : ['next', 'start', '-p', port, '-H', host];

console.log(`Starting Dhaka E-BBQ 2027 on http://localhost:${port}`);

const child = spawn(cmd, args, {
  stdio: 'inherit',
  env: { ...process.env, PORT: port, HOSTNAME: host },
});

const shutdown = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
child.on('exit', (code) => process.exit(code ?? 0));
