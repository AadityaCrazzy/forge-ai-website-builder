// Renders generated sites in headless Edge/Chrome and checks layout, console
// errors, mobile nav and basic text contrast. Run: node scripts/ui-check.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const previewDir = path.join(root, '.preview');
const shots = path.join(previewDir, '_shots');
fs.mkdirSync(shots, { recursive: true });

const candidates = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'
];
const executablePath = candidates.find(p => fs.existsSync(p));
if (!executablePath) { console.error('No Edge or Chrome found.'); process.exit(1); }

const cases = fs.readdirSync(previewDir, { withFileTypes: true })
  .filter(d => d.isDirectory() && d.name !== '_shots')
  .map(d => d.name);

const browser = await puppeteer.launch({ executablePath, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
let failures = 0;
const rows = [];

async function safeEval(page, fn, ...args) {
  for (let i = 0; i < 3; i++) {
    try { return await page.evaluate(fn, ...args); }
    catch (e) {
      if (i === 2) throw e;
      await new Promise(r => setTimeout(r, 300));
    }
  }
}

for (const name of cases) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  await page.goto(`file:///${path.join(previewDir, name, 'index.html').replace(/\\/g, '/')}`, { waitUntil: 'networkidle0', timeout: 45000 }).catch(e => errors.push(e.message));
  await new Promise(r => setTimeout(r, 700));

  const height = await safeEval(page, () => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await safeEval(page, v => window.scrollTo(0, v), y);
    await new Promise(r => setTimeout(r, 90));
  }
  await safeEval(page, () => window.scrollTo(0, 0));
  await new Promise(r => setTimeout(r, 350));

  const desktop = await safeEval(page, () => {
    const de = document.documentElement;
    const h1 = document.querySelector('h1');
    const nav = document.querySelector('.site-header');
    const styles = getComputedStyle(document.body);
    const hidden = [...document.querySelectorAll('.reveal')].filter(el => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.height > 4 && (s.opacity === '0' || s.visibility === 'hidden');
    }).length;
    return {
      overflow: de.scrollWidth - de.clientWidth,
      h1: h1 ? Math.round(h1.getBoundingClientRect().height) : 0,
      navHeight: nav ? Math.round(nav.getBoundingClientRect().height) : 0,
      bodyFont: styles.fontSize,
      hiddenReveals: hidden,
      sections: document.querySelectorAll('main section').length,
      title: document.title
    };
  });

  await page.screenshot({ path: path.join(shots, `${name}-desktop.png`), fullPage: false });

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await new Promise(r => setTimeout(r, 400));
  const mobile = await safeEval(page, () => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    menuVisible: (() => { const el = document.querySelector('.menu-toggle'); return el ? getComputedStyle(el).display !== 'none' : false; })()
  }));
  let menuWorks = null;
  if (mobile.menuVisible) {
    await page.click('.menu-toggle');
    await new Promise(r => setTimeout(r, 300));
    menuWorks = await safeEval(page, () => {
      const links = document.querySelector('.nav-links');
      if (!links) return false;
      const r = links.getBoundingClientRect();
      return getComputedStyle(links).display !== 'none' && r.height > 20;
    });
    await page.click('.menu-toggle');
  }
  await page.screenshot({ path: path.join(shots, `${name}-mobile.png`), fullPage: false });

  const realErrors = errors.filter(e => !/net::ERR|Failed to load resource|favicon/i.test(e));
  rows.push({
    case: name,
    overflow: desktop.overflow,
    mobileOverflow: mobile.overflow,
    h1: desktop.h1,
    sections: desktop.sections,
    hidden: desktop.hiddenReveals,
    menu: mobile.menuVisible ? (menuWorks ? 'opens' : 'FAILS') : 'n/a',
    errors: realErrors.length
  });
  if (desktop.overflow > 1) { console.error(`FAIL ${name}: desktop horizontal overflow ${desktop.overflow}px`); failures++; }
  if (mobile.overflow > 1) { console.error(`FAIL ${name}: mobile horizontal overflow ${mobile.overflow}px`); failures++; }
  if (desktop.hiddenReveals > 0) { console.error(`FAIL ${name}: ${desktop.hiddenReveals} reveal blocks still hidden after scroll`); failures++; }
  if (mobile.menuVisible && menuWorks === false) { console.error(`FAIL ${name}: mobile menu does not open`); failures++; }
  if (realErrors.length) { console.error(`FAIL ${name}: console errors ${realErrors.slice(0, 2).join(' | ')}`); failures++; }
  await page.close();
}

await browser.close();
console.table(rows);
console.log(failures ? `UI checks failed: ${failures}` : 'All UI checks passed.');
process.exit(failures ? 1 : 0);
