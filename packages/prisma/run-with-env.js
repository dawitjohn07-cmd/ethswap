const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const rootEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(rootEnvPath);
}

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error('Usage: node run-with-env.js <command> [...args]');
  process.exit(1);
}

const result = spawnSync(cmd, args, {
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

process.exit(result.status ?? 1);
