import json, sys, re

def enhance(site):
    html = site.get('html','')
    css = site.get('css','')
    js = site.get('js','')
    name = site.get('name','My Site')

    # --- CSS enhancements: animated buttons, smooth motion, extra effects ---
    extra_css = r"""
/* === Forge enhanced motion pack (Python post-processor) === */
:root { --ease-out: cubic-bezier(.16,1,.3,1); --ease-spring: cubic-bezier(.34,1.56,.64,1); }
html { scroll-behavior: smooth; }
body { -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }

/* Animated gradient text */
.gradient-text { background: linear-gradient(135deg, var(--brand), var(--brand2), var(--accent)); -webkit-background-clip: text; background-clip: text; color: transparent; background-size: 200% 200%; animation: gradientShift 6s ease infinite; }
@keyframes gradientShift { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }

/* Animated buttons */
.btn, button, .pill, .nav-links a.pill {
  position: relative; overflow: hidden; transform: translateZ(0);
  transition: transform .25s var(--ease-out), box-shadow .25s var(--ease-out), background .25s, color .25s;
}
.btn:hover, button:hover { transform: translateY(-3px) scale(1.01); }
.btn:active, button:active { transform: translateY(0) scale(.98); }
.btn-primary { background-size: 160% 160%; }
.btn-primary:hover { box-shadow: 0 14px 34px color-mix(in srgb, var(--brand) 35%, transparent); filter: saturate(1.05); }
/* shine sweep */
.btn-primary::after {
  content:""; position:absolute; top:-50%; left:-60%; width:40%; height:200%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent);
  transform: skewX(-20deg); transition: left .6s var(--ease-out); pointer-events:none;
}
.btn-primary:hover::after { left: 130%; }
/* ripple container */
.ripple { position:absolute; border-radius:50%; transform:scale(0); background: rgba(255,255,255,.45); animation: ripple .6s linear; pointer-events:none; }
@keyframes ripple { to { transform: scale(4); opacity: 0; } }

/* Card hover lift + glow */
.card, .tile, .quote, .project-card, .gallery .tile {
  transition: transform .35s var(--ease-out), box-shadow .35s var(--ease-out), border-color .35s;
}
.card:hover, .tile:hover, .quote:hover {
  transform: translateY(-8px);
  box-shadow: 0 20px 50px rgba(0,0,0,.10);
  border-color: color-mix(in srgb, var(--brand) 25%, transparent);
}

/* Floating ambient blobs */
.orb, .about-shape { will-change: transform; }
.orb-a { animation: floatA 9s ease-in-out infinite; }
.orb-b { animation: floatB 11s ease-in-out infinite; }
@keyframes floatA { 0%,100%{ transform: translate(0,0) scale(1);} 33%{ transform: translate(10px,-18px) scale(1.03);} 66%{ transform: translate(-8px,10px) scale(.98);} }
@keyframes floatB { 0%,100%{ transform: translate(0,0) scale(1);} 50%{ transform: translate(-14px,-16px) scale(1.05);} }

/* Scroll reveal (enhanced) */
html.js .reveal { opacity: 0; transform: translateY(28px) scale(.98); transition: opacity .8s var(--ease-out), transform .8s var(--ease-out); transition-delay: var(--d, 0s); }
html.js .reveal.visible, html.js .reveal.is-in { opacity: 1; transform: translateY(0) scale(1); }
html.js .reveal-left { opacity:0; transform: translateX(-28px); transition: opacity .8s var(--ease-out), transform .8s var(--ease-out); transition-delay: var(--d,0s); }
html.js .reveal-left.visible { opacity:1; transform: translateX(0); }

/* Nav link underline animation */
.nav-links a:not(.pill):not(.btn) { position: relative; }
.nav-links a:not(.pill):not(.btn)::after {
  content:""; position:absolute; left:0; bottom:-4px; height:2px; width:100%; background: var(--brand);
  transform: scaleX(0); transform-origin: left; transition: transform .25s var(--ease-out);
}
.nav-links a:not(.pill):not(.btn):hover::after { transform: scaleX(1); }

/* Hero visual tilt */
.glass { transition: transform .5s var(--ease-out), box-shadow .5s; }
.hero-visual:hover .glass { transform: rotate(0deg) translateY(-6px); box-shadow: 0 24px 60px rgba(0,0,0,.14); }

/* Marquee */
.marquee { overflow: hidden; padding: 18px 0; border-top: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); background: color-mix(in srgb, var(--surface) 70%, transparent); }
.marquee-track { display: flex; gap: 40px; width: max-content; animation: marquee 28s linear infinite; }
.marquee:hover .marquee-track { animation-play-state: paused; }
.marquee span { font-weight: 700; font-size: .9rem; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); white-space: nowrap; display: inline-flex; align-items: center; gap: 12px; }
.marquee span::before { content:""; width:6px; height:6px; border-radius:50%; background: var(--brand); display:inline-block; }
@keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }

/* Animated section divider */
.section-title { position: relative; }

/* Smooth image/shape hover */
.about-shape { transition: transform .6s var(--ease-out); }
.about-visual:hover .about-shape { transform: scale(1.03) rotate(-1deg); }

/* Form focus glow */
.contact-form input:focus, .contact-form textarea:focus {
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand) 12%, transparent);
}

/* Back to top hover */
.back-top { transition: transform .2s, color .2s; display: inline-block; }
.back-top:hover { transform: translateY(-3px); }

/* Stats counter pop */
.stats strong { display: inline-block; transition: transform .3s var(--ease-spring); }
.stats div:hover strong { transform: scale(1.08); }

/* Mobile nav smooth */
@media (max-width: 700px) {
  .nav-links { transform-origin: top; transition: opacity .25s, transform .25s; }
  .nav-links.open { animation: dropIn .28s var(--ease-out); }
  @keyframes dropIn { from { opacity:0; transform: translateY(-8px) scale(.98);} to { opacity:1; transform: translateY(0) scale(1);} }
}

@media (prefers-reduced-motion: reduce) {
  .gradient-text, .orb-a, .orb-b, .marquee-track { animation: none !important; }
  html.js .reveal, html.js .reveal-left { opacity: 1 !important; transform: none !important; transition: none !important; }
  .btn, button, .card, .tile, .quote, .glass, .about-shape { transition: none !important; }
  .btn-primary::after { display: none; }
}
"""
    css = css + "\n" + extra_css

    # --- JS enhancements: ripple, smooth anchor, subtle parallax ---
    extra_js = r"""
// === Forge enhanced motion pack (Python post-processor) ===
(function(){
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Button ripple
  document.addEventListener('click', function(e){
    const btn = e.target.closest('.btn, button');
    if(!btn || prefersReduced) return;
    const rect = btn.getBoundingClientRect();
    const r = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    r.className = 'ripple';
    r.style.width = r.style.height = size + 'px';
    r.style.left = (e.clientX - rect.left - size/2) + 'px';
    r.style.top = (e.clientY - rect.top - size/2) + 'px';
    btn.appendChild(r);
    setTimeout(() => r.remove(), 600);
  }, {passive:true});

  // Smooth anchor scroll fallback (keeps native behavior too)
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function(e){
      const id = this.getAttribute('href');
      if(!id || id === '#') return;
      const el = document.querySelector(id);
      if(!el) return;
      e.preventDefault();
      el.scrollIntoView({behavior: prefersReduced ? 'auto' : 'smooth', block:'start'});
      history.pushState(null,'',id);
    });
  });

  // Subtle parallax on hero orbs
  const hero = document.querySelector('.hero');
  if(hero && !prefersReduced){
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const a = hero.querySelector('.orb-a');
      const b = hero.querySelector('.orb-b');
      if(a) a.style.transform = `translate(${x*18}px, ${y*18}px)`;
      if(b) b.style.transform = `translate(${-x*14}px, ${-y*14}px)`;
    });
    hero.addEventListener('pointerleave', () => {
      const a = hero.querySelector('.orb-a'); const b = hero.querySelector('.orb-b');
      if(a) a.style.transform = ''; if(b) b.style.transform = '';
    });
  }

  // Card tilt (light)
  if(!prefersReduced){
    document.querySelectorAll('.card, .tile').forEach(card => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `translateY(-8px) rotateX(${-y*4}deg) rotateY(${x*4}deg)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();
"""
    js = js + "\n" + extra_js

    # --- HTML enhancements: add marquee after hero if missing, add gradient-text class to h1 ---
    if 'class="marquee"' not in html:
        marquee = f"""
    <div class="marquee" aria-hidden="true">
      <div class="marquee-track">
        <span>Fast</span><span>Responsive</span><span>Animated</span><span>Modern</span><span>Customizable</span><span>Smooth</span><span>Built for you</span><span>Fast</span><span>Responsive</span><span>Animated</span><span>Modern</span><span>Customizable</span><span>Smooth</span><span>Built for you</span>
      </div>
    </div>
"""
        # insert after hero section closes
        m = re.search(r'(</section>\s*(?=\s*<section|\s*<div class="marquee"))', html)
        if m:
            # insert after first section (hero)
            html = html[:m.end()] + marquee + html[m.end():]
        else:
            # fallback: before first <section id="features" or after hero
            idx = html.find('</section>')
            if idx != -1:
                html = html[:idx+10] + marquee + html[idx+10:]

    # wrap first h1 inner text with gradient span if plain
    def _h1(m):
        inner = m.group(3)
        if 'gradient-text' in inner or '<em' in inner:
            return m.group(0)
        return m.group(1) + f'<span class="gradient-text">{inner}</span>' + m.group(4)
    html = re.sub(r'(<h1([^>]*)>)(.*?)(</h1>)', _h1, html, count=1, flags=re.DOTALL)

    # ensure meta theme-color
    if 'name="theme-color"' not in html.lower():
        brand_match = re.search(r'--brand:\s*(#[0-9a-fA-F]{3,8})', css)
        brand_color = brand_match.group(1) if brand_match else '#1f5bd6'
        html = html.replace('</head>', f'  <meta name="theme-color" content="{brand_color}" />\n</head>', 1)

    # Useful motion controls: reading progress and a compact back-to-top action.
    # Keep insertion idempotent so repeated refinement/export passes don't duplicate UI.
    if 'id="readingProgress"' not in html:
        html = re.sub(r'(<body\b[^>]*>)', r'\1\n  <div class="reading-progress" id="readingProgress" aria-hidden="true"><span></span></div>', html, count=1, flags=re.I)
    if 'id="backToTop"' not in html:
        html = html.replace('</body>', '  <button class="back-to-top" id="backToTop" type="button" aria-label="Back to top">↑</button>\n</body>', 1)

    extra_controls_css = r"""
/* Reading progress + accessible back-to-top control */
.reading-progress { position: fixed; inset: 0 0 auto; height: 3px; z-index: 1000; pointer-events: none; }
.reading-progress span { display: block; width: 100%; height: 100%; background: linear-gradient(90deg, var(--brand), var(--brand2)); transform: scaleX(0); transform-origin: left; }
.back-to-top { position: fixed; right: 22px; bottom: 22px; z-index: 90; width: 48px; height: 48px; border: 0; border-radius: 50%; background: var(--brand); color: #fff; font: 700 1.25rem/1.2 system-ui, sans-serif; box-shadow: 0 8px 24px color-mix(in srgb, var(--brand) 30%, transparent); cursor: pointer; opacity: 0; transform: translateY(12px); pointer-events: none; transition: opacity .25s, transform .25s; }
.back-to-top.visible { opacity: 1; transform: translateY(0); pointer-events: auto; }
.back-to-top:focus-visible { outline: 3px solid var(--ink); outline-offset: 4px; }
@media (prefers-reduced-motion: reduce) { .back-to-top { transition: none; } }
"""
    if '.reading-progress {' not in css:
        css += '\n' + extra_controls_css

    extra_controls_js = r"""
// Reading progress and back-to-top; passive + frame-throttled for smooth scrolling.
(function(){
  const bar = document.querySelector('#readingProgress span');
  const topButton = document.getElementById('backToTop');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!bar && !topButton) return;
  let scheduled = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
    if (topButton) topButton.classList.toggle('visible', window.scrollY > 480);
    scheduled = false;
  };
  window.addEventListener('scroll', () => {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
  topButton?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
})();
"""
    if 'Reading progress and back-to-top' not in js:
        js += '\n' + extra_controls_js

    site['html'] = html
    site['css'] = css
    site['js'] = js
    site['name'] = name
    site['enhancedBy'] = 'python'
    return site

if __name__ == '__main__':
    raw = sys.stdin.read()
    try:
        site = json.loads(raw)
        out = enhance(site)
        sys.stdout.write(json.dumps(out))
    except Exception as e:
        # On error, return original input if possible
        sys.stdout.write(raw)
