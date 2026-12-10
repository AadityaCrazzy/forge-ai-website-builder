import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildDesign } from './design.js';
import { detectIndustry } from './content.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

function esc(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

export async function generateSite({ prompt, type, plan }) {
  const p = (prompt || '').trim();
  const name = inferName(p, type);
  let site;
  if (OPENAI_API_KEY) {
    try {
      site = await generateWithLLM({ prompt: p, type, plan, name });
    } catch (e) {
      console.error('LLM generation failed, falling back to design engine:', e.message);
    }
  }
  if (!site) site = generateDeterministic({ prompt: p, type, plan, name });
  return enhanceWithPython(site);
}

function generateDeterministic({ prompt, type, plan, name }) {
  return buildDesign({ prompt, type, plan, name });
}

function enhanceWithPython(site) {
  try {
    const script = path.join(__dirname, 'enhance.py');
    const input = JSON.stringify(site);
    let r = spawnSync('python', [script], { input, encoding: 'utf8', timeout: 15000, maxBuffer: 5 * 1024 * 1024 });
    if (r.error || r.status !== 0) {
      r = spawnSync('py', ['-3', script], { input, encoding: 'utf8', timeout: 15000, maxBuffer: 5 * 1024 * 1024 });
    }
    if (!r.error && r.status === 0 && r.stdout) {
      const out = JSON.parse(r.stdout);
      if (out && out.html && out.css && out.js) {
        out.design = site.design;
        return out;
      }
    } else {
      console.error('Python enhancer skipped:', r.error?.message || r.stderr || 'nonzero exit');
    }
  } catch (e) {
    console.error('Python enhancer error:', e.message);
  }
  return site;
}

async function generateWithLLM({ prompt, type, plan, name }) {
  const tier = plan === 'pro' ? 'ultra-professional' : plan === 'plus' ? 'professional' : 'clean starter';
  const industry = detectIndustry(prompt, type);
  const system = `You are a senior product designer and front-end engineer. Generate a complete, production-quality website.
Return ONLY valid JSON with keys: name, html, css, js.
Rules:
- html: full standalone HTML5 document with <!doctype html>, lang, meta viewport, title, meta description, Open Graph tags, and references to styles.css and script.js.
- css: modern responsive CSS (mobile-first), CSS variables, smooth scroll, intentional motion, prefers-reduced-motion fallback. No CSS frameworks.
- js: vanilla JS for mobile nav, scroll reveal (IntersectionObserver, only hides content when JS runs), animated counters, ripple, and one subtle interactive touch. No external libraries.
- Design: distinctive, ${tier}, high-converting, strong hierarchy, generous whitespace, accessible contrast and focus states. Avoid the generic purple-gradient AI look.
- Layout: use a specific layout archetype (split hero, centered hero, editorial hero or framed hero) and vary section rhythm; do not reuse one template for everything.
- Sections: hero, proof strip, offer/services grid, about, stats, testimonials, FAQ, contact, footer. Add gallery or pricing only when it genuinely fits the ${industry.label} category.
- Content: specific to the user's prompt and industry, no lorem ipsum, no invented awards or statistics presented as verified facts.
- Contact forms must say they are demo-only unless a real endpoint is provided.
- Accessibility: one h1, labelled form fields, visible focus, alt text on images.
- No markdown fences, no explanation, JSON only.`;
  const user = `Website type: ${type}\nIndustry: ${industry.label}\nBusiness/name hint: ${name}\nUser prompt: ${prompt}\nPlan tier: ${plan}`;
  const r = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.85,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }]
    })
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || 'LLM request failed');
  const content = data.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(content);
  if (!parsed.html || !parsed.css || !parsed.js) throw new Error('LLM response missing fields');
  return {
    name: (parsed.name || name).slice(0, 60),
    type,
    html: String(parsed.html),
    css: String(parsed.css),
    js: String(parsed.js),
    design: { source: 'llm', industry: industry.id }
  };
}

function inferName(prompt, type) {
  const m = prompt.match(/(?:for|called|named)\s+([A-Za-z0-9][A-Za-z0-9 &'\-]{2,40})/i);
  if (m) return m[1].trim();
  const words = prompt.split(/\s+/).filter(Boolean).slice(0, 3);
  if (words.length) return words.map(w => w[0]?.toUpperCase() + w.slice(1)).join(' ').slice(0, 32);
  const map = { landing: 'LaunchPad', portfolio: 'Studio North', business: 'BrightWorks', showcase: 'Showcase', interactive: 'Playground' };
  return map[type] || 'My Website';
}
