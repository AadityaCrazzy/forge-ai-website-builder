#!/usr/bin/env node
// Usage: node scripts/set-env.mjs KEY value
// Writes or updates KEY=value in .env (creates the file if missing).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(root, '.env');

const [key, ...rest] = process.argv.slice(2);
let value = rest.join(' ').trim();

if (!key || !/^[A-Z0-9_]+$/.test(key) || !value) {
  console.error('Usage: node scripts/set-env.mjs KEY value');
  process.exit(1);
}
if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
  value = value.slice(1, -1);
}

const lines = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8').split(/\r?\n/) : [];
let found = false;
const next = lines.map(line => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return line;
  const eq = trimmed.indexOf('=');
  if (eq < 1) return line;
  if (trimmed.slice(0, eq).trim() !== key) return line;
  found = true;
  return `${key}=${value}`;
});
if (!found) {
  if (next.length && next[next.length - 1] === '') next.pop();
  next.push(`${key}=${value}`);
  next.push('');
}

fs.writeFileSync(envPath, next.join('\n'), 'utf8');
console.log(`${key} saved to .env (${value.length} chars). Restart the server to apply.`);
