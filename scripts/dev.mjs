import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function readConfiguredPort() {
  if (process.env.PORT) return Number(process.env.PORT);
  const envPath = path.join(rootDir, '.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = content.match(/^PORT=(\d+)/m);
    if (match) return Number(match[1]);
  }
  return 3000;
}

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', () => resolve(false))
      .once('listening', () => {
        tester.close(() => resolve(true));
      })
      .listen(port);
  });
}

async function resolveBackendPort(preferredPort) {
  let port = preferredPort;
  while (!(await isPortAvailable(port))) {
    port += 1;
  }
  return port;
}

function prefixStream(stream, label, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`[${label}] ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`[${label}] ${buffer}\n`);
    }
  });
}

function startProcess(label, command, args, cwd, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  prefixStream(child.stdout, label, process.stdout);
  prefixStream(child.stderr, label, process.stderr);
  return child;
}

const preferredPort = readConfiguredPort();
const backendPort = await resolveBackendPort(preferredPort);
if (backendPort !== preferredPort) {
  console.log(
    `[dev] Port ${preferredPort} is in use; running backend on http://localhost:${backendPort} (proxy synced).`
  );
}

const backend = startProcess(
  'backend',
  'npm',
  ['run', 'dev'],
  path.join(rootDir, 'backend'),
  { PORT: String(backendPort) }
);

const frontend = startProcess(
  'frontend',
  'npm',
  ['start'],
  path.join(rootDir, 'frontend'),
  {
    NG_CLI_ANALYTICS: 'false',
    BACKEND_PORT: String(backendPort),
  }
);

const children = [backend, frontend];
let shuttingDown = false;

function shutdown(signal = 'SIGTERM') {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of children) {
  child.on('exit', (code) => {
    if (!shuttingDown) {
      shutdown('SIGTERM');
      process.exit(code ?? 0);
    }
  });
}
