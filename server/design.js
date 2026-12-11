// Forge design engine: turns one prompt into a site with its own palette,
// typography, layout archetype, section order and copy. Deterministic for the
// same prompt so regenerating a project does not silently change it.
import { detectIndustry, buildContent } from './content.js';

const PALETTES = {
  ember:     { bg:'#fbf7f2', surface:'#ffffff', ink:'#241a15', muted:'#6f625a', brand:'#b8432b', brand2:'#e39a3b', accent:'#2f7d5c' },
  midnight:  { dark:true, bg:'#0a0e16', surface:'#121927', ink:'#eef3ff', muted:'#98a5bd', brand:'#7c5cff', brand2:'#2ee9a6', accent:'#ff7ab6' },
  harbor:    { bg:'#f5f8fc', surface:'#ffffff', ink:'#101d2e', muted:'#5c6c82', brand:'#1f5bd6', brand2:'#38bdd8', accent:'#f0a02a' },
  grove:     { bg:'#f6faf5', surface:'#ffffff', ink:'#17271b', muted:'#5a7261', brand:'#26724a', brand2:'#8cc152', accent:'#d98324' },
  sand:      { bg:'#faf7f1', surface:'#ffffff', ink:'#26221b', muted:'#6f6a5e', brand:'#8a6a3f', brand2:'#c7a76a', accent:'#3f5f52' },
  ink:       { bg:'#f7f6f4', surface:'#ffffff', ink:'#141414', muted:'#606060', brand:'#1c1c1c', brand2:'#7a7a7a', accent:'#c2452d' },
  bloom:     { bg:'#fdf6f6', surface:'#ffffff', ink:'#2a1a20', muted:'#7a6168', brand:'#b23a5b', brand2:'#e08a9b', accent:'#4f6b8a' },
  noir:      { dark:true, bg:'#0c0b0a', surface:'#171513', ink:'#f4efe6', muted:'#a99f90', brand:'#c9a227', brand2:'#e6d9b8', accent:'#7f8f7a' },
  cobalt:    { bg:'#f4f7ff', surface:'#ffffff', ink:'#101a33', muted:'#5a6884', brand:'#2340d8', brand2:'#4fc3f7', accent:'#ffcc33' },
  frost:     { bg:'#f4f7f8', surface:'#ffffff', ink:'#142026', muted:'#5b6f77', brand:'#28657f', brand2:'#63b3c4', accent:'#d9a441' },
  citrus:    { bg:'#fdfaf3', surface:'#ffffff', ink:'#241f16', muted:'#6f6757', brand:'#d6541f', brand2:'#f0b429', accent:'#4c7a3f' },
  charcoal:  { dark:true, bg:'#111111', surface:'#1b1b1b', ink:'#f5f2ec', muted:'#a8a29a', brand:'#e0603a', brand2:'#e8b04b', accent:'#8fae94' }
};

const FONTS = {
  editorial: { heading:'"Fraunces", Georgia, serif', body:'"Inter", system-ui, sans-serif', google:'Fraunces:opsz,wght@9..144,500;600;700&family=Inter:wght@400;500;600' },
  modern:    { heading:'"Space Grotesk", system-ui, sans-serif', body:'"Inter", system-ui, sans-serif', google:'Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600' },
  classic:   { heading:'"Libre Baskerville", Georgia, serif', body:'"Source Sans 3", system-ui, sans-serif', google:'Libre+Baskerville:wght@400;700&family=Source+Sans+3:wght@400;500;600' },
  display:   { heading:'"Syne", system-ui, sans-serif', body:'"Manrope", system-ui, sans-serif', google:'Syne:wght@600;700;800&family=Manrope:wght@400;500;600' },
  grotesk:   { heading:'"Bricolage Grotesque", system-ui, sans-serif', body:'"Inter", system-ui, sans-serif', google:'Bricolage+Grotesque:opsz,wght@12..96,500;600;700&family=Inter:wght@400;500;600' },
  warm:      { heading:'"Instrument Serif", Georgia, serif', body:'"Work Sans", system-ui, sans-serif', google:'Instrument+Serif:ital@0;1&family=Work+Sans:wght@400;500;600' }
};

const ARTS = ['mock', 'bento', 'rings', 'stack', 'wordmark', 'globe', 'grid', 'orbit'];
const HEROES = ['split', 'centered', 'editorial', 'frame', 'masonry', 'portrait'];
const NAVS = ['underline', 'pill', 'bordered', 'floating', 'minimal'];
const CARDS = ['solid', 'outline', 'glass', 'elevated', 'borderless'];

function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Prompt colour words should beat the seeded pick: "black and gold" must look black and gold.
const PALETTE_CUES = [
  [/\b(black and white|monochrome|grayscale|greyscale)\b/, 'ink'],
  [/\b(black|gold|golden|luxury|premium|opulent|elegant|fine dining)\b/, 'noir'],
  [/\b(pink|rose|blush|beauty|spa|salon)\b/, 'bloom'],
  [/\b(green|organic|eco|sustainable|forest|nature)\b/, 'grove'],
  [/\b(blue|ocean|coastal|corporate|trust)\b/, 'harbor'],
  [/\b(teal|mint|fresh|clinical|medical)\b/, 'frost'],
  [/\b(purple|violet|indigo|night)\b/, 'midnight'],
  [/\b(orange|citrus|sunny|bright|playful)\b/, 'citrus'],
  [/\b(warm|terracotta|rust|coral|earthy)\b/, 'ember'],
  [/\b(sand|beige|natural|linen|ceramic)\b/, 'sand'],
  [/\b(cobalt|electric|neon|cyber|tech)\b/, 'cobalt'],
  [/\b(charcoal|slate|dark mode|graphite)\b/, 'charcoal'],
  [/\b(red|passion|bold|fire|energy)\b/, 'ember']
];
function paletteFromPrompt(prompt, fallback) {
  const p = String(prompt || '').toLowerCase();
  for (const [re, key] of PALETTE_CUES) if (re.test(p) && PALETTES[key]) return key;
  return fallback;
}

const FONT_CUES = [
  [/\b(luxury|elegant|editorial|restaurant|magazine|heritage|law|finance)\b/, 'editorial'],
  [/\b(tech|saas|analytics|startup|dashboard|software|platform)\b/, 'modern'],
  [/\b(playful|bold|creative|studio|agency|music|conference)\b/, 'display'],
  [/\b(classic|traditional|school|academic|clinic)\b/, 'classic'],
  [/\b(warm|human|handmade|bakery|wellness)\b/, 'warm'],
  [/\b(grotesk|swiss|neutral|technical|minimal)\b/, 'grotesk']
];
function fontFromPrompt(prompt, fallback) {
  const p = String(prompt || '').toLowerCase();
  for (const [re, key] of FONT_CUES) if (re.test(p) && FONTS[key]) return key;
  return fallback;
}

function rngFrom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function esc(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}
function rich(s = '') {
  return esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
function slug(s = '') {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'website';
}
function titleCase(s = '') {
  return String(s).replace(/\b\w/g, c => c.toUpperCase());
}

const INDUSTRY_TITLES = {
  saas: 'SaaS',
  realestate: 'Real Estate',
  nonprofit: 'Nonprofit',
  beauty: 'Beauty & Wellness',
  fitness: 'Fitness & Training',
  health: 'Health & Clinic',
  education: 'Education',
  restaurant: 'Restaurant',
  shop: 'Shop',
  agency: 'Creative Studio',
  portfolio: 'Portfolio',
  travel: 'Travel',
  finance: 'Finance',
  event: 'Events',
  business: 'Business',
  blog: 'Blog',
  documentation: 'Documentation',
  booking: 'Bookings',
  community: 'Community'
};

function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const ICONS = [
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 6.2 6.7.5-5.1 4.3 1.6 6.5L12 17l-5.8 3.5 1.6-6.5L2.7 9.7l6.7-.5L12 3z"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.5v9M7.5 12h9"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.4"/><rect x="13" y="4" width="7" height="7" rx="1.4"/><rect x="4" y="13" width="7" height="7" rx="1.4"/><path d="M16.5 13v7M13 16.5h7"/></svg>'
];

export function buildDesign({ prompt, type, plan, name }) {
  const industry = detectIndustry(prompt, type);
  const seed = hash(`${prompt}|${type}|${industry.id}`);
  const rng = rngFrom(seed);
  const paletteKey = paletteFromPrompt(prompt, pick(rng, industry.palettes));
  const palette = PALETTES[paletteKey] || PALETTES.harbor;
  const font = FONTS[fontFromPrompt(prompt, pick(rng, industry.fonts))] || FONTS.modern;

  const tokens = {
    paletteKey,
    palette,
    dark: !!palette.dark,
    font,
    hero: pick(rng, HEROES),
    art: pick(rng, ARTS),
    nav: pick(rng, NAVS),
    cards: pick(rng, CARDS),
    motion: pick(rng, ['balanced', 'balanced', 'calm', 'expressive']),
    radius: pick(rng, [2, 8, 14, 20, 26]),
    wrap: pick(rng, [1060, 1120, 1200]),
    numbered: rng() > 0.55,
    offerRows: rng() > 0.72,
    quoteStyle: rng() > 0.6 ? 'cards' : 'stack',
    seed
  };
  if (tokens.hero === 'frame') tokens.art = pick(rng, ['bento', 'stack']);
  if (tokens.hero === 'editorial' && tokens.art === 'bento') tokens.art = 'wordmark';

  const content = buildContent({ industry, prompt, name, rng });
  const html = buildHtml({ name, content, tokens, prompt, type });
  const css = buildCss({ tokens, content });
  const js = buildJs({ tokens });

  return {
    name: String(name || industry.label).slice(0, 60),
    type,
    html,
    css,
    js,
    design: {
      industry: industry.id,
      palette: paletteKey,
      font: Object.keys(FONTS).find(k => FONTS[k] === font) || 'modern',
      hero: tokens.hero,
      art: tokens.art,
      nav: tokens.nav,
      cards: tokens.cards,
      radius: tokens.radius,
      signature: `forge-${seed.toString(36)}`
    }
  };
}

function heroArt(tokens, content, name) {
  const letters = esc((name || 'Forge').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase());
  const short = esc(content.offers[0].t);
  const short2 = esc(content.offers[1] ? content.offers[1].t : 'Fast by default');
  const stat = content.stats[0];
  if (tokens.art === 'bento') {
    return `<div class="art art--bento" aria-hidden="true">
      <div class="bento-tile bento-tile--wide"><span class="bento-kicker">${esc(content.offersKicker)}</span><strong>${short}</strong></div>
      <div class="bento-tile"><strong>${esc(stat.v)}${esc(stat.suffix || '')}</strong><span>${esc(stat.l)}</span></div>
      <div class="bento-tile bento-tile--accent"><strong>${short2}</strong><span>${esc(content.marquee[0])}</span></div>
      <div class="bento-tile bento-tile--mono">${letters}</div>
    </div>`;
  }
  if (tokens.art === 'rings') {
    return `<div class="art art--rings" aria-hidden="true">
      <span class="ring ring-1"></span><span class="ring ring-2"></span><span class="ring ring-3"></span>
      <div class="ring-badge"><strong>${letters}</strong><span>${esc(content.marquee[0])}</span></div>
    </div>`;
  }
  if (tokens.art === 'stack') {
    return `<div class="art art--stack" aria-hidden="true">
      <div class="stack-card stack-card--back"><span>${esc(content.marquee[1] || 'Made with care')}</span></div>
      <div class="stack-card stack-card--mid"><span>${esc(content.offers[1] ? content.offers[1].t : '')}</span></div>
      <div class="stack-card stack-card--front"><strong>${letters}</strong><p>${esc(content.offers[0].t)}</p><span class="mini-bar"></span><span class="mini-bar"></span></div>
    </div>`;
  }
  if (tokens.art === 'wordmark') {
    return `<div class="art art--wordmark" aria-hidden="true">
      <span class="wordmark-ghost">${letters}</span>
      <div class="wordmark-card"><span>${esc(content.eyebrow)}</span><strong>${esc(name)}</strong></div>
      <span class="wordmark-dot"></span>
    </div>`;
  }
  if (tokens.art === 'globe') return artGlobe(tokens, content, name);
  if (tokens.art === 'grid') return artGrid(tokens, content, name);
  if (tokens.art === 'orbit') return artOrbit(tokens, content, name);
  return `<div class="art art--mock" aria-hidden="true">
    <div class="mock-window">
      <div class="mock-top"><span></span><span></span><span></span><em>${esc(slug(name))}.site</em></div>
      <div class="mock-body">
        <span class="mini-bar mini-bar--brand"></span>
        <span class="mini-bar"></span>
        <span class="mini-bar mini-bar--short"></span>
        <div class="mock-grid"><i></i><i></i><i></i><i></i></div>
      </div>
    </div>
    <div class="mock-chip"><strong>${esc(stat.v)}${esc(stat.suffix || '')}</strong><span>${esc(stat.l)}</span></div>
  </div>`;
}

function artGlobe(tokens, content, name) {
  const letters = esc((name || 'Forge').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase());
  return `<div class="art art--globe" aria-hidden="true">
    <div class="globe"><span class="globe-mark">${letters}</span>
      <span class="globe-ring ring-outer"></span><span class="globe-ring ring-inner"></span>
      <span class="globe-dot"></span><span class="globe-dot globe-dot--2"></span><span class="globe-dot globe-dot--3"></span>
    </div>
    <div class="globe-caption"><strong>${esc(content.eyebrow)}</strong><span>${esc(content.marquee[0] || '')}</span></div>
  </div>`;
}

function artGrid(tokens, content, name) {
  const letters = esc((name || 'Forge').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase());
  return `<div class="art art--grid" aria-hidden="true">
    <div class="grid-mark">${letters}</div>
    <div class="grid-cells">
      <div class="cell cell--brand"></div><div class="cell cell--accent"></div><div class="cell cell--subtle"></div>
      <div class="cell cell--subtle"></div><div class="cell cell--brand"></div><div class="cell cell--accent"></div>
      <div class="cell cell--accent"></div><div class="cell cell--subtle"></div><div class="cell cell--brand"></div>
    </div>
    <div class="grid-caption"><span>${esc(content.marquee[0] || '')}</span><span>${esc(content.marquee[1] || '')}</span></div>
  </div>`;
}

function artOrbit(tokens, content, name) {
  const letters = esc((name || 'Forge').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase());
  return `<div class="art art--orbit" aria-hidden="true">
    <div class="orbit"><span class="orbit-core">${letters}</span>
      <span class="orbit-path path-1"><span class="orbit-node"></span></span>
      <span class="orbit-path path-2"><span class="orbit-node"></span></span>
      <span class="orbit-path path-3"><span class="orbit-node"></span></span>
    </div>
    <div class="orbit-caption"><strong>${esc(content.offers[0] ? content.offers[0].t : '')}</strong></div>
  </div>`;
}

function heroSection(tokens, content, name) {
  const centered = tokens.hero === 'centered';
  const cls = `hero hero--${tokens.hero} wrap`;
  const art = heroArt(tokens, content, name);
  const points = content.about.points.map(p => `<li>${esc(p)}</li>`).join('');
  return `<section class="${cls}">
      <div class="hero-copy">
        <p class="eyebrow reveal"><span class="eyebrow-dot"></span>${esc(content.eyebrow)}</p>
        <h1 class="reveal" style="--d:.04s">${rich(content.headline)}</h1>
        <p class="lead reveal" style="--d:.08s">${esc(content.sub)}</p>
        <div class="actions reveal" style="--d:.12s">
          <a class="btn btn-primary" href="#contact">${esc(content.cta)}</a>
          <a class="btn btn-ghost" href="#offer">${esc(content.cta2)}</a>
        </div>
        <ul class="hero-points reveal" style="--d:.16s">${points}</ul>
      </div>
      <div class="hero-art reveal" style="--d:.1s">${art}</div>
    </section>`;
}

function offersSection(tokens, content, index) {
  const rows = tokens.offerRows || tokens.cards === 'outline';
  const items = content.offers.map((f, i) => rows
    ? `<li class="offer-row reveal" style="--d:${i * 0.05}s">
        <span class="offer-num">${String(i + 1).padStart(2, '0')}</span>
        <div><h3>${esc(f.t)}</h3><p>${esc(f.d)}</p></div>
        <span class="offer-arrow" aria-hidden="true">&#8599;</span>
      </li>`
    : `<article class="offer reveal" style="--d:${i * 0.05}s">
        <span class="offer-icon">${ICONS[i % ICONS.length]}</span>
        <h3>${esc(f.t)}</h3>
        <p>${esc(f.d)}</p>
      </article>`).join('');
  return `<section id="offer" class="section">
      <div class="wrap">
        <div class="section-head reveal">
          <div>
            <p class="eyebrow">${tokens.numbered ? '<span class="num">0' + (index + 1) + '</span> ' : ''}${esc(content.offersKicker)}</p>
            <h2>${esc(content.offersTitle)}</h2>
          </div>
        </div>
        <div class="${rows ? 'offers offers--rows' : 'offers'}">${items}</div>
      </div>
    </section>`;
}

function gallerySection(tokens, content, index) {
  const tiles = content.gallery.map((g, i) => `<figure class="tile reveal" style="--d:${i * 0.06}s">
        <div class="tile-art"><span>${String(i + 1).padStart(2, '0')}</span></div>
        <figcaption><strong>${esc(g.t)}</strong><span>${esc(g.d)}</span></figcaption>
      </figure>`).join('');
  return `<section id="gallery" class="section section--alt">
      <div class="wrap">
        <div class="section-head reveal">
          <div>
            <p class="eyebrow">${tokens.numbered ? '<span class="num">0' + (index + 1) + '</span> ' : ''}Selected</p>
            <h2>A closer look.</h2>
          </div>
          <p class="section-note">${esc(content.marquee.slice(0, 3).join(' · '))}</p>
        </div>
        <div class="gallery">${tiles}</div>
      </div>
    </section>`;
}

function aboutSection(tokens, content, name) {
  const points = content.about.points.map(p => `<li>${esc(p)}</li>`).join('');
  const art = heroArt({ ...tokens, art: pick(rngFrom(tokens.seed + 7), ['rings', 'stack', 'wordmark']) }, content, name);
  return `<section id="about" class="section">
      <div class="wrap about">
        <div class="about-art reveal">${art}</div>
        <div class="about-copy reveal" style="--d:.08s">
          <p class="eyebrow">About</p>
          <h2>${esc(content.about.title)}</h2>
          <p>${esc(content.about.body)}</p>
          <ul class="checklist">${points}</ul>
        </div>
      </div>
    </section>`;
}

function statsSection(tokens, content) {
  const items = content.stats.map((s, i) => `<div class="stat reveal" style="--d:${i * 0.07}s">
        <strong data-count="${esc(s.v)}">${esc(s.v)}${esc(s.suffix || '')}</strong>
        <span>${esc(s.l)}</span>
      </div>`).join('');
  return `<section class="stats-band">
      <div class="wrap stats-inner">${items}</div>
    </section>`;
}

function pricingSection(tokens, content, index) {
  if (!content.pricing) return '';
  const tiers = content.pricing.tiers.map((t, i) => `<article class="price ${t.highlight ? 'price--featured' : ''} reveal" style="--d:${i * 0.06}s">
        ${t.highlight ? '<span class="price-tag">Most chosen</span>' : ''}
        <h3>${esc(t.name)}</h3>
        <p class="price-value">${esc(t.price)}</p>
        <p class="price-note">${esc(t.note)}</p>
        <ul>${t.items.map(it => `<li>${esc(it)}</li>`).join('')}</ul>
        <a class="btn ${t.highlight ? 'btn-primary' : 'btn-ghost'}" href="#contact">${esc(t.cta)}</a>
      </article>`).join('');
  return `<section id="pricing" class="section">
      <div class="wrap">
        <div class="section-head reveal">
          <div>
            <p class="eyebrow">${tokens.numbered ? '<span class="num">0' + (index + 1) + '</span> ' : ''}Pricing</p>
            <h2>${esc(content.pricing.title)}</h2>
          </div>
          <p class="section-note">${esc(content.pricing.note)}</p>
        </div>
        <div class="prices">${tiers}</div>
      </div>
    </section>`;
}

function quotesSection(tokens, content) {
  const quotes = content.quotes.map((q, i) => `<figure class="quote reveal" style="--d:${i * 0.07}s">
        <blockquote>${esc(q.q)}</blockquote>
        <figcaption><strong>${esc(q.a)}</strong><span>${esc(q.role)}</span></figcaption>
      </figure>`).join('');
  return `<section class="section section--alt">
      <div class="wrap">
        <div class="section-head reveal">
          <div>
            <p class="eyebrow">In their words</p>
            <h2>Trusted by people who notice the details.</h2>
          </div>
        </div>
        <div class="quotes quotes--${tokens.quoteStyle}">${quotes}</div>
      </div>
    </section>`;
}

function faqSection(tokens, content) {
  const items = content.faq.map((f, i) => `<details class="faq-item reveal" style="--d:${i * 0.05}s"${i === 0 ? ' open' : ''}>
        <summary>${esc(f.q)}<span class="faq-mark" aria-hidden="true"></span></summary>
        <p>${esc(f.a)}</p>
      </details>`).join('');
  return `<section class="section">
      <div class="wrap faq-wrap">
        <div class="faq-head reveal">
          <p class="eyebrow">Questions</p>
          <h2>Answered before you ask.</h2>
        </div>
        <div class="faq-list">${items}</div>
      </div>
    </section>`;
}

function contactSection(tokens, content, name) {
  const meta = content.contactMeta.map(m => `<li>${esc(m)}</li>`).join('');
  return `<section id="contact" class="section section--contact">
      <div class="wrap contact">
        <div class="contact-copy reveal">
          <p class="eyebrow">Get in touch</p>
          <h2>${esc(content.contact.title)}</h2>
          <p>${esc(content.contact.body)}</p>
          <ul class="contact-meta">${meta}</ul>
        </div>
        <form class="contact-form reveal" id="contactForm" style="--d:.08s" data-demo="true">
          <label><span>Name</span><input type="text" name="name" placeholder="Your name" required /></label>
          <label><span>Email</span><input type="email" name="email" placeholder="you@example.com" required /></label>
          <label><span>Message</span><textarea name="message" rows="4" placeholder="A sentence or two is plenty." required></textarea></label>
          <button class="btn btn-primary" type="submit">Send message</button>
          <p class="form-note" id="formNote" role="status" aria-live="polite">This preview form is not connected yet. Add your inbox or a form service to receive messages.</p>
        </form>
      </div>
    </section>`;
}

function buildHtml({ name, content, tokens, prompt, type }) {
  const safeName = esc(name);
  const description = esc(content.sub).replace(/"/g, '&quot;').slice(0, 158);
  const industryLabel = INDUSTRY_TITLES[content.industry] || titleCase(content.industry);
  const title = `${safeName} | ${industryLabel}`;
  const hasGallery = !!content.gallery;
  const navHref = (i) => i === 0 ? '#offer' : i === 1 ? (hasGallery ? '#gallery' : '#about') : '#about';
  const navLinks = content.nav.map((n, i) => `<a href="${navHref(i)}">${esc(n)}</a>`).join('');
  const footerLinks = content.nav.map((n, i) => `<a href="${navHref(i)}">${esc(n)}</a>`).join('');
  const marquee = content.marquee.concat(content.marquee).map(w => `<span>${esc(w)}</span>`).join('');
  const galleryAfter = ['shop', 'portfolio', 'restaurant', 'travel', 'realestate', 'agency', 'beauty'].includes(content.industry);

  const order = [];
  order.push({ id: 'offers', html: (i) => offersSection(tokens, content, i) });
  if (content.gallery && galleryAfter) order.push({ id: 'gallery', html: (i) => gallerySection(tokens, content, i) });
  order.push({ id: 'about', html: () => aboutSection(tokens, content, name) });
  order.push({ id: 'stats', html: () => statsSection(tokens, content) });
  if (content.gallery && !galleryAfter) order.push({ id: 'gallery', html: (i) => gallerySection(tokens, content, i) });
  if (content.pricing) order.push({ id: 'pricing', html: (i) => pricingSection(tokens, content, i) });
  order.push({ id: 'quotes', html: () => quotesSection(tokens, content) });
  order.push({ id: 'faq', html: () => faqSection(tokens, content) });
  const bodySections = order.map((s, i) => s.html(i)).join('\n');

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': content.schema,
    name: String(name),
    description: content.sub.slice(0, 200)
  }).replace(/</g, '\\u003c');

  const themeColor = tokens.palette.brand;

  return `<!doctype html>
<html lang="en" class="${tokens.dark ? 'theme-dark' : 'theme-light'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${description}" />
<meta name="robots" content="index, follow" />
<meta name="theme-color" content="${themeColor}" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:site_name" content="${safeName}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='${encodeURIComponent(themeColor)}'/%3E%3Ctext x='16' y='22' font-family='sans-serif' font-size='16' font-weight='700' fill='white' text-anchor='middle'%3E${esc((name || 'F')[0].toUpperCase())}%3C/text%3E%3C/svg%3E" />
<script>document.documentElement.classList.add('js');</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${tokens.font.google}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css" />
<script type="application/ld+json">${jsonLd}</script>
</head>
<body class="hero-${tokens.hero} cards-${tokens.cards} nav-${tokens.nav} motion-${tokens.motion}">
<!-- Generated by Forge from: ${esc(prompt).slice(0, 180)} -->
<a class="skip" href="#main">Skip to content</a>
<header class="site-header" id="top">
  <nav class="nav wrap" aria-label="Main">
    <a class="brand" href="#top"><span class="brand-mark" aria-hidden="true">${esc((name || 'F')[0].toUpperCase())}</span><span>${safeName}</span></a>
    <button class="menu-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links"><span></span><span></span></button>
    <div class="nav-links" id="nav-links">
      ${navLinks}
      <a href="#contact" class="nav-cta">${esc(content.cta)}</a>
    </div>
  </nav>
</header>

<main id="main">
  ${heroSection(tokens, content, name)}

  <div class="marquee" aria-hidden="true"><div class="marquee-track">${marquee}</div></div>

${bodySections}
${contactSection(tokens, content, name)}
</main>

<footer class="footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <a class="brand" href="#top"><span class="brand-mark" aria-hidden="true">${esc((name || 'F')[0].toUpperCase())}</span><span>${safeName}</span></a>
      <p>${esc(content.contact.body)}</p>
    </div>
    <div class="footer-col">
      <h3>Explore</h3>
      ${footerLinks}
    </div>
    <div class="footer-col">
      <h3>Details</h3>
      ${content.contactMeta.map(m => `<span>${esc(m)}</span>`).join('')}
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>&copy; <span id="year"></span> ${safeName}. All rights reserved.</span>
    <a href="#top" class="back-top">Back to top &uarr;</a>
  </div>
</footer>
<script src="script.js"></script>
</body>
</html>`;
}

function buildCss({ tokens, content }) {
  const p = tokens.palette;
  const shadow = tokens.dark ? '0 18px 50px rgba(0,0,0,.45)' : '0 18px 50px rgba(20,20,30,.10)';
  const shadowSm = tokens.dark ? '0 8px 24px rgba(0,0,0,.35)' : '0 8px 24px rgba(20,20,30,.06)';
  const radius = tokens.radius;
  const motion = tokens.motion;

  return `/* Theme: ${tokens.paletteKey} / ${tokens.font.heading.split(',')[0]} / radius ${radius} */
:root {
  --bg: ${p.bg};
  --surface: ${p.surface};
  --ink: ${p.ink};
  --muted: ${p.muted};
  --brand: ${p.brand};
  --brand-2: ${p.brand2};
  --accent: ${p.accent};
  --line: color-mix(in srgb, var(--ink) 12%, transparent);
  --line-soft: color-mix(in srgb, var(--ink) 7%, transparent);
  --radius: ${radius}px;
  --radius-sm: ${Math.max(2, Math.round(radius * 0.55))}px;
  --radius-lg: ${Math.round(radius * 1.6)}px;
  --wrap: ${tokens.wrap}px;
  --font-head: ${tokens.font.heading};
  --font-body: ${tokens.font.body};
  --shadow: ${shadow};
  --shadow-sm: ${shadowSm};
  --ease: cubic-bezier(.22, 1, .36, 1);
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 90px; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 17px;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}
img, svg { max-width: 100%; display: block; }
a { color: inherit; text-decoration: none; }
p { margin: 0 0 1.05rem; }
h1, h2, h3 { margin: 0 0 .8rem; line-height: 1.08; letter-spacing: -.02em; font-family: var(--font-head); font-weight: 650; }
h1 { font-size: clamp(2.5rem, 6.2vw, 4.6rem); letter-spacing: -.035em; }
h2 { font-size: clamp(1.7rem, 3.6vw, 2.7rem); }
h3 { font-size: 1.08rem; letter-spacing: -.01em; }
h1 em { font-style: italic; color: var(--brand); }
.theme-dark h1 em { color: var(--brand-2); }
.wrap { width: min(var(--wrap), calc(100% - 44px)); margin: 0 auto; }
.eyebrow { display: inline-flex; align-items: center; gap: 9px; font-size: .74rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--brand); margin: 0 0 14px; }
.theme-dark .eyebrow { color: var(--brand-2); }
.eyebrow-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; display: inline-block; }
.eyebrow .num { opacity: .5; font-variant-numeric: tabular-nums; }
.skip { position: absolute; left: -9999px; top: 0; background: var(--ink); color: var(--bg); padding: 10px 16px; border-radius: 8px; z-index: 200; }
.skip:focus { left: 14px; top: 12px; }

/* Header */
.site-header { position: sticky; top: 0; z-index: 60; background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(14px) saturate(140%); border-bottom: 1px solid var(--line-soft); }
.nav { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 15px 0; }
.brand { display: inline-flex; align-items: center; gap: 10px; font-family: var(--font-head); font-weight: 700; font-size: 1.06rem; letter-spacing: -.02em; }
.brand-mark { display: grid; place-items: center; width: 30px; height: 30px; border-radius: ${Math.max(4, Math.round(radius * 0.7))}px; background: linear-gradient(135deg, var(--brand), var(--brand-2)); color: #fff; font-size: .85rem; font-weight: 800; }
.nav-links { display: flex; align-items: center; gap: 24px; }
.nav-links a { font-size: .93rem; font-weight: 500; color: var(--muted); }
.nav-links a:hover { color: var(--ink); }
.nav-cta { color: var(--bg) !important; background: var(--ink); padding: 10px 18px; border-radius: 999px; font-weight: 600; }
.nav-pill .nav-cta { background: var(--brand); color: #fff !important; }
.nav-bordered .nav-cta { background: transparent; color: var(--ink) !important; border: 1px solid var(--ink); }
.nav-underline .nav-links a:not(.nav-cta) { position: relative; }
.nav-underline .nav-links a:not(.nav-cta)::after { content:""; position:absolute; left:0; bottom:-6px; height:2px; width:100%; background: var(--brand); transform: scaleX(0); transform-origin: left; transition: transform .3s var(--ease); }
.nav-underline .nav-links a:not(.nav-cta):hover::after { transform: scaleX(1); }
.menu-toggle { display: none; width: 42px; height: 42px; border: 1px solid var(--line); border-radius: 999px; background: transparent; cursor: pointer; position: relative; }
.menu-toggle span { position: absolute; left: 12px; right: 12px; height: 1.6px; background: var(--ink); transition: transform .25s var(--ease), opacity .2s; }
.menu-toggle span:first-child { top: 17px; }
.menu-toggle span:last-child { top: 23px; }
.menu-toggle[aria-expanded="true"] span:first-child { transform: translateY(3px) rotate(45deg); }
.menu-toggle[aria-expanded="true"] span:last-child { transform: translateY(-3px) rotate(-45deg); }

/* Buttons */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 14px 26px; border-radius: 999px; border: 1px solid transparent; font-family: inherit; font-size: .95rem; font-weight: 650; cursor: pointer; transition: transform .25s var(--ease), box-shadow .25s var(--ease), background .25s, color .25s; }
.btn:hover { transform: translateY(-2px); }
.btn:active { transform: translateY(0) scale(.99); }
.btn:focus-visible { outline: 3px solid var(--brand); outline-offset: 3px; }
.btn-primary { background: linear-gradient(135deg, var(--brand), var(--brand-2)); color: #fff; box-shadow: 0 10px 30px color-mix(in srgb, var(--brand) 28%, transparent); position: relative; overflow: hidden; }
.btn-primary:hover { box-shadow: 0 16px 36px color-mix(in srgb, var(--brand) 34%, transparent); }
.btn-primary::after { content:""; position: absolute; inset: 0 auto 0 -70%; width: 45%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.32), transparent); transform: skewX(-18deg); transition: left .6s var(--ease); }
.btn-primary:hover::after { left: 130%; }
.btn-ghost { border-color: var(--line); color: var(--ink); background: transparent; }
.btn-ghost:hover { border-color: var(--ink); }
.ripple { position: absolute; border-radius: 50%; transform: scale(0); background: rgba(255,255,255,.45); animation: ripple .6s linear; pointer-events: none; }
@keyframes ripple { to { transform: scale(4); opacity: 0; } }

/* Hero */
.hero { padding: 78px 0 60px; display: grid; gap: 46px; align-items: center; }
.hero--split { grid-template-columns: 1.05fr .95fr; min-height: calc(88vh - 80px); }
.hero--editorial { grid-template-columns: .95fr 1.05fr; align-items: end; padding-top: 64px; }
.hero--editorial h1 { font-size: clamp(2.8rem, 7vw, 5.4rem); }
.hero--centered { display: block; text-align: center; padding-top: 92px; }
.hero--centered .hero-copy { max-width: 840px; margin: 0 auto; }
.hero--centered .actions, .hero--centered .hero-points { justify-content: center; }
.hero--centered .hero-art { margin-top: 54px; }
.hero--frame { grid-template-columns: 1fr; padding-top: 66px; }
.hero--frame .hero-copy { max-width: 760px; }
.lead { font-size: clamp(1.02rem, 1.5vw, 1.16rem); color: var(--muted); max-width: 590px; margin-bottom: 26px; }
.hero--centered .lead { margin-left: auto; margin-right: auto; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 26px; }
.hero-points { display: flex; flex-wrap: wrap; gap: 10px 22px; padding: 0; margin: 0; list-style: none; }
.hero-points li { position: relative; padding-left: 20px; font-size: .87rem; color: var(--muted); }
.hero-points li::before { content:""; position: absolute; left: 0; top: .5em; width: 8px; height: 8px; border-radius: 2px; background: var(--brand); transform: rotate(45deg); }
.theme-dark .hero-points li::before { background: var(--brand-2); }
.hero-art { position: relative; }

/* Hero art */
.art { position: relative; }
.art--mock { padding: 16px 0 0 16px; }
.mock-window { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); box-shadow: var(--shadow); overflow: hidden; transform: rotate(-1.6deg); transition: transform .5s var(--ease); }
.hero-art:hover .mock-window { transform: rotate(0) translateY(-6px); }
.mock-top { display: flex; align-items: center; gap: 7px; padding: 13px 16px; border-bottom: 1px solid var(--line-soft); }
.mock-top span { width: 9px; height: 9px; border-radius: 50%; background: var(--line); }
.mock-top em { margin-left: auto; font-style: normal; font-size: .72rem; color: var(--muted); }
.mock-body { padding: 30px 26px 34px; }
.mini-bar { display: block; height: 11px; border-radius: 99px; background: var(--line); margin-bottom: 11px; }
.mini-bar--brand { width: 62%; background: linear-gradient(90deg, var(--brand), var(--brand-2)); height: 15px; }
.mini-bar--short { width: 40%; }
.mock-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 22px; }
.mock-grid i { height: 74px; border-radius: var(--radius-sm); background: linear-gradient(135deg, color-mix(in srgb, var(--brand) 16%, var(--surface)), color-mix(in srgb, var(--brand-2) 14%, var(--surface))); }
.mock-chip { position: absolute; right: 0; bottom: -18px; background: var(--ink); color: var(--bg); border-radius: var(--radius-sm); padding: 14px 18px; box-shadow: var(--shadow-sm); display: grid; gap: 2px; }
.mock-chip strong { font-family: var(--font-head); font-size: 1.3rem; }
.mock-chip span { font-size: .7rem; opacity: .75; max-width: 120px; line-height: 1.3; }

.art--bento { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; transform: rotate(1deg); }
.bento-tile { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); padding: 20px; min-height: 132px; display: flex; flex-direction: column; justify-content: flex-end; gap: 5px; box-shadow: var(--shadow-sm); }
.bento-tile strong { font-family: var(--font-head); font-size: 1.16rem; line-height: 1.15; }
.bento-tile span { font-size: .76rem; color: var(--muted); }
.bento-tile--wide { grid-column: span 2; background: linear-gradient(135deg, color-mix(in srgb, var(--brand) 14%, var(--surface)), color-mix(in srgb, var(--brand-2) 12%, var(--surface))); min-height: 112px; }
.bento-tile--accent { background: var(--ink); color: var(--bg); }
.bento-tile--accent span { color: color-mix(in srgb, var(--bg) 70%, transparent); }
.bento-tile--mono { background: transparent; border-style: dashed; justify-content: center; align-items: center; font-family: var(--font-head); font-size: 2rem; color: var(--brand); }
.bento-kicker { font-size: .68rem; letter-spacing: .14em; text-transform: uppercase; color: var(--brand); font-weight: 700; }

.art--rings { display: grid; place-items: center; min-height: 380px; }
.ring { position: absolute; border-radius: 50%; border: 1px solid var(--line); }
.ring-1 { width: 300px; height: 300px; background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--brand) 22%, transparent), transparent 70%); }
.ring-2 { width: 220px; height: 220px; border-color: color-mix(in srgb, var(--brand) 35%, transparent); }
.ring-3 { width: 130px; height: 130px; background: linear-gradient(140deg, var(--brand), var(--brand-2)); opacity: .2; border: 0; }
.ring-badge { position: relative; text-align: center; background: var(--surface); border: 1px solid var(--line); border-radius: 999px; padding: 26px 30px; box-shadow: var(--shadow-sm); }
.ring-badge strong { display: block; font-family: var(--font-head); font-size: 1.7rem; color: var(--brand); }
.ring-badge span { font-size: .68rem; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }

.art--stack { min-height: 380px; }
.stack-card { position: absolute; border-radius: var(--radius-lg); border: 1px solid var(--line); background: var(--surface); box-shadow: var(--shadow-sm); }
.stack-card--back { inset: 8% 4% auto auto; width: 62%; height: 52%; transform: rotate(6deg); background: linear-gradient(150deg, color-mix(in srgb, var(--brand-2) 20%, var(--surface)), var(--surface)); }
.stack-card--mid { inset: 22% auto auto 2%; width: 58%; height: 46%; transform: rotate(-5deg); background: color-mix(in srgb, var(--brand) 10%, var(--surface)); }
.stack-card--front { inset: 34% 8% auto 14%; padding: 24px; width: 68%; }
.stack-card--front strong { font-family: var(--font-head); font-size: 1.9rem; color: var(--brand); display: block; }
.stack-card--front p { font-size: .9rem; margin: 4px 0 14px; }
.stack-card--back span, .stack-card--mid span { position: absolute; bottom: 16px; left: 20px; font-size: .74rem; color: var(--muted); }

.art--wordmark { min-height: 360px; display: grid; place-items: center; }
.wordmark-ghost { font-family: var(--font-head); font-size: clamp(9rem, 20vw, 15rem); line-height: .8; color: color-mix(in srgb, var(--ink) 8%, transparent); position: absolute; }
.wordmark-card { position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); padding: 22px 28px; box-shadow: var(--shadow); text-align: center; }
.wordmark-card span { font-size: .7rem; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.wordmark-card strong { display: block; font-family: var(--font-head); font-size: 1.5rem; margin-top: 6px; }
.wordmark-dot { position: absolute; right: 12%; top: 18%; width: 14px; height: 14px; border-radius: 50%; background: var(--brand-2); }

/* Globe art */
.art--globe { min-height: 360px; display: grid; place-items: center; position: relative; }
.globe { position: relative; width: 200px; height: 200px; border-radius: 50%; border: 2px solid var(--line); background: radial-gradient(circle, color-mix(in srgb, var(--brand) 12%, transparent), transparent 70%); display: grid; place-items: center; }
.globe-mark { font-family: var(--font-head); font-size: 3rem; font-weight: 800; color: var(--brand); z-index: 2; }
.globe-ring { position: absolute; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--brand) 25%, transparent); }
.ring-outer { width: 140px; height: 140px; animation: orbitSpin 12s linear infinite; }
.ring-inner { width: 80px; height: 80px; border-style: dashed; animation: orbitSpin 8s linear infinite reverse; }
.globe-dot { position: absolute; border-radius: 50%; background: var(--brand-2); }
.globe-dot { width: 8px; height: 8px; top: 30%; left: 70%; animation: pulseDot 4s ease-in-out infinite; }
.globe-dot--2 { width: 6px; height: 6px; top: 65%; left: 30%; animation: pulseDot 5s ease-in-out infinite 1s; }
.globe-dot--3 { width: 5px; height: 5px; top: 15%; left: 45%; animation: pulseDot 6s ease-in-out infinite 2s; }
.globe-caption { margin-top: 18px; text-align: center; }
.globe-caption strong { display: block; font-family: var(--font-head); font-size: 1.1rem; color: var(--ink); }
.globe-caption span { font-size: .75rem; color: var(--muted); letter-spacing: .1em; text-transform: uppercase; }
@keyframes orbitSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes pulseDot { 0%, 100% { opacity: .6; transform: scale(1); } 50% { opacity: 1; transform: scale(1.3); } }

/* Grid art */
.art--grid { min-height: 360px; display: grid; place-items: center; position: relative; }
.grid-mark { font-family: var(--font-head); font-size: clamp(4rem, 10vw, 8rem); font-weight: 800; color: color-mix(in srgb, var(--ink) 15%, transparent); position: absolute; z-index: 1; }
.grid-cells { position: relative; width: 220px; height: 220px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; z-index: 2; }
.cell { aspect-ratio: 1; border-radius: var(--radius-sm); }
.cell--brand { background: linear-gradient(135deg, var(--brand), var(--brand2)); animation: cellPulse 5s ease-in-out infinite; }
.cell--accent { background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 60%, var(--brand2))); animation: cellPulse 6s ease-in-out infinite 1s; }
.cell--subtle { background: color-mix(in srgb, var(--brand) 8%, var(--surface)); animation: cellPulse 7s ease-in-out infinite 2s; }
@keyframes cellPulse { 0%, 100% { opacity: .7; transform: scale(1); } 50% { opacity: 1; transform: scale(1.05); } }
.grid-caption { margin-top: 22px; display: flex; gap: 14px; justify-content: center; font-size: .75rem; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.grid-caption span { padding: 6px 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); }

/* Orbit art */
.art--orbit { min-height: 360px; display: grid; place-items: center; position: relative; }
.orbit { position: relative; width: 200px; height: 200px; }
.orbit-core { position: absolute; inset: 50%; transform: translate(-50%, -50%); width: 56px; height: 56px; border-radius: 50%; background: linear-gradient(135deg, var(--brand), var(--brand-2)); color: #fff; font-family: var(--font-head); font-weight: 800; font-size: 1.6rem; display: grid; place-items: center; z-index: 3; box-shadow: var(--shadow-sm); }
.orbit-path { position: absolute; inset: 0; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--brand) 12%, transparent); }
.path-1 { animation: orbitSpin 10s linear infinite; }
.path-2 { width: 70%; height: 70%; left: 15%; top: 15%; animation: orbitSpin 7s linear infinite reverse; }
.path-3 { width: 40%; height: 40%; left: 30%; top: 30%; animation: orbitSpin 5s linear infinite; }
.orbit-node { position: absolute; right: -4px; top: 50%; transform: translateY(-50%); width: 8px; height: 8px; border-radius: 50%; background: var(--brand-2); box-shadow: 0 0 8px var(--brand-2); }
.orbit-caption { margin-top: 24px; text-align: center; }
.orbit-caption strong { display: block; font-family: var(--font-head); font-size: 1.1rem; color: var(--ink); }

/* Nav variants */
.nav-floating .nav-links { background: var(--surface); border: 1px solid var(--line); border-radius: 999px; padding: 4px 10px; box-shadow: var(--shadow-sm); }
.nav-floating .nav-links a { border-radius: 999px; padding: 6px 14px; }
.nav-floating .nav-links a:hover { background: color-mix(in srgb, var(--brand) 10%, transparent); color: var(--ink); }
.nav-minimal .nav-links a { padding: 4px 0; border-bottom: 2px solid transparent; transition: border-color .25s var(--ease); }
.nav-minimal .nav-links a:hover { border-bottom-color: var(--brand); color: var(--ink); }
.nav-border .nav-links a { border: 1px solid transparent; border-radius: 6px; padding: 6px 14px; transition: all .25s var(--ease); }
.nav-border .nav-links a:hover { border-color: var(--line); background: color-mix(in srgb, var(--ink) 6%, var(--bg)); }

/* Card variants */
.cards-elevated .offer { box-shadow: var(--shadow-sm); border: none; }
.cards-elevated .offer:hover { box-shadow: var(--shadow); transform: translateY(-8px); }
.cards-borderless .offer { border: none; background: transparent; padding: 20px 16px; }
.cards-borderless .offer:hover { background: color-mix(in srgb, var(--brand) 6%, var(--bg)); border-radius: var(--radius-lg); }

/* Marquee */
.marquee { overflow: hidden; border-top: 1px solid var(--line-soft); border-bottom: 1px solid var(--line-soft); padding: 16px 0; background: color-mix(in srgb, var(--surface) 60%, transparent); }
.marquee-track { display: flex; gap: 38px; width: max-content; animation: marquee 32s linear infinite; }
.marquee:hover .marquee-track { animation-play-state: paused; }
.marquee span { display: inline-flex; align-items: center; gap: 12px; font-size: .74rem; letter-spacing: .12em; text-transform: uppercase; font-weight: 650; color: var(--muted); white-space: nowrap; }
.marquee span::after { content:""; width: 5px; height: 5px; border-radius: 50%; background: var(--brand); }
@keyframes marquee { to { transform: translateX(-50%); } }

/* Sections */
.section { padding: 96px 0; }
.section--alt { background: color-mix(in srgb, var(--ink) 4%, var(--bg)); }
.section--contact { padding-bottom: 110px; }
.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 30px; margin-bottom: 42px; }
.section-head h2 { margin: 0; max-width: 620px; }
.section-note { font-size: .9rem; color: var(--muted); max-width: 280px; text-align: right; margin: 0 0 8px; }

/* Offers */
.offers { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.offer { padding: 26px 24px 28px; border-radius: var(--radius-lg); border: 1px solid var(--line-soft); background: var(--surface); box-shadow: var(--shadow-sm); transition: transform .35s var(--ease), box-shadow .35s var(--ease), border-color .35s; }
.offer:hover { transform: translateY(-6px); box-shadow: var(--shadow); border-color: color-mix(in srgb, var(--brand) 30%, transparent); }
.offer p { font-size: .9rem; color: var(--muted); margin: 0; }
.offer-icon { display: inline-grid; place-items: center; width: 40px; height: 40px; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--brand) 12%, transparent); margin-bottom: 16px; }
.offer-icon svg { width: 20px; height: 20px; fill: none; stroke: var(--brand); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.cards-outline .offer { box-shadow: none; background: transparent; }
.cards-glass .offer { background: color-mix(in srgb, var(--surface) 72%, transparent); backdrop-filter: blur(10px); }
.offers--rows { display: block; border-top: 1px solid var(--line); }
.offer-row { display: grid; grid-template-columns: 70px 1fr 30px; gap: 20px; align-items: start; padding: 26px 4px; border-bottom: 1px solid var(--line); transition: background .25s, padding .25s; }
.offer-row:hover { background: color-mix(in srgb, var(--brand) 5%, transparent); padding-left: 14px; }
.offer-row h3 { margin-bottom: 4px; }
.offer-row p { margin: 0; color: var(--muted); font-size: .93rem; max-width: 620px; }
.offer-num { font-family: var(--font-head); font-size: .8rem; color: var(--brand); letter-spacing: .1em; padding-top: 4px; }
.offer-arrow { justify-self: end; color: var(--muted); }

/* Gallery */
.gallery { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.tile { margin: 0; }
.tile-art { aspect-ratio: 4 / 3; border-radius: var(--radius-lg); border: 1px solid var(--line-soft); background: linear-gradient(150deg, color-mix(in srgb, var(--brand) 18%, var(--surface)), color-mix(in srgb, var(--brand-2) 16%, var(--surface))); position: relative; overflow: hidden; }
.tile-art::after { content:""; position: absolute; inset: auto -20% -40% 30%; height: 70%; border-radius: 50%; background: rgba(255,255,255,.18); }
.tile:nth-child(2n) .tile-art { background: linear-gradient(150deg, color-mix(in srgb, var(--accent) 20%, var(--surface)), color-mix(in srgb, var(--brand) 12%, var(--surface))); }
.tile-art span { position: absolute; left: 16px; top: 14px; font-size: .7rem; letter-spacing: .12em; color: color-mix(in srgb, var(--ink) 55%, transparent); }
.tile figcaption { display: flex; justify-content: space-between; gap: 10px; padding: 14px 4px 0; font-size: .86rem; }
.tile figcaption span { color: var(--muted); }

/* About */
.about { display: grid; grid-template-columns: .95fr 1.05fr; gap: 64px; align-items: center; }
.about-art { min-height: 340px; }
.about-art .art { min-height: 340px; }
.about-copy p { color: var(--muted); }
.checklist { list-style: none; padding: 0; margin: 22px 0 0; display: grid; gap: 11px; }
.checklist li { position: relative; padding-left: 26px; font-size: .94rem; }
.checklist li::before { content:""; position: absolute; left: 0; top: .42em; width: 14px; height: 8px; border-left: 2px solid var(--brand); border-bottom: 2px solid var(--brand); transform: rotate(-45deg); }

/* Stats band */
.stats-band { background: var(--ink); color: var(--bg); padding: 58px 0; }
.theme-dark .stats-band { background: color-mix(in srgb, var(--surface) 92%, var(--brand)); color: var(--ink); }
.stats-inner { display: grid; grid-template-columns: repeat(3, 1fr); gap: 26px; }
.stat strong { display: block; font-family: var(--font-head); font-size: clamp(2.1rem, 4vw, 3.2rem); line-height: 1; letter-spacing: -.03em; }
.stat span { display: block; margin-top: 8px; font-size: .82rem; opacity: .7; }
.stat:nth-child(2) strong { color: var(--brand-2); }

/* Pricing */
.prices { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; align-items: start; }
.price { position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); padding: 32px 28px; }
.price--featured { border-color: color-mix(in srgb, var(--brand) 55%, transparent); box-shadow: var(--shadow); }
.price-tag { position: absolute; top: -12px; left: 26px; background: var(--brand); color: #fff; font-size: .68rem; letter-spacing: .1em; text-transform: uppercase; padding: 5px 11px; border-radius: 999px; font-weight: 700; }
.price h3 { font-size: .95rem; text-transform: uppercase; letter-spacing: .1em; color: var(--muted); font-family: var(--font-body); font-weight: 600; }
.price-value { font-family: var(--font-head); font-size: 2.3rem; margin: 6px 0 2px; letter-spacing: -.03em; }
.price-note { font-size: .8rem; color: var(--muted); margin-bottom: 22px; }
.price ul { list-style: none; padding: 0; margin: 0 0 26px; display: grid; gap: 9px; font-size: .9rem; }
.price li { position: relative; padding-left: 22px; color: var(--muted); }
.price li::before { content:"✓"; position: absolute; left: 0; color: var(--brand); font-size: .85rem; }
.price .btn { width: 100%; }

/* Quotes */
.quotes { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.quotes--cards { grid-template-columns: 1fr 1fr; }
.quotes--stack { grid-template-columns: 1fr; }
.quote { margin: 0; padding: 32px 30px; border-radius: var(--radius-lg); background: var(--surface); border: 1px solid var(--line-soft); box-shadow: var(--shadow-sm); }
.quotes--stack .quote { display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: center; }
.quote blockquote { margin: 0 0 18px; font-family: var(--font-head); font-size: clamp(1.1rem, 1.9vw, 1.4rem); line-height: 1.35; letter-spacing: -.015em; }
.quote blockquote::before { content:"“"; color: var(--brand); font-size: 2.4rem; line-height: 0; vertical-align: -.28em; margin-right: 2px; }
.quote figcaption { display: grid; font-size: .84rem; }
.quote figcaption span { color: var(--muted); }

/* FAQ */
.faq-wrap { display: grid; grid-template-columns: .8fr 1.2fr; gap: 56px; align-items: start; }
.faq-head h2 { max-width: 380px; }
.faq-list { border-top: 1px solid var(--line); }
.faq-item { border-bottom: 1px solid var(--line); }
.faq-item summary { cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: 22px 2px; font-family: var(--font-head); font-size: 1.05rem; letter-spacing: -.01em; }
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary:focus-visible { outline: 2px solid var(--brand); outline-offset: 4px; }
.faq-mark { position: relative; width: 16px; height: 16px; flex: 0 0 16px; }
.faq-mark::before, .faq-mark::after { content:""; position: absolute; background: var(--brand); border-radius: 2px; transition: transform .25s var(--ease); }
.faq-mark::before { inset: 7px 0 auto; height: 2px; }
.faq-mark::after { inset: 0 7px; width: 2px; }
.faq-item[open] .faq-mark::after { transform: scaleY(0); }
.faq-item p { margin: 0; padding: 0 2px 24px; color: var(--muted); max-width: 620px; }

/* Contact */
.contact { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: start; }
.contact-copy p { color: var(--muted); max-width: 460px; }
.contact-meta { list-style: none; padding: 22px 0 0; margin: 22px 0 0; border-top: 1px solid var(--line); display: grid; gap: 8px; font-size: .88rem; color: var(--muted); }
.contact-meta li { position: relative; padding-left: 18px; }
.contact-meta li::before { content:""; position: absolute; left: 0; top: .58em; width: 6px; height: 6px; border-radius: 50%; background: var(--brand); }
.contact-form { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); padding: 28px; box-shadow: var(--shadow-sm); display: grid; gap: 14px; }
.contact-form label { display: grid; gap: 6px; font-size: .82rem; font-weight: 600; }
.contact-form input, .contact-form textarea { width: 100%; font: inherit; font-size: .92rem; padding: 12px 14px; border-radius: var(--radius-sm); border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
.contact-form input:focus, .contact-form textarea:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 14%, transparent); }
.form-note { font-size: .76rem; color: var(--muted); margin: 2px 0 0; }
.form-note.ok { color: var(--brand); }

/* Footer */
.footer { border-top: 1px solid var(--line-soft); padding: 56px 0 24px; background: color-mix(in srgb, var(--ink) 3%, var(--bg)); }
.footer-grid { display: grid; grid-template-columns: 1.4fr .8fr 1fr; gap: 40px; }
.footer-brand p { color: var(--muted); font-size: .88rem; max-width: 320px; margin-top: 14px; }
.footer-col { display: grid; gap: 8px; align-content: start; font-size: .88rem; color: var(--muted); }
.footer-col h3 { font-family: var(--font-body); font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; color: var(--ink); margin-bottom: 6px; }
.footer-col a:hover { color: var(--ink); }
.footer-bottom { display: flex; justify-content: space-between; gap: 20px; margin-top: 44px; padding-top: 18px; border-top: 1px solid var(--line-soft); font-size: .78rem; color: var(--muted); }
.back-top { font-weight: 600; }

/* Motion */
.js .reveal { opacity: 0; transform: translateY(22px); transition: opacity .7s var(--ease), transform .7s var(--ease); transition-delay: var(--d, 0s); }
.js .reveal.is-in { opacity: 1; transform: none; }
.motion-expressive .js .reveal { transform: translateY(34px) scale(.985); transition-duration: .9s; }
.motion-calm .js .reveal { transform: translateY(12px); transition-duration: .55s; }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .js .reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
  .marquee-track, .btn-primary::after { animation: none !important; }
  * { transition-duration: .01ms !important; animation-duration: .01ms !important; }
}

/* Responsive */
@media (max-width: 1000px) {
  .hero--split, .hero--editorial { grid-template-columns: 1fr; min-height: 0; }
  .hero--editorial { align-items: start; }
  .hero-art { max-width: 620px; }
  .offers { grid-template-columns: 1fr 1fr; }
  .about, .contact, .faq-wrap { grid-template-columns: 1fr; gap: 40px; }
  .quotes--stack .quote { grid-template-columns: 1fr; }
  .footer-grid { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 720px) {
  body { font-size: 16px; }
  .section { padding: 68px 0; }
  .hero { padding: 46px 0 40px; gap: 34px; }
  .menu-toggle { display: inline-block; }
  .nav-links { position: absolute; top: 68px; left: 12px; right: 12px; flex-direction: column; align-items: stretch; gap: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); padding: 12px; box-shadow: var(--shadow); display: none; }
  .nav-links.open { display: flex; }
  .nav-links a { padding: 10px 12px; border-radius: var(--radius-sm); }
  .nav-links a:hover { background: color-mix(in srgb, var(--brand) 8%, transparent); }
  .nav-cta { text-align: center; margin-top: 6px; }
  .section-head { flex-direction: column; align-items: flex-start; gap: 10px; }
  .section-note { text-align: left; }
  .offers, .prices, .gallery, .quotes, .stats-inner { grid-template-columns: 1fr; }
  .gallery { gap: 22px; }
  .offer-row { grid-template-columns: 46px 1fr; }
  .offer-arrow { display: none; }
  .footer-grid { grid-template-columns: 1fr; gap: 28px; }
  .footer-bottom { flex-direction: column; }
  .mock-chip { position: static; margin-top: 14px; display: inline-grid; }
  .art--rings, .art--stack { min-height: 300px; }
  .quote blockquote { font-size: 1.08rem; }
}
@media (max-width: 430px) {
  .wrap { width: calc(100% - 32px); }
  .actions .btn { width: 100%; }
  .hero-points { flex-direction: column; gap: 8px; }
}
@media (max-width: 720px) {
  .art--globe, .art--grid, .art--orbit { min-height: 300px; }
  .globe { width: 140px; height: 140px; }
  .grid-cells { width: 160px; height: 160px; gap: 8px; }
  .orbit { width: 140px; height: 140px; }
}
@media (max-width: 430px) {
  .wrap { width: calc(100% - 32px); }
  .actions .btn { width: 100%; }
  .hero-points { flex-direction: column; gap: 8px; }
}
`;
}

function buildJs({ tokens }) {
  return `// Forge site interactions
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var doc = document;

  var toggle = doc.querySelector('.menu-toggle');
  var links = doc.getElementById('nav-links');
  if (toggle && links) {
    var close = function () {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    };
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) close();
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    doc.addEventListener('click', function (e) {
      if (!links.contains(e.target) && !toggle.contains(e.target)) close();
    });
  }

  var reveals = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  var year = doc.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  var counters = doc.querySelectorAll('[data-count]');
  var animate = function (el) {
    var raw = el.getAttribute('data-count') || '';
    var match = raw.match(/^([0-9]+(?:\\.[0-9]+)?)(.*)$/);
    if (!match) return;
    var target = parseFloat(match[1]);
    var suffix = match[2] || '';
    var decimals = (match[1].split('.')[1] || '').length;
    var start = null;
    var step = function (ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / 900);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window && !reduced) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animate(entry.target); co.unobserve(entry.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  }

  if (!reduced) {
    doc.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn');
      if (!btn) return;
      var rect = btn.getBoundingClientRect();
      var span = doc.createElement('span');
      var size = Math.max(rect.width, rect.height);
      span.className = 'ripple';
      span.style.width = span.style.height = size + 'px';
      span.style.left = (e.clientX - rect.left - size / 2) + 'px';
      span.style.top = (e.clientY - rect.top - size / 2) + 'px';
      btn.appendChild(span);
      setTimeout(function () { span.remove(); }, 620);
    });
  }

  var heroArt = doc.querySelector('.hero-art .art');
  if (heroArt && !reduced && window.matchMedia('(pointer: fine)').matches) {
    var hero = doc.querySelector('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      heroArt.style.transform = 'translate(' + (x * 10).toFixed(2) + 'px,' + (y * 10).toFixed(2) + 'px)';
    });
    hero.addEventListener('pointerleave', function () { heroArt.style.transform = ''; });
  }

  var form = doc.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = doc.getElementById('formNote');
      if (note) {
        note.textContent = 'Thanks. This preview form is not connected, so nothing was sent.';
        note.classList.add('ok');
      }
      form.reset();
    });
  }
})();
`;
}
