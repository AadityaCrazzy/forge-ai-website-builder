import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

const DEFAULT_DB = {
  users: [],          // {id,email,name,picture,googleSub,plan,createdAt}
  sessions: [],       // {id,userId,createdAt,expiresAt}
  subscriptions: [],   // {id,userId,plan,status,currentPeriodStart,currentPeriodEnd,provider,providerRef,updatedAt}
  transactions: [],   // {id,userId,plan,amountInr,status,provider,providerRef,createdAt,updatedAt,note}
  webhookEvents: [],  // {id,event,receivedAt} for verified Razorpay event deduplication
  projects: [],       // {id,userId,name,type,prompt,html,css,js,createdAt,updatedAt}
  usage: []           // {id,userId,plan,periodKey,websitesGenerated,countedProjectIds[]}
};

function ensure() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2));
}

function read() {
  ensure();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const data = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_DB), ...data };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

function write(data) {
  ensure();
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DB_PATH);
}

export function uid(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

export function now() { return new Date().toISOString(); }

export function periodKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  // handle month rollover
  if (d.getDate() < day) d.setDate(0);
  return d;
}

export function db() {
  return {
    read,
    write,
    tx(fn) {
      const data = read();
      const result = fn(data);
      write(data);
      return result;
    }
  };
}
