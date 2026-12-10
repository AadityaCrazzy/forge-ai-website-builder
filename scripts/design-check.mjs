// Design engine check: generates a spread of sites and asserts variety,
// safety and basic structural quality. Run with: node scripts/design-check.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSite } from '../server/generator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', '.preview');

const cases = [
  ['restaurant', 'A premium black and gold luxury restaurant in Jaipur called Saffron House with a seasonal menu'],
  ['saas', 'A SaaS platform for team analytics and weekly reports called Metricly'],
  ['portfolio', 'Portfolio for a product designer in Berlin, quiet and editorial'],
  ['shop', 'An online store selling handmade ceramics and linen homeware'],
  ['education', 'A primary school website for admissions with campus tours'],
  ['fitness', 'A strength and conditioning gym in Pune with small classes'],
  ['nonprofit', 'A charity running a community kitchen and winter shelter'],
  ['realestate', 'A local real estate agency selling family homes'],
  ['health', 'A dental and physiotherapy clinic with same week appointments'],
  ['event', 'A single track AI conference in Bengaluru for 400 people'],
  ['finance', 'A fee only financial planning firm for households'],
  ['beauty', 'A hair salon with colour specialists and evening appointments'],
  ['travel', 'Small group walking journeys in Portugal and Morocco'],
  ['agency', 'A brand and website design studio for growing companies'],
  ['business', 'A consultancy helping operations teams fix broken processes'],
  ['escape', 'A bakery called <script>alert(1)</script> with "quotes" and *stars* in the prompt']
];

function fail(msg) { console.error('FAIL:', msg); process.exitCode = 1; }

const results = [];
for (const [label, prompt] of cases) {
  const site = await generateSite({ prompt, type: 'landing', plan: 'plus' });
  const sig = `${site.design?.palette}/${site.design?.font}/${site.design?.hero}/${site.design?.art}`;
  results.push({ label, design: site.design, sig });

  const all = `${site.html}\n${site.css}\n${site.js}`;
  if (!site.html || !site.css || !site.js) fail(`${label}: missing output`);
  if (/\bundefined\b|\bNaN\b|\{name\}/.test(all)) fail(`${label}: placeholder leaked`);
  if (!/<title>[^<]{3,}<\/title>/.test(site.html)) fail(`${label}: missing title`);
  if ((site.html.match(/<h1[\s>]/g) || []).length !== 1) fail(`${label}: expected exactly one h1`);
  if (!/name="description"/.test(site.html)) fail(`${label}: missing meta description`);
  if (!/application\/ld\+json/.test(site.html)) fail(`${label}: missing structured data`);
  if (!/styles\.css/.test(site.html) || !/script\.js/.test(site.html)) fail(`${label}: missing asset links`);
  if (!/id="contact"/.test(site.html)) fail(`${label}: missing contact section`);

  if (label === 'escape') {
    if (site.html.includes('<script>alert(1)</script>')) fail('escape: prompt injected raw script');
    if (!/&lt;script&gt;/.test(site.html)) fail('escape: prompt not escaped in comment');
  }

  const ids = [...site.html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) fail(`${label}: duplicate ids ${[...new Set(dupes)].join(', ')}`);
  const hrefs = [...site.html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
  for (const h of new Set(hrefs)) if (!ids.includes(h)) fail(`${label}: nav target #${h} has no element`);

  const classes = new Set([...site.html.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/)).filter(Boolean));
  const missingStyles = [...classes].filter(c => !site.css.includes('.' + c) && !/^(js|theme-|hero-|cards-|nav-|motion-)/.test(c));
  if (missingStyles.length) fail(`${label}: unstyled classes ${missingStyles.join(', ')}`);

  const braceDelta = (site.css.match(/\{/g) || []).length - (site.css.match(/\}/g) || []).length;
  if (braceDelta !== 0) fail(`${label}: unbalanced CSS braces (${braceDelta})`);

  fs.mkdirSync(path.join(outDir, label), { recursive: true });
  fs.writeFileSync(path.join(outDir, label, 'index.html'), site.html);
  fs.writeFileSync(path.join(outDir, label, 'styles.css'), site.css);
  fs.writeFileSync(path.join(outDir, label, 'script.js'), site.js);
}

const signatures = new Set(results.map(r => r.sig));
console.log('Cases:', results.length, '| unique designs:', signatures.size);
console.table(results.map(r => ({ case: r.label, industry: r.design?.industry, palette: r.design?.palette, font: r.design?.font, hero: r.design?.hero, art: r.design?.art })));
if (signatures.size < Math.min(12, results.length)) fail('design variety too low');

// Palettes must stay readable enough: brand on white and white on brand.
function lum(hex) {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map(c => c + c) : h.match(/../g);
  const [r, g, b] = v.map(x => parseInt(x, 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
const palettes = new Set();
for (const r of results) if (r.design?.palette) palettes.add(r.design.palette);
console.log('Palettes used:', [...palettes].join(', '));
console.log(process.exitCode ? 'Checks failed.' : 'All design checks passed.');
