// Build every page of deevolutionstudios.com into plain HTML files (folder/index.html, so URLs end in "/").
// Hostinger serves the repo as it is (no build step there), so run this and commit the output:
//
//   node tools/build.js
//
// Page text lives here and in tools/games.js; the game privacy policies come from _src/policies (see sync-policies.js).
const fs = require('fs');
const path = require('path');
const { CONTACT, mail, MOBILE, PROJECTS, OLD } = require('./games');
const { posts: ALL_POSTS, testing: TESTING } = require('./news');
const NEWS = ALL_POSTS.filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date));

const ROOT = path.join(__dirname, '..');
const SITE = 'https://deevolutionstudios.com';
const YEAR = new Date().getFullYear();
// Visitor counts: Cloudflare Web Analytics, which sets no cookies and keeps no IP addresses, so no cookie banner is
// needed. Paste the site's token from the Cloudflare dashboard (Analytics & Logs → Web Analytics → Add a site →
// deevolutionstudios.com → the token in the JS snippet) and rebuild. Empty = no tracking and the privacy notice says so.
const CF_ANALYTICS_TOKEN = '7266c15388174b1e8c991502c03aca7a';
const CF_ANALYTICS_SINCE = 'October 29, 2026'; // the date tracking goes on, e.g. 'November 3, 2026': it becomes the privacy notice's effective date
const pages = []; // for the sitemap

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const policy = f => fs.readFileSync(path.join(ROOT, '_src/policies', f), 'utf8').replace(/^<!--[\s\S]*?-->\n/, '');
// Asset URLs carry the file's modified time so a browser never pairs a new page with yesterday's stylesheet.
const v = f => '/' + f + '?v=' + Math.floor(fs.statSync(path.join(ROOT, f)).mtimeMs / 1000).toString(36);

function write(url, html, { sitemap = true } = {}) {
  const file = url.endsWith('.html') ? path.join(ROOT, url) : path.join(ROOT, url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, stampImages(html));
  if (sitemap) pages.push(url);
}

// Images are cached for a week (and by Hostinger's CDN), so each image URL carries a fingerprint of the file:
// replacing an image with a new one under the same name shows up at once.
const stamps = {};
function stampImages(html) {
  html = html.replace(/srcset="([^"]+)"/g, (all, list) => 'srcset="' + list.split(', ')
    .map(e => e.replace(/^\/assets\/img\/[^ ?]+/, p => stampImages(`src="${p}"`).slice(5, -1))).join(', ') + '"');
  return html.replace(/((?:src|href|content|data-full)="(?:https:\/\/deevolutionstudios\.com)?)(\/assets\/img\/[^"?#]+)"/g, (all, pre, p) => {
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) return all;
    stamps[p] = stamps[p] || require('crypto').createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
    return `${pre}${p}?v=${stamps[p]}"`;
  });
}

// ── LAYOUT ─────────────────────────────────────────────────────────────────────────────────────────────────────

const NAV = [['/work/', 'Our Work'], ['/news/', 'News'], ['/stream/', 'Stream'], ['/services/', 'Services'], ['/about/', 'About'], ['/support/', 'Support']];

// Link previews use a 1200x630 JPG copy of the page's art (assets/img/og/, made from the WebP): WebP previews don't
// show everywhere (LinkedIn, some chat apps).
function ogImage(image) {
  const jpg = image.replace(/^\/assets\/img\/([^/]+)\/([^/.]+)\.webp$/, '/assets/img/og/$1-$2.jpg');
  return jpg !== image && fs.existsSync(path.join(ROOT, jpg)) ? { src: jpg, w: 1200, h: 630 } : { src: image };
}

// Structured data (schema.org JSON-LD) so search engines know who the studio is and what each game is.
const ORG = { '@type': 'Organization', '@id': SITE + '/#studio', name: 'De-Evolution Studios', legalName: 'DE-EVOLUTION STUDIOS LLC',
  url: SITE + '/', logo: SITE + '/assets/img/studio/logo.webp', email: CONTACT };
const ldScript = items => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': items }).replace(/</g, '\\u003c')}</script>\n`;
const crumbsLd = trail => ({ '@type': 'BreadcrumbList', itemListElement: trail.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) });

function layout({ url, title, description, body, active, image, noindex, ld }) {
  const full = title ? `${title} — De-Evolution Studios` : 'De-Evolution Studios — We Build Worlds Worth Playing';
  const ogi = ogImage(image || '/assets/img/studio/hero.webp'), og = SITE + ogi.src;
  const links = NAV.map(([href, label]) =>
    `<li><a href="${href}"${active === href ? ' class="active" aria-current="page"' : ''}>${label}</a></li>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="De-Evolution Studios">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${og}">
${ogi.w ? `<meta property="og:image:width" content="${ogi.w}">
<meta property="og:image:height" content="${ogi.h}">
` : ''}<meta property="og:image:alt" content="${esc(title || 'De-Evolution Studios')}">
<meta property="og:url" content="${SITE}${url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFF8EC">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="De-Evolution Studios news" href="/news/feed.xml">
<link rel="preload" href="/assets/fonts/alfa-slab-one-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${v('assets/css/site.css')}">
<script defer src="${v('assets/js/site.js')}"></script>
${ld ? ldScript(ld) : ''}${CF_ANALYTICS_TOKEN ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${CF_ANALYTICS_TOKEN}"}'></script>\n` : ''}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<nav class="top" aria-label="Main">
  <a href="/" class="nav-logo"><img src="/assets/img/studio/logo-black.webp" alt="De-Evolution Studios" width="354" height="26"></a>
  <ul class="nav-links">${links}<li><a href="/contact/" class="nav-cta">Let's Talk</a></li></ul>
  <button class="hamburger" id="hamburger" aria-label="Menu" aria-expanded="false" aria-controls="mobileMenu"><span></span><span></span><span></span></button>
</nav>
<div class="mobile-menu" id="mobileMenu">
  <a href="/">Home</a>${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}
  <a href="/contact/" class="mob-cta">Let's Talk</a>
</div>
<main id="main">
${body}
</main>
${footer()}
</body>
</html>
`;
}

const DISCORD = 'https://discord.gg/ZURYbFe';
function footer() {
  const games = MOBILE.map(g => `<li><a href="/${g.slug}/">${esc(g.shortName || g.name)}</a></li>`).join('');
  return `<footer class="site">
  <div class="footer-inner">
    <div class="footer-news">
      <div class="footer-news-text"><h2>✦ New game alerts</h2><p>Get one email when we release a new game. No spam; unsubscribe any time.</p></div>
      <form class="footer-news-form" id="newsForm" action="https://assets.mailerlite.com/jsonp/2770936/forms/203289542855231042/subscribe" method="POST">
        <label class="sr-only" for="nname">Your first name</label><input type="text" id="nname" name="fields[name]" placeholder="First name" autocomplete="given-name">
        <label class="sr-only" for="nemail">Email address</label><input type="email" id="nemail" name="fields[email]" placeholder="Email address" autocomplete="email" required>
        <input type="hidden" name="ml-submit" value="1"><input type="hidden" name="anticsrf" value="true">
        <button type="submit">Notify me</button>
        <p class="footer-news-note">Sent through MailerLite; see our <a href="/privacy/#news">privacy notice</a>.</p>
      </form>
      <p class="footer-news-done" id="newsDone" tabindex="-1" role="status" hidden>Almost there! Check your inbox and tap the button in our email to confirm.</p>
    </div>
    <div class="footer-top">
      <div class="footer-brand">
        <a href="/" class="footer-logo"><img src="/assets/img/studio/logo-long.png" alt="De-Evolution Studios" width="342" height="19" loading="lazy"></a>
        <p class="footer-about">Games with quirky characters, creative mechanics and just the right amount of chaos. Questions about a game? <a href="mailto:${CONTACT}">${CONTACT}</a></p>
        <a class="footer-discord" href="${DISCORD}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M20.32 4.37A19.8 19.8 0 0 0 15.4 2.8a13.8 13.8 0 0 0-.63 1.3 18.4 18.4 0 0 0-5.53 0 13 13 0 0 0-.64-1.3 19.7 19.7 0 0 0-4.92 1.53C.57 9.04-.27 13.6.15 18.1a19.9 19.9 0 0 0 6.03 3.05c.49-.67.92-1.38 1.3-2.12a12.9 12.9 0 0 1-2.04-.98c.17-.13.34-.26.5-.4a14.2 14.2 0 0 0 12.12 0l.5.4c-.65.39-1.33.72-2.05.98.38.74.81 1.45 1.3 2.12a19.8 19.8 0 0 0 6.04-3.05c.5-5.2-.84-9.72-3.53-13.73ZM8.02 15.33c-1.18 0-2.16-1.09-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.96 2.42-2.16 2.42Zm7.97 0c-1.19 0-2.16-1.09-2.16-2.42s.95-2.42 2.16-2.42c1.2 0 2.17 1.1 2.15 2.42 0 1.33-.95 2.42-2.15 2.42Z"/></svg>Join our Discord</a>
      </div>
      <div class="footer-col"><h2>Games</h2><ul>${games}<li><a href="/work/">All projects</a></li></ul></div>
      <div class="footer-col"><h2>Studio</h2><ul><li><a href="/about/">About</a></li><li><a href="/news/">News</a></li><li><a href="/services/">Services</a></li><li><a href="/contact/">Contact</a></li><li><a href="${DISCORD}" target="_blank" rel="noopener">Discord</a></li></ul></div>
      <div class="footer-col"><h2>Help</h2><ul><li><a href="/support/">Support</a></li><li><a href="/support/#delete">Delete your data</a></li><li><a href="/privacy/">Privacy</a></li><li><a href="/impressum/">Impressum</a></li></ul></div>
    </div>
    <div class="footer-bottom">
      <p class="footer-copy">© ${YEAR} DE-EVOLUTION STUDIOS LLC. All rights reserved.</p>
      <p class="footer-copy">App Store is a service mark of Apple Inc. Google Play is a trademark of Google LLC.</p>
    </div>
  </div>
</footer>`;
}

const pageHeader = (eyebrow, title, sub, { small, crumbs } = {}) => `
<header class="page-header">
  <div class="page-header-inner">
    <div>
      ${crumbs ? `<p class="crumbs">${crumbs}</p>` : ''}
      <span class="page-eyebrow">✦ ${eyebrow}</span>
      <h1 class="page-title${small ? ' small' : ''}">${title}</h1>
    </div>
    ${sub ? `<p class="page-sub">${sub}</p>` : ''}
  </div>
</header>`;

const cta = (title = 'Got a Game Idea?', sub = "Let's get it out of your head and into the world. We're ready when you are.") => `
<section class="cta-wrap">
  <div class="cta-inner fu">
    <h2 class="cta-title">${title}</h2>
    <p class="cta-sub">${sub}</p>
    <div class="acts"><a href="/contact/" class="btn-solid">Start a Conversation</a><a href="/services/" class="btn-outline">See Our Services</a></div>
  </div>
</section>`;

// ── STORE BADGES ───────────────────────────────────────────────────────────────────────────────────────────────

const appStoreUrl = g => `https://apps.apple.com/app/id${g.appStore.id}`;
const playUrl = g => `https://play.google.com/store/apps/details?id=${g.play.id}`;

function badges(g) {
  const apple = '<img class="apple" src="/assets/img/badges/app-store.svg" alt="Download on the App Store" width="132" height="44">';
  const google = '<img class="google" src="/assets/img/badges/google-play.png" alt="Get it on Google Play" width="168" height="65">';
  const one = (live, href, img, label) => live
    ? `<a class="store" href="${href}" rel="noopener">${img}</a>`
    : `<span class="store soon" role="img" aria-label="${label}: coming soon">${img.replace(/alt="[^"]*"/, 'alt=""')}</span>`;
  return `<div class="stores">
    ${one(g.appStore.live, g.appStore.id && appStoreUrl(g), apple, 'App Store')}
    ${one(g.play.live, g.play.id && playUrl(g), google, 'Google Play')}
  </div>`;
}

const icon = (g, size = 64) => `<img class="app-icon" src="/assets/img/${g.slug}/icon.webp" alt="" width="${size}" height="${size}" loading="lazy">`;
const art = g => g.slug === 'colorwise'
  ? `<img src="/assets/img/colorwise/logo.webp" alt="${esc(g.name)}" width="900" height="300" loading="lazy">`
  : `<img src="/assets/img/${g.slug}/feature.webp"${srcset(g.slug, 'feature', [768, 1080])} sizes="(max-width:760px) 92vw, 600px" alt="${esc(g.name)}" width="1024" height="500" loading="lazy">`;
// Smaller copies for phones where they've been made (feature-768/-1080.webp, cover-450/-600.webp), next to the full-size file.
function srcset(dir, name, widths) {
  const f = w => path.join(ROOT, 'assets/img', dir, w ? `${name}-${w}.webp` : `${name}.webp`);
  const have = widths.filter(w => fs.existsSync(f(w)));
  if (!have.length) return '';
  return ` srcset="${[...have.map(w => `/assets/img/${dir}/${name}-${w}.webp ${w}w`), `/assets/img/${dir}/${name}.webp ${webpWidth(f())}w`].join(', ')}"`;
}
function webpWidth(f) { // the width from a WebP file's header (VP8X, VP8 or VP8L)
  const b = fs.readFileSync(f), kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return 1 + b.readUIntLE(24, 3);
  if (kind === 'VP8 ') return b.readUInt16LE(26) & 0x3fff;
  return 1 + (b.readUInt16LE(21) & 0x3fff);
}

function appCard(g) {
  return `<article class="app-card fu">
  <a class="app-visual${g.slug === 'colorwise' ? ' cw' : ''}" href="/${g.slug}/" tabindex="-1" aria-hidden="true">${art(g)}</a>
  <div class="app-body">
    <div class="app-top">${icon(g)}<div><span class="app-type">${g.type}${g.comingSoon ? ' · Coming soon' : ''}</span><a class="app-name" href="/${g.slug}/">${esc(g.name)}</a></div></div>
    <p class="app-tag">${g.short}</p>
    ${badges(g)}
    <div class="app-links"><a href="/${g.slug}/">About the game</a><a href="/support/#${g.slug}">Support</a>${g.privacy ? `<a href="/${g.slug}/privacy/">Privacy</a>` : ''}</div>
  </div>
</article>`;
}

// Project Flip, the secret game (tools/flip.js, /flip/): its own card on the home page, where Colorwise was (Richard, Nov 23).
// Dumpling Weather comes right before it, on the home page and Our Work (Richard, Dec 21).
function flipCard() {
  return `<article class="app-card fu">
  <a class="app-visual" href="/flip/" tabindex="-1" aria-hidden="true"><img src="/assets/img/flip/feature.webp" alt="Project Flip" width="1024" height="500" loading="lazy"></a>
  <div class="app-body">
    <div class="app-top"><img class="app-icon" src="/assets/img/flip/icon.webp" alt="" width="64" height="64" loading="lazy"><div><span class="app-type">Mobile game · Top secret</span><a class="app-name" href="/flip/">Project Flip</a></div></div>
    <p class="app-tag">A new game we can't talk about yet. One Champion steps out of the shadows every Monday. Alpha testers wanted.</p>
    <div class="app-links"><a href="/flip/">Meet the Champions</a><a href="/flip/#alpha">Join the alpha</a></div>
  </div>
</article>`;
}

function projectCard(p, { linkOld = true } = {}) {
  return `<a href="/${p.slug}/" class="g-card fu" data-type="${p.type}">
  <div class="g-visual"><img src="/assets/img/${p.img}.webp"${p.img.endsWith('/cover') ? srcset(p.img.split('/')[0], 'cover', [450, 600]) + ' sizes="(max-width:760px) 46vw, 300px"' : ''} alt="" loading="lazy">
    <span class="g-badge${p.type.startsWith('mobile') ? ' mobile' : ''}">${p.label}</span>${p.client ? '<span class="g-badge client">Client</span>' : ''}</div>
  <div class="g-body"><span class="g-type">${p.kind}</span><span class="g-title">${esc(p.name)}</span><span class="g-tag">${esc(p.tag)}</span><span class="g-cta">View Project</span></div>
</a>`;
}

// ── HOME ───────────────────────────────────────────────────────────────────────────────────────────────────────

const TICKER = ['Game Development', 'Character Design', 'Game Balancing', 'Creative Consultation', 'Story Creation', 'Card &amp; Board Games', 'Mobile Games'];

write('/', layout({
  url: '/', description: `De-Evolution Studios makes mobile, card and board games: ${MOBILE.map(g => g.shortName || g.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}. Download our games and get support.`,
  ld: [ORG, { '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: 'De-Evolution Studios', publisher: { '@id': ORG['@id'] } }],
  body: `
<section class="hero">
  <div class="hero-inner">
    <div class="hero-card">
      <div class="eyebrow">🎮 &nbsp;Game Studio &amp; Creative Partner</div>
      <h1 class="hero-headline">We Build<br><span class="hl-stamp">Worlds</span><br>Worth <span class="hl-outline">Playing.</span></h1>
      <p class="hero-body">From <strong>mobile apps</strong> to <strong>card &amp; board games</strong>, we create worlds packed with quirky characters, creative mechanics, and just the right amount of chaos. Easy to jump into. <strong>Impossible to put down.</strong></p>
      <div class="acts"><a href="#games" class="btn-solid">Play Our Games</a><a href="/services/" class="btn-outline">What We Do</a></div>
      <div class="hero-stats">
        <div class="stat"><div class="stat-num">7+</div><div class="stat-lbl">Games Shipped</div></div>
        <div class="stat"><div class="stat-num">4</div><div class="stat-lbl">Services</div></div>
        <div class="stat"><div class="stat-num">∞</div><div class="stat-lbl">Ideas Welcome</div></div>
      </div>
    </div>
  </div>
</section>
<div class="ticker" aria-hidden="true"><div class="ticker-track">${[...TICKER, ...TICKER].map(t => `<span class="ticker-item">${t}</span><span class="ticker-item">✦</span>`).join('')}</div></div>

<section class="section-wrap" id="games">
  <div class="section-inner">
    <div class="section-head fu">
      <div><span class="s-eyebrow">✦ Play Now</span><h2 class="s-title">Our Mobile<br>Games.</h2></div>
      <p class="section-sub">Built for phones, tablets and now foldables: iPhone, iPad, iPhone Duo and Android. Each game has its own support page and privacy policy, linked below.</p>
    </div>
    <div class="app-grid">${MOBILE.filter(g => g.slug !== 'dumpling').map(g => (g.slug === 'colorwise' ? MOBILE.filter(d => d.slug === 'dumpling').map(appCard).join('\n') + '\n' + flipCard() + '\n' : '') + appCard(g)).join('\n')}</div>
  </div>
</section>

<section class="band-bone">
  <div class="section-wrap">
    <div class="section-inner">
      <div class="section-head fu">
        <div><span class="s-eyebrow">✦ What We Do</span><h2 class="s-title">How We Can<br>Help You.</h2></div>
        <p class="section-sub">Got an idea stuck in your head? Whether you're starting fresh or stuck somewhere in the middle — we jump in and help make it real.</p>
      </div>
      <div class="services-grid">
        <div class="s-card fu"><span class="pill pill-y">🎮 Development</span><h3 class="s-name">Game Development</h3><p class="s-desc">From first concept sketch to final polished release, we handle every part of the process. Mobile, card, board, or digital — we build games that are easy to pick up and hard to put down.</p><a href="/services/#development" class="s-link">Learn More</a></div>
        <div class="s-card fu"><span class="pill pill-b">⚖️ Balancing</span><h3 class="s-name">Game Design &amp; Balancing</h3><p class="s-desc">Stuck on flow or balance? We dive in, analyze mechanics, spot weaknesses, and refine every piece until it plays exactly right — fair, fun, and satisfying every time.</p><a href="/services/#balancing" class="s-link">Learn More</a></div>
        <div class="s-card fu"><span class="pill pill-g">✍️ Story</span><h3 class="s-name">Character &amp; Story Creation</h3><p class="s-desc">We design characters players care about and build worlds they want to explore. From backstories to dialogue, we handle everything that makes your game's story truly shine.</p><a href="/services/#story" class="s-link">Learn More</a></div>
        <div class="s-card fu"><span class="pill pill-p">💡 Consulting</span><h3 class="s-name">Creative Consultation</h3><p class="s-desc">Need a fresh set of eyes? We review your game, identify strengths and challenges, and help you figure out the next step — whether you're refining or starting over.</p><a href="/services/#consulting" class="s-link">Learn More</a></div>
      </div>
    </div>
  </div>
</section>

<section class="section-wrap">
  <div class="section-inner">
    <div class="section-head fu">
      <div><span class="s-eyebrow">✦ Our Work</span><h2 class="s-title">Games We've<br>Built.</h2></div>
      <a href="/work/" class="btn-outline">View All Projects</a>
    </div>
    <div class="port-grid four">${['elementra-card-game', 'cthulhu', 'gravefall', 'wraps'].map(s => projectCard(PROJECTS.find(p => p.slug === s))).join('')}</div>
  </div>
</section>

<section class="color-band band-green">
  <div class="band-inner band-split">
    <div class="fu">
      <img src="/assets/img/studio/logo.webp" alt="" class="band-logo" width="400" height="262" loading="lazy">
      <h2 class="band-title">We're<br>Not<br><span class="hollow">Just</span><br>Devs.</h2>
      <div class="band-body"><p>We're storytellers, designers, and players first. We build games because we love them — and because we know exactly what makes one unforgettable.</p><p>Whether you have a full idea or just a vibe, we meet you where you are and help you get it out of your head and into players' hands.</p></div>
      <a href="/about/" class="btn-white">Meet the Studio</a>
    </div>
    <div class="feat-list fu">
      <div class="feat-item"><div class="fi-ico">🎯</div><div class="fi-txt"><strong>Concept to Launch</strong><span>We handle everything from the first sketch to the final release.</span></div></div>
      <div class="feat-item"><div class="fi-ico">🤝</div><div class="fi-txt"><strong>Your Creative Partner</strong><span>We work with you, not just for you. Your vision stays yours.</span></div></div>
      <div class="feat-item"><div class="fi-ico">😂</div><div class="fi-txt"><strong>Fun Is Non-Negotiable</strong><span>If it's not fun to play, it's not done. We don't ship boring.</span></div></div>
    </div>
  </div>
</section>
${cta()}`,
}));

// ── OUR WORK ───────────────────────────────────────────────────────────────────────────────────────────────────

write('/work/', layout({
  url: '/work/', active: '/work/', title: 'Our Work',
  description: 'Every game De-Evolution Studios has built: mobile games, card games and client work.',
  body: `${pageHeader('Our Work', "Games We've<br>Built.", 'From card games to mobile apps — every project is a world we built from the ground up. Tap any game to learn more.')}
<section class="section-wrap">
  <div class="section-inner">
    <div class="filters fu" role="group" aria-label="Filter projects">
      <button class="filter-btn active" data-filter="all" aria-pressed="true">All Games</button>
      <button class="filter-btn" data-filter="card" aria-pressed="false">Card Games</button>
      <button class="filter-btn" data-filter="mobile" aria-pressed="false">Mobile Games</button>
      <button class="filter-btn" data-filter="client" aria-pressed="false">Client Work</button>
    </div>
    <div class="port-grid">
      ${PROJECTS.filter(p => p.slug === 'dumpling').map(p => projectCard(p)).join('\n')}
      ${projectCard({ slug: 'flip', name: 'Project Flip', type: 'mobile', label: 'Mobile Game', kind: 'Mobile Game · Top secret', img: 'flip/cover', tag: 'A new game we can\u2019t talk about yet. One Champion steps out of the shadows every Monday.' })}
      ${PROJECTS.filter(p => p.slug !== 'dumpling').slice(0, 4).map(p => projectCard(p)).join('\n')}
      ${projectCard({ slug: 'colorwise', name: 'Colorwise', type: 'mobile', label: 'Mobile Game', kind: 'Mobile Game · Coming soon', img: 'colorwise/icon', tag: 'Word or hue? Beat the beat. A neon rhythm game of colors that lie.' })}
      ${PROJECTS.filter(p => p.slug !== 'dumpling').slice(4).map(p => projectCard(p)).join('\n')}
    </div>
  </div>
</section>
${cta("Got a Game Idea?", "We'd love to build your next world. Let's talk.")}`,
}));

// ── MOBILE GAME PAGES ──────────────────────────────────────────────────────────────────────────────────────────

const gameCrumbs = (g, here) => `<a href="/">Home</a> / <a href="/work/">Our Work</a> / ${here ? `<a href="/${g.slug}/">${esc(g.name)}</a> / ${here}` : esc(g.name)}`;

function helpCard(g) {
  const rows = [
    ['/support/#' + g.slug, 'Support &amp; FAQ'],
    g.privacy && [`/${g.slug}/privacy/`, 'Privacy policy'],
    g.deletion && [`/${g.slug}/delete/`, 'Delete your account &amp; data'],
    g.terms && [`/${g.slug}/terms/`, 'Terms of use'],
  ].filter(Boolean);
  return `<div class="info-card fu"><h2>Help &amp; privacy</h2><ul class="help-links">${rows.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}
  <li><a href="mailto:${CONTACT}?subject=${encodeURIComponent(g.shortName || g.name)}">Email us</a></li></ul></div>`;
}

// One layout for every game on Our Work (the March 2026 project template): title on the left with the portrait
// art on the right, then About the Game with its screenshots and art, and the game info beside it.
function projectPage({ slug, name, crumbs, eyebrow, tagline, heroExtra = '', heroImg, heroWide, about, shots, aside, duo }) {
  const shotAlt = s => `${name}: ${s.replace(/^\d+-/, '').replace(/^shot(\d)$/, 'screenshot $1').replace(/-/g, ' ')}`;
  const full = s => fs.existsSync(path.join(ROOT, 'assets/img', slug, s + '-full.webp')) ? ` data-full="/assets/img/${slug}/${s}-full.webp"` : '';
  const gallery = shots.length ? `<h3>Screenshots &amp; Art</h3><div class="shots wide">${shots.map(s => `<img src="/assets/img/${slug}/${s}.webp"${full(s)} alt="${esc(shotAlt(s))}" loading="lazy">`).join('')}</div>` : '';
  // iPhone Duo (Dec 21, Richard): games updated for the foldable say so and show their Duo pictures.
  const duoBlock = duo ? `<h3>Made for iPhone Duo</h3><p>${duo.text}</p><div class="shots wide duo">${duo.shots.map(s => `<img src="/assets/img/${slug}/${s}.webp"${full(s)} alt="${esc(name)} on iPhone Duo: ${esc(s.replace(/^duo-\d+-/, '').replace(/-/g, ' '))}" loading="lazy">`).join('')}</div>` : '';
  return `
<header class="game-hero">
  <div class="game-hero-inner">
    <div>
      <p class="back-link"><a href="/work/">← Back to Our Work</a></p>
      <p class="crumbs">${crumbs}</p>
      <span class="page-eyebrow">✦ ${eyebrow}</span><h1 class="page-title">${esc(name)}</h1>
      <p class="game-tagline">${tagline}</p>
      ${heroExtra}
    </div>
    <div class="cover-art${heroWide ? ' wide' : ''}"><img src="/assets/img/${slug}/${heroImg}.webp" alt="${esc(name)}"></div>
  </div>
</header>
<section class="section-wrap">
  <div class="section-inner game-main">
    <div class="prose fu"><h2>About the Game</h2>${about}${gallery}${duoBlock}</div>
    <aside>${aside}</aside>
  </div>
</section>
${cta('Got a Game Idea?', "Let's build your next world together.")}`;
}
const infoCard = (rows, studio) => `<div class="info-card fu"><h2>Game info</h2><table class="info-table"><tbody>${rows.map(([k, val]) => `<tr><th scope="row">${k}</th><td>${val}</td></tr>`).join('')}${studio ? '<tr><th scope="row">Studio</th><td>De-Evolution Studios</td></tr>' : ''}</tbody></table></div>`;

// Each mobile game as a schema.org MobileApplication: what it is, who made it, where to get it.
function appLd(g) {
  const plat = (g.info.find(([k]) => k === 'Platforms') || [, ''])[1];
  const os = [/iPhone|iPad|iOS/.test(plat) && 'iOS', /Android/.test(plat) && 'Android', /web/i.test(plat) && 'Web'].filter(Boolean).join(', ');
  const art = fs.existsSync(path.join(ROOT, 'assets/img', g.slug, 'feature.webp')) ? 'feature' : 'cover';
  const stores = [g.appStore.live && appStoreUrl(g), g.play.live && playUrl(g)].filter(Boolean);
  return { '@type': 'MobileApplication', name: g.name, description: g.tagline, url: `${SITE}/${g.slug}/`, image: `${SITE}/assets/img/${g.slug}/${art}.webp`,
    applicationCategory: 'GameApplication', ...(os && { operatingSystem: os }), author: { '@id': ORG['@id'] }, publisher: { '@id': ORG['@id'] },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, ...(stores.length && { sameAs: stores, installUrl: stores[0] }) };
}

MOBILE.forEach(g => {
  write(`/${g.slug}/`, layout({
    url: `/${g.slug}/`, active: '/work/', title: g.name, // link previews use the wide art when the game has it
    image: `/assets/img/${g.slug}/${fs.existsSync(path.join(ROOT, 'assets/img', g.slug, 'feature.webp')) ? 'feature' : 'cover'}.webp`,
    description: `${g.name}: ${g.tagline}`, ld: [ORG, appLd(g), crumbsLd([['Home', '/'], ['Our Work', '/work/'], [g.name, `/${g.slug}/`]])],
    body: projectPage({
      slug: g.slug, name: g.name, crumbs: gameCrumbs(g), eyebrow: g.type, tagline: g.tagline, heroImg: 'cover',
      heroExtra: `${badges(g)}${g.storeNames ? `<p class="form-note" style="text-align:left">Listed as ${g.storeNames}.</p>` : ''}`,
      about: g.about, shots: g.shots || [], aside: infoCard(g.info, true) + helpCard(g), duo: g.duo,
    }),
  }));

  if (g.privacy) {
    write(`/${g.slug}/privacy/`, layout({
      url: `/${g.slug}/privacy/`, active: '/work/', title: `${g.shortName || g.name} Privacy Policy`,
      description: `What information ${g.name} collects, why, and the choices you have.`,
      body: `${pageHeader('Privacy Policy', esc(g.name), null, { small: true, crumbs: gameCrumbs(g, 'Privacy') })}
<article class="doc"><div class="prose">
${policy(g.privacy)}
</div>
${g.deletion ? `<div class="callout" style="margin-top:40px"><p><strong>Want your data deleted?</strong> See <a href="/${g.slug}/delete/">how to delete your ${esc(g.shortName || g.name)} account and data</a>.</p></div>` : ''}
</article>`,
    }));
  }
  if (g.terms) {
    write(`/${g.slug}/terms/`, layout({
      url: `/${g.slug}/terms/`, active: '/work/', title: `${g.shortName || g.name} Terms of Use`,
      description: `The terms of use for ${g.name} by De-Evolution Studios: accounts, purchases, fair play and what happens if something goes wrong.`,
      body: `${pageHeader('Terms of Use', esc(g.name), null, { small: true, crumbs: gameCrumbs(g, 'Terms') })}
<article class="doc"><div class="prose">
${policy(g.terms)}
</div></article>`,
    }));
  }
  if (g.deletion) write(`/${g.slug}/delete/`, deletePage(g));
});

function deletePage(g) {
  const d = g.deletion, n = esc(g.name);
  const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
  return layout({
    url: `/${g.slug}/delete/`, active: '/work/', title: `Delete your ${g.shortName || g.name} data`,
    description: `How to delete your ${g.name} account and data, made by De-Evolution Studios.`,
    body: `${pageHeader('Account &amp; data deletion', `Delete your ${esc(g.shortName || g.name)} data`, null, { small: true, crumbs: gameCrumbs(g, 'Delete your data') })}
<article class="doc"><div class="prose">
<p class="meta">${n} · by De-Evolution Studios (DE-EVOLUTION STUDIOS LLC)</p>
<div class="callout"><p>${d.account}</p></div>
${d.inApp ? `<h2>Delete it in the game</h2><p>${d.inApp}</p><h2>Or ask us by email</h2>` : '<h2>How to ask for deletion</h2>'}
<ol class="steps">${d.steps.map(s => `<li>${s}</li>`).join('')}</ol>
<h2>What is deleted</h2>${list(d.deleted)}
<h2>What is kept, and for how long</h2>${list(d.kept)}
<h2>Data on your device</h2><p>${d.device}</p>
<p>Read the full <a href="/${g.slug}/privacy/">${n} privacy policy</a>, or email ${mail(`${g.shortName || g.name}: question about my data`)} with any question.</p>
</div></article>`,
  });
}

// ── OLDER PROJECT PAGES ────────────────────────────────────────────────────────────────────────────────────────

Object.entries(OLD).forEach(([slug, p]) => {
  write(`/${slug}/`, layout({
    url: `/${slug}/`, active: '/work/', title: p.name, image: `/assets/img/${slug}/cover.webp`, description: p.description || `${p.name}: ${p.tagline}`,
    ld: [ORG, { '@type': 'Game', name: p.name, description: p.description || p.tagline, url: `${SITE}/${slug}/`, image: `${SITE}/assets/img/${slug}/cover.webp`, author: { '@id': ORG['@id'] } },
      crumbsLd([['Home', '/'], ['Our Work', '/work/'], [p.name, `/${slug}/`]])],
    body: projectPage({
      slug, name: p.name, crumbs: `<a href="/">Home</a> / <a href="/work/">Our Work</a> / ${esc(p.name)}`, eyebrow: p.eyebrow,
      tagline: p.tagline, heroImg: p.hero || 'cover', heroWide: !!p.hero, about: p.about,
      shots: p.gallery || ['shot1', 'shot2', 'shot3'], aside: infoCard(p.info),
    }),
  }));
});

// ── SUPPORT ────────────────────────────────────────────────────────────────────────────────────────────────────

write('/support/', layout({
  url: '/support/', active: '/support/', title: 'Support',
  description: `Help with ${MOBILE.map(g => g.shortName || g.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}: purchases, accounts, deleting your data and how to contact us.`,
  body: `${pageHeader('Player Support', 'How Can<br>We Help?', `Pick your game below, or email <a href="mailto:${CONTACT}">${CONTACT}</a>. You're talking to the people who build the games.`)}
<article class="doc" style="max-width:1000px"><div class="prose">
<div class="support-grid">${MOBILE.map(g => `<a class="support-card" href="#${g.slug}"><img src="/assets/img/${g.slug}/icon.webp" alt="" width="64" height="64"><span>${esc(g.shortName || g.name)}</span></a>`).join('')}</div>
<div class="callout mail-box"><div><strong>Email support</strong><p>Tell us the game, your device (for example iPhone 15 or Pixel 8) and what happened. We reply within 1–2 business days.</p></div><a class="btn-solid btn-sm" href="mailto:${CONTACT}?subject=Support">${CONTACT}</a></div>
${MOBILE.map(g => `<section class="game-faq" id="${g.slug}">
  <div class="game-faq-head"><img src="/assets/img/${g.slug}/icon.webp" alt="" width="44" height="44"><h2>${esc(g.name)}</h2></div>
  <div class="faq-list">${g.faq.map(([q, a]) => `<details class="faq-item"><summary>${q}</summary><div class="faq-a"><p>${a}</p></div></details>`).join('')}</div>
  <p class="game-faq-links"><a href="/${g.slug}/">About the game</a>${g.privacy ? `<a href="/${g.slug}/privacy/">Privacy policy</a>` : ''}${g.deletion ? `<a href="/${g.slug}/delete/">Delete your data</a>` : ''}${g.terms ? `<a href="/${g.slug}/terms/">Terms</a>` : ''}<a href="mailto:${CONTACT}?subject=${encodeURIComponent((g.shortName || g.name) + ' support')}">Email about ${esc(g.shortName || g.name)}</a></p>
</section>`).join('\n')}
<section id="delete" class="game-faq">
  <h2>Deleting your account or data</h2>
  <p>Each game has its own page explaining how to delete your account and data, what is deleted and what is kept:</p>
  <ul>${MOBILE.filter(g => g.deletion).map(g => `<li><a href="/${g.slug}/delete/">${esc(g.name)}</a></li>`).join('')}</ul>
</section>
</div></article>`,
}));

// ── STUDIO PAGES (text from the March 2026 site) ──────────────────────────────────────────────────────────────

write('/about/', layout({
  url: '/about/', active: '/about/', title: 'About', image: '/assets/img/studio/about.webp',
  description: 'De-Evolution Studios was founded in Brooklyn, New York in 2012 and is now headquartered in Munich, Germany.',
  body: `
<header class="about-hero">
  <img src="/assets/img/studio/about.webp" alt="De-Evolution Studios at a gaming convention" class="about-hero-img" width="1200" height="563">
  <div class="about-hero-text">
    <span class="page-eyebrow">✦ Our Story</span>
    <h1 class="about-hero-title">We Are<br>De-Evolution<br>Studios.</h1>
    <p class="about-hero-sub">Storytellers, designers, and players first. We build games because we love them — and because we know exactly what makes one unforgettable.</p>
  </div>
</header>
<div class="stats-bar"><div class="stats-inner">
  <div class="stat-item fu"><div class="stat-num">2012</div><div class="stat-lbl">Founded</div></div>
  <div class="stat-item fu"><div class="stat-num">7+</div><div class="stat-lbl">Games Shipped</div></div>
  <div class="stat-item fu"><div class="stat-num">2</div><div class="stat-lbl">Continents</div></div>
  <div class="stat-item fu"><div class="stat-num">∞</div><div class="stat-lbl">Ideas in Progress</div></div>
</div></div>
<section class="story-wrap">
  <div class="fu">
    <span class="s-eyebrow">✦ Who We Are</span>
    <h2 class="s-title" style="margin-bottom:32px">Built by Players,<br>for Players.</h2>
    <div class="story-body">
      <p>Founded in 2012, De-Evolution Studios is a game development company originally based in Brooklyn, New York, and now headquartered in Munich, Germany.</p>
      <p>At De-Evolution Studios, we live and breathe game design. We build worlds, characters, and stories that stay with you long after the game ends. Our team of designers, developers, storytellers, and artists share one focus — creating games that are easy to pick up but hard to put down.</p>
      <p>Every project starts with the core mechanics. We craft systems that feel intuitive while offering real depth. Whether it's a clever card combo, a unique puzzle twist, or a finely tuned game loop, we're obsessed with balance and gameplay that just feels right.</p>
      <p>We don't stop at our own projects. We help other creators and companies bring their ideas to life. Stuck on character design, world-building, story, or balance? We've got you.</p>
      <p>Games are meant to be shared, explored, and enjoyed. That's why everything we create — from mobile apps to card games — is built to surprise, challenge, and entertain. Our mobile games are built for phones, tablets and now foldables like the iPhone Duo, so they look their best on whatever you play on. We're here to make games fun again, for players and creators alike.</p>
    </div>
  </div>
  <div class="fu">
    <div class="founded-card"><div class="founded-year">2012</div><div class="founded-label">Founded in Brooklyn, NY</div><p class="founded-desc">What started as a passion project in Brooklyn grew into a full studio. More than a decade later, we're still building worlds and still loving every minute of it.</p></div>
    <div class="location-strip">
      <div class="loc-card"><div class="loc-icon">🗽</div><div class="loc-name">Brooklyn, NY</div><div class="loc-sub">Where it started</div></div>
      <div class="loc-card"><div class="loc-icon">🍺</div><div class="loc-name">Munich, DE</div><div class="loc-sub">Where we are now</div></div>
    </div>
  </div>
</section>
<section class="color-band band-red">
  <div class="band-inner">
    <h2 class="band-title fu">What We<br>Believe In.</h2>
    <div class="card-grid">
      ${[['🎮', 'Fun First, Always', "If it's not genuinely fun to play, it's not done. We test obsessively, iterate relentlessly, and don't ship boring. Every game gets the full treatment — no shortcuts."],
         ['🌍', 'Anyone Can Play', 'We specialize in games that are quick to learn and challenging to master. Fun shouldn\'t be gated behind complexity. The best games invite everyone in.'],
         ['❤️', 'Characters Matter', "Characters drive great stories — and great games. Whether it's a hero you root for or a villain you love to hate, we focus on depth, personality, and real connection."],
         ['🤝', 'Collaboration Over Everything', "Whether we're building our own games or helping someone else build theirs, we work as partners. Your vision stays yours — we just bring the skills to make it real."],
         ['⚖️', 'Balance is Everything', "Great game design is about systems that feel fair, fun, and satisfying. We're obsessed with balance — every choice should feel meaningful and every mechanic should earn its place."],
         ['🚀', 'Always Shipping', "Ideas are worthless without execution. We've shipped 7+ games across mobile, card, and board formats — and we're always building the next one. Done beats perfect."]]
        .map(([i, h, p]) => `<div class="band-card fu"><div class="ico">${i}</div><h3>${h}</h3><p>${p}</p></div>`).join('')}
    </div>
  </div>
</section>
<section class="band-bone" style="border-top:none"><div class="section-wrap"><div class="section-inner">
  <div class="section-head fu"><h2 class="s-title">Our Games</h2><a href="/work/" class="btn-outline">See All Projects</a></div>
  <div class="app-grid">${MOBILE.map(appCard).join('')}</div>
</div></div></section>
${cta('Got a Game Idea?', "Let's play. Tell us what you've got — no matter how rough — and let's build something together.")}`,
}));

// ── THE STREAM: Conversations with Claude (Richard's Twitch show, Dec 2026) ─────────────────────────────────────
// Clips: vertical mp4s in assets/video/stream/ with a poster in assets/img/stream/ (same name). Newest first.
const TWITCH = 'https://www.twitch.tv/theoctoog';
const STREAM_CLIPS = [
  ['designed-itself', 'I asked Claude what it looks like. It designed itself.'],
  ['defended-itself', 'I called my AI dumb and it defended itself.'],
  ['close-the-chat', 'What happens to my AI when I close the chat?'],
];
write('/stream/', layout({
  url: '/stream/', active: '/stream/', title: 'Conversations with Claude', image: '/assets/img/stream/designed-itself.jpg',
  description: 'Conversations with Claude: our live Twitch show where Octo and an AI co-host talk about AI, its pros and cons, and your questions. Clips, the orb and where to watch.',
  body: `${pageHeader('Live on Twitch', 'Conversations<br>with Claude.', 'Octo, our studio founder, goes live with Claude as his co-host. We talk about AI, the good and the bad, push its limits and take your questions.')}
<section class="stream-intro section-wrap"><div class="section-inner stream-grid">
  <div class="stream-orb fu"><video src="/assets/video/stream/orb.mp4" poster="/assets/img/stream/orb-poster.webp" autoplay muted loop playsinline aria-label="Claude's on-stream look: a murmuration of glowing particles"></video></div>
  <div class="fu">
    <span class="s-eyebrow">✦ The show</span>
    <h2 class="s-title">A real conversation with an AI.</h2>
    <div class="story-body">
      <p>No script. Octo and Claude, an AI, sit down and talk: what AI is, what it gets right and wrong, where it helps and where it worries people. Octo pushes it, tests its limits and argues back. Game design comes up too, since that's what we do at De-Evolution Studios in Munich.</p>
      <p>Chat is part of the show. Claude hears the conversation, reads your questions and answers live.</p>
      <p>That glowing swarm is Claude. We asked it what it thinks it looks like, and it designed itself: a murmuration of thousands of little lights that moves when it talks.</p>
      <p>Come say hi in chat. Type <strong>!claude</strong> and your question, and the co-host answers live.</p>
    </div>
    <p class="stream-ctas"><a href="${TWITCH}" class="btn-solid" target="_blank" rel="noopener">Watch on Twitch</a> <a href="${DISCORD}" class="btn-outline" target="_blank" rel="noopener">Join our Discord</a></p>
  </div>
</div></section>
<section class="band-bone"><div class="section-wrap"><div class="section-inner">
  <div class="section-head fu"><h2 class="s-title">Clips</h2><a href="${TWITCH}/clips" class="btn-outline" target="_blank" rel="noopener">All clips on Twitch</a></div>
  <div class="clip-grid">${STREAM_CLIPS.map(([f, t]) => `<figure class="clip fu"><video src="/assets/video/stream/${f}.mp4" poster="/assets/img/stream/${f}.jpg" controls playsinline preload="none"></video><figcaption>${esc(t)}</figcaption></figure>`).join('')}</div>
  <p class="clip-more fu">More every week on <a href="https://www.youtube.com/channel/UCbZWVtqZuqr15MBmtHR6a6Q/shorts" target="_blank" rel="noopener">YouTube Shorts</a>, <a href="https://www.tiktok.com/@deevolutionstudios" target="_blank" rel="noopener">TikTok</a> and <a href="https://www.instagram.com/deevolutionstudios/" target="_blank" rel="noopener">Instagram</a>.</p>
</div></div></section>
<section class="section-wrap"><div class="section-inner">
  <div class="section-head fu"><h2 class="s-title">What we make</h2><a href="/work/" class="btn-outline">See All Projects</a></div>
  <div class="app-grid">${MOBILE.map(appCard).join('')}</div>
</div></section>`,
}));

const SERVICES = [
  ['development', '01', 'pill-y', '🎮 Development', 'Game Development', 'Start a Project',
    ["At De-Evolution Studios, we don't just build games — we create worlds players want to dive into. From the first concept sketch to the final polished release, we handle every part of the development process.",
     "Whether it's mobile, card, board, or digital, we focus on making games that are easy to pick up but hard to put down. We work closely through every stage — designing systems, programming, testing, and refining until the game feels just right.",
     'If you have an idea or just a rough concept, we can help turn it into a fully developed game ready to play.'],
    ['Mobile game development for phones, tablets and foldables (iOS &amp; Android)', 'Card &amp; board game design and production', 'Game systems, mechanics, and programming', 'Playtesting, balancing, and polish', 'Concept to launch — full production pipeline']],
  ['story', '02', 'pill-b', '✍️ Story', 'Character &amp; Story Creation', 'Tell Us Your Story',
    ["Characters and story are what give games heart — and that's where we shine. We create unique characters players care about, with designs that stick and stories that pull them in.",
     "Whether it's a mischievous mummy, a heroic warrior, or a talking cat with attitude, we craft personalities that add depth and humor to every game. Our writers and artists work side by side to design worlds, write dialogue, and build lore that fits your vision.",
     "If you've got a rough idea or just a vibe you're chasing, we'll bring it to life with fully fleshed-out characters and a story players want to follow to the end."],
    ['Original character concept &amp; design', 'World building and lore development', 'Dialogue writing and narrative scripting', 'Character backstories and personality profiles', 'Art direction and visual identity for characters']],
  ['balancing', '03', 'pill-g', '⚖️ Balancing', 'Game Design &amp; Balancing', 'Fix My Game',
    ["We know great game design is all about balance — systems that feel fair, fun, and satisfying every time you play. Whether it's skill trees, combat mechanics, economy systems, or just making sure every choice feels rewarding, we break it all down and rebuild until it works.",
     "We dive deep into the mechanics, test what works, and toss what doesn't. We can analyze your game's strengths and weaknesses, offer fresh ideas, and make sure everything fits together seamlessly.",
     "Whether you're stuck mid-development or polishing your final build, we're here to help fine-tune every element until your game is as fun to play as you imagined."],
    ['Mechanics analysis and redesign', 'Economy &amp; progression system balancing', 'Combat and skill tree tuning', 'Player experience and difficulty curve review', 'Structured playtesting and feedback sessions']],
  ['consulting', '04', 'pill-p', '💡 Consulting', 'Creative Consultation', 'Get Fresh Eyes',
    ["Sometimes you just need a fresh set of eyes — and that's where we come in. Whether you're stuck in a creative block or just want feedback on what you've built so far, we're here to help.",
     "We'll review your game, test systems, dive into your world, and point out what's working and where things can improve. From early prototypes to near-finished builds, we help you solve problems, balance gameplay, sharpen mechanics, and polish your story.",
     'Think of us as the creative partner who jumps in when you need that extra push to make your game the best it can be.'],
    ['Full game review and written feedback report', 'Creative direction and concept development', 'Identifying gaps in mechanics, story, or UX', 'Strategic roadmap for next development phase', 'One-on-one sessions with our creative team']],
];

write('/services/', layout({
  url: '/services/', active: '/services/', title: 'Services',
  description: 'Game development, character and story creation, game design and balancing, and creative consultation from De-Evolution Studios.',
  body: `${pageHeader('What We Do', 'How We Can<br>Help You.', "Got an idea stuck in your head? Whether you're starting fresh or stuck somewhere in the middle — we jump in and help make it real.")}
<div class="services-list">
${SERVICES.map(([id, num, pill, pl, name, btn, ps, bl]) => `<section class="service-block fu" id="${id}">
  <div><div class="service-number" aria-hidden="true">${num}</div><span class="pill ${pill}">${pl}</span><h2 class="service-name">${name}</h2></div>
  <div><div class="service-desc">${ps.map(p => `<p>${p}</p>`).join('')}</div><ul class="bullets">${bl.map(b => `<li>${b}</li>`).join('')}</ul><a href="/contact/" class="btn-solid">${btn}</a></div>
</section>`).join('\n')}
</div>
<section class="color-band band-green">
  <div class="band-inner">
    <h2 class="band-title fu">Why Work<br>With <span class="hollow">Us?</span></h2>
    <div class="card-grid">
      <div class="band-card fu"><div class="ico">🎯</div><h3>We've Done It</h3><p>7+ games shipped across mobile, card, and board formats. We don't just consult — we build. You're working with a team that has actually shipped what you're trying to make.</p></div>
      <div class="band-card fu"><div class="ico">🤝</div><h3>Your Vision, Always</h3><p>We work with you, not for you. Your idea stays yours. We bring the skills, you bring the vision — and together we make something players love.</p></div>
      <div class="band-card fu"><div class="ico">😂</div><h3>Fun Is Non-Negotiable</h3><p>If it's not fun to play, it's not done. We test obsessively, iterate relentlessly, and don't ship boring. Every project gets the full treatment.</p></div>
    </div>
  </div>
</section>
<section class="band-bone" style="border-top:none"><div class="section-wrap"><div class="section-inner">
  <h2 class="s-title fu">How It Works</h2>
  <div class="process-steps">
    <div class="process-step fu"><div class="step-num">01</div><div class="step-title">Tell Us Your Idea</div><p class="step-desc">Drop us a message with your concept — no matter how rough. We love big ideas and small sparks equally.</p></div>
    <div class="process-step fu"><div class="step-num">02</div><div class="step-title">We Talk It Through</div><p class="step-desc">We jump on a call, ask the right questions, and figure out what you actually need — not just what you asked for.</p></div>
    <div class="process-step fu"><div class="step-num">03</div><div class="step-title">We Get to Work</div><p class="step-desc">Design, build, test, refine. You're in the loop every step. No black box — we collaborate throughout.</p></div>
    <div class="process-step fu"><div class="step-num">04</div><div class="step-title">You Get a Game</div><p class="step-desc">Something players can actually pick up and play. Polished, fun, and exactly what you imagined — or better.</p></div>
  </div>
</div></div></section>
${cta('Ready to Build?', "Tell us what you've got. We'll take it from there.")}`,
}));

const PICKS = [['development', '🎮', 'I need a game built from scratch'], ['characters', '✍️', 'I need characters &amp; story'], ['balancing', '⚖️', 'I need design &amp; balancing help'], ['consulting', '💡', 'I need creative consultation'], ['other', '🙋', 'Something else entirely']];
const FAQ_CONTACT = [
  ['What kinds of projects do you take on?', "We work on mobile games, card games, board games, and digital projects. We also offer character design, story creation, game balancing, and creative consultation for other developers and studios. If it involves games, we're interested."],
  ['Do you work with first-time game creators?', "Absolutely — that's one of our favorite things. If you have an idea and you're not sure where to start, we'll walk you through the whole process. No experience required. Just bring your excitement."],
  ['How does a project typically start?', "Send us a message and we'll set up a call. We'll ask questions, listen, and figure out what you actually need. Then we put together a plan and go from there. It really is that simple."],
  ['Can you help if my game is already in development?', 'Yes — and we do it a lot. Whether you need fresh eyes on mechanics, help balancing systems, or someone to develop your story and characters mid-production, we can jump in at any stage.'],
  ['Where are you based?', "We're headquartered in Munich, Germany, with roots in Brooklyn, New York. We work with clients worldwide — time zones have never been a problem."],
  ['I need help with one of your games.', `Head to <a href="/support/">player support</a>, or email <a href="mailto:${CONTACT}">${CONTACT}</a>.`],
];

write('/contact/', layout({
  url: '/contact/', title: "Let's Talk",
  description: 'Tell De-Evolution Studios about your game idea, or ask about one of our games.',
  body: `${pageHeader('Get In Touch', "Let's Talk.", "Got a game idea stuck in your head? Need help with characters, balancing, or story? <strong>We're here for all of it.</strong>")}
<section class="form-section">
  <div class="form-inner">
    <div class="fu">
      <span class="s-eyebrow">✦ What Do You Need?</span>
      <h2 class="s-title">Tell Us What<br>You've Got.</h2>
      <p class="form-intro">Whether you're starting from scratch or stuck in the middle — pick what fits best and we'll reach out to talk it through. Need help with one of our games? <a href="/support/">Player support is here.</a></p>
      <fieldset class="service-picks" style="border:0"><legend class="s-eyebrow" style="margin-bottom:10px">Pick one</legend>
        ${PICKS.map(([val, ico, txt]) => `<label class="service-pick"><input type="radio" name="need" value="${val}" form="contactForm"><span class="service-pick-dot"></span><span>${ico} &nbsp;${txt}</span></label>`).join('\n        ')}
      </fieldset>
    </div>
    <div class="fu">
      <form class="contact-form" id="contactForm" action="https://formspree.io/f/meepjead" method="POST">
        <div class="form-row">
          <div class="form-group"><label for="fname">First Name</label><input type="text" id="fname" name="first_name" placeholder="Lil'" autocomplete="given-name" required></div>
          <div class="form-group"><label for="lname">Last Name</label><input type="text" id="lname" name="last_name" placeholder="Cthulhu" autocomplete="family-name" required></div>
        </div>
        <div class="form-group"><label for="email">Email Address</label><input type="email" id="email" name="email" placeholder="you@yourstudio.com" autocomplete="email" required></div>
        <div class="form-group"><label for="subject">Subject</label><input type="text" id="subject" name="subject" placeholder="What's this about?" required></div>
        <div class="form-group"><label for="message">Tell Us About Your Project</label><textarea id="message" name="message" placeholder="Give us the pitch — no idea is too rough. Tell us what you're building, where you're stuck, or what you need. The more you share, the better we can help." required></textarea></div>
        <button type="submit" class="form-submit">Send It Over →</button>
        <p class="form-note">We'll get back to you within 1–2 business days. Your message is sent through Formspree; see our <a href="/privacy/#contact">privacy notice</a>.</p>
      </form>
      <div class="form-success" id="formSuccess" tabindex="-1" role="status"><div style="font-size:3rem;margin-bottom:16px">🎮</div><h3>Message Sent!</h3><p>We've got your message and we'll be in touch soon. In the meantime, check out <a href="/work/">our work</a> or browse <a href="/services/">our services</a>.</p></div>
    </div>
  </div>
</section>
<section class="band-bone"><div class="section-wrap"><div class="section-inner split-2">
  <div class="fu"><span class="s-eyebrow">✦ FAQ</span><h2 class="s-title">Common<br>Questions.</h2></div>
  <div class="faq-list fu">${FAQ_CONTACT.map(([q, a]) => `<details class="faq-item"><summary>${q}</summary><div class="faq-a"><p>${a}</p></div></details>`).join('')}</div>
</div></div></section>`,
}));

// ── NEWS & DEVLOG (posts in tools/news.js) ──────────────────────────────────────────────────────────────────────

const newsDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const newsGame = p => p.game && MOBILE.find(g => g.slug === p.game);
const newsImg = p => p.image || (newsGame(p) && newsGame(p).slug !== 'colorwise' ? `/assets/img/${p.game}/feature.webp` : null);
const testerBox = p => p.testers ? (() => { const g = typeof p.testers === 'string' && MOBILE.find(x => x.slug === p.testers);
  return `<div class="tester-box"><div><strong>Want to play it before anyone else?</strong><p>We're looking for testers${g ? ` for ${esc(g.name)}` : ''}. Sign up and we'll get in touch when there's a build to try.</p></div><a class="btn-solid btn-sm" href="/testers/${g ? `?game=${g.slug}` : ''}">Become a tester</a></div>`; })() : '';
const gamesInNews = [...new Set(NEWS.map(p => p.game).filter(Boolean))].map(s => MOBILE.find(g => g.slug === s)).filter(Boolean);
const [lead, ...rest] = NEWS;
write('/news/', layout({
  url: '/news/', active: '/news/', title: 'News & Devlog',
  description: 'News, launches, tester calls and behind-the-scenes notes from De-Evolution Studios.',
  body: `${pageHeader('News &amp; Devlog', 'What We’re<br>Building.', 'Launches, updates, tester calls and notes from the workshop.')}
<section class="news-wrap">
${lead ? `<a class="post-lead fu" href="/news/${lead.slug}/" data-game="${lead.game || ''}">
  ${newsImg(lead) ? `<img src="${newsImg(lead)}" alt="" width="1024" height="500">` : ''}
  <div class="post-lead-body"><p class="post-date">Latest · ${newsDate(lead.date)}</p><h2>${esc(lead.title)}</h2><p>${esc(lead.summary)}</p><span class="post-more">Read more →</span></div>
</a>` : '<p>No news yet. Check back soon.</p>'}
${gamesInNews.length > 1 ? `<div class="news-filter" role="group" aria-label="Filter by game"><button type="button" class="on" data-f="">All</button>${gamesInNews.map(g => `<button type="button" data-f="${g.slug}">${esc(g.shortName || g.name)}</button>`).join('')}</div>` : ''}
${rest.length ? `<div class="post-grid">${rest.map(p => { const g = newsGame(p); return `<a class="post-card fu" href="/news/${p.slug}/" data-game="${p.game || ''}">
  ${g ? `<img src="/assets/img/${g.slug}/icon.webp" alt="" width="56" height="56" loading="lazy">` : ''}
  <div><p class="post-date">${newsDate(p.date)}</p><h2>${esc(p.title)}</h2><p>${esc(p.summary)}</p></div>
</a>`; }).join('\n')}</div>` : ''}
<div class="tester-box"><div><strong>Want to test our next game?</strong><p>Get early builds before anyone else and help us make them better.</p></div><a class="btn-solid btn-sm" href="/testers/">Become a tester</a></div>
<p class="rss-line"><a href="/news/feed.xml">RSS feed</a></p>
</section>
<script>document.querySelectorAll('.news-filter button').forEach(function(b){b.addEventListener('click',function(){var f=b.dataset.f;document.querySelectorAll('.news-filter button').forEach(function(x){x.classList.toggle('on',x===b)});document.querySelectorAll('.post-lead,.post-card').forEach(function(c){c.hidden=!!f&&c.dataset.game!==f})})});</script>`,
}));
NEWS.forEach(p => {
  const g = newsGame(p), img = newsImg(p);
  write(`/news/${p.slug}/`, layout({
    url: `/news/${p.slug}/`, active: '/news/', title: p.title, description: p.summary, image: img || undefined,
    body: `${pageHeader(newsDate(p.date), esc(p.title), null, { small: true, crumbs: '<a href="/">Home</a> / <a href="/news/">News</a>' })}
<article class="doc"><div class="prose">
${img ? `<img class="post-hero" src="${img}" alt="" width="1024" height="500">` : ''}${p.body.trim()}
${testerBox(p)}
${g ? `<p style="margin-top:28px"><a href="/${g.slug}/">More about ${esc(g.name)} →</a></p>` : ''}
<p><a href="/news/">← All news</a></p>
</div></article>`,
  }));
});
const xml = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
fs.writeFileSync(path.join(ROOT, 'news/feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>De-Evolution Studios news</title><link>${SITE}/news/</link><description>News, launches and tester calls from De-Evolution Studios.</description><language>en</language>
${NEWS.map(p => `<item><title>${xml(p.title)}</title><link>${SITE}/news/${p.slug}/</link><guid>${SITE}/news/${p.slug}/</guid><pubDate>${new Date(p.date + 'T12:00:00Z').toUTCString()}</pubDate><description>${xml(p.summary)}</description></item>`).join('\n')}
</channel></rss>
`);

// ── TESTER SIGN-UP (Formspree, like the contact form) ──────────────────────────────────────────────────────────

write('/testers/', layout({
  url: '/testers/', title: 'Become a tester',
  description: 'Sign up to test De-Evolution Studios games before they are released.',
  body: `${pageHeader('Testers wanted', 'Play It<br>First.', 'Get early builds of our games before anyone else, and help us make them better.')}
<section class="doc"><div class="prose">
<p>When a game is ready for testing, we'll email you an invite for TestFlight (iPhone) or Google Play testing (Android).
Testing is free, and you can stop at any time.</p>
<form class="contact-form tester-form" id="testerForm" action="https://assets.mailerlite.com/jsonp/2770936/forms/203289329782490467/subscribe" method="POST">
  <input type="hidden" name="ml-submit" value="1"><input type="hidden" name="anticsrf" value="true">
  <div class="form-group"><label for="tname">Your name</label><input type="text" id="tname" name="fields[name]" autocomplete="name" required></div>
  <div class="form-group"><label for="temail">Email address</label><input type="email" id="temail" name="fields[email]" autocomplete="email" required></div>
  <div class="form-group"><label for="tgame">Which game?</label><select id="tgame" name="fields[game]">${TESTING.map(t => `<option value="${t.slug}">${esc(t.name)}</option>`).join('')}</select></div>
  <div class="form-group"><label for="tphone">Your phone</label><select id="tphone" name="fields[device]"><option>iPhone</option><option>Android</option><option>Both</option></select></div>
  <button type="submit" class="form-submit">Sign me up →</button>
  <p class="form-note">We'll email you test invites and news when our games launch; you can unsubscribe at any time. Your sign-up is kept in our mailing list at MailerLite; see our <a href="/privacy/#testers">privacy notice</a>.</p>
</form>
<div class="form-success" id="testerSuccess" tabindex="-1" role="status"><h3>Almost there!</h3><p>Check your inbox and tap the button in our email to confirm. Then we'll email you when there's something to test. In the meantime, see <a href="/news/">what we're building</a>.</p></div>
</div></section>
<script>(function(){var g=new URLSearchParams(location.search).get('game'),s=document.getElementById('tgame');if(g&&s&&s.querySelector('option[value="'+g+'"]'))s.value=g;})();</script>`,
}));

// ── PROJECT FLIP (the secret game; tools/flip.js) ─────────────────────────────────────────────────────────────

{
  const FLIP = require('./flip');
  const day = n => { const d = new Date(FLIP.start + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 7 * (n - 1)); return d; };
  const when = n => day(n).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const shown = new Map(FLIP.revealed.map(f => [f.n, f]));
  const next = shown.size < FLIP.total ? shown.size + 1 : null;
  const nextIso = next ? day(next).toISOString().slice(0, 10) + 'T09:00:00+01:00' : '';
  const card = n => {
    const f = shown.get(n);
    return f ? `<li class="pf-card pf-out"><div class="pf-pic"><img src="/assets/img/flip/${f.file}.webp" alt="${esc(f.name)}" width="480" height="640" loading="lazy"></div>
  <div class="pf-cap"><span class="pf-num">No. ${n}</span><strong class="pf-name">${esc(f.name)}</strong><span class="pf-fac">${esc(f.faction)}</span><p>${esc(f.line)}</p></div></li>`
      : `<li class="pf-card${n === next ? ' pf-next' : ''}"><div class="pf-pic"><img src="/assets/img/flip/shadow-${n}.webp" alt="A Champion still in the shadows" width="480" height="640" loading="lazy"><span class="pf-q" aria-hidden="true">?</span></div>
  <div class="pf-cap"><span class="pf-num">No. ${n}</span><strong class="pf-name">???</strong><span class="pf-fac">Steps out ${when(n)}</span></div></li>`;
  };
  write('/flip/', layout({
    url: '/flip/', title: 'Project Flip',
    description: 'Project Flip: a secret new game from De-Evolution Studios. One Champion steps out of the shadows every Monday. Alpha testers wanted.',
    image: '/assets/img/flip/og.jpg',
    body: `<style>
body{background:#0a0814}
.pf{background:radial-gradient(ellipse 80% 60% at 50% 0%,#2a1660 0%,#0a0814 70%);color:#ece6ff;padding:150px 24px 90px;overflow:hidden}
.pf-in{max-width:1180px;margin:0 auto}
.pf-eyebrow{font-family:'Space Mono',monospace;font-weight:700;font-size:.8rem;letter-spacing:.22em;color:#b9a6ff;text-transform:uppercase}
.pf-stamp{display:inline-block;margin-top:18px;border:3px solid #ff4d6d;color:#ff4d6d;font-family:'Space Mono',monospace;font-weight:700;letter-spacing:.3em;padding:4px 14px;transform:rotate(-4deg);font-size:.9rem}
.pf h1{font-family:'Alfa Slab One',serif;font-weight:400;font-size:clamp(3.2rem,11vw,8rem);line-height:.95;margin:22px 0 18px;color:#fff;text-shadow:0 0 40px rgba(140,90,255,.55)}
.pf-lead{max-width:640px;font-size:1.15rem;color:#cfc6ef}
.pf-stage{position:relative;padding:4px 0 70px;margin-top:14px}
.pf-stage h1,.pf-stage .pf-lead{position:relative;z-index:1;text-shadow:0 2px 12px #0a0814,0 0 3px #0a0814}
.pf-stage h1{margin-top:0}
.pf-line{position:absolute;z-index:0;top:0;bottom:0;left:-24px;right:-24px;display:flex;align-items:flex-end;justify-content:flex-end;pointer-events:none;
  -webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,.35) 0%,#000 55%),linear-gradient(180deg,#000 70%,transparent 100%);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,rgba(0,0,0,.35) 0%,#000 55%),linear-gradient(180deg,#000 70%,transparent 100%);mask-composite:intersect}
.pf-line img{height:100%;width:auto;margin-left:-5%;flex:none;filter:drop-shadow(0 0 1.5px #a98bff) drop-shadow(0 0 12px rgba(150,110,255,.55))}
.pf-line img:nth-child(even){height:88%}
.pf-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;margin:80px 0 26px}
.pf h2{font-family:'Oswald',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:2rem;color:#fff;margin:0}
.pf-count{font-family:'Space Mono',monospace;color:#b9a6ff;font-size:.95rem}
.pf-count b{color:#fff}
.pf-roster{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.pf-card{background:linear-gradient(180deg,#171230,#0e0b1d);border:1px solid #2c2452;border-radius:16px;overflow:hidden}
.pf-pic{position:relative;aspect-ratio:3/4;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(ellipse 70% 55% at 50% 70%,rgba(120,70,255,.45),transparent 70%)}
.pf-pic img{width:92%;height:auto;display:block;filter:drop-shadow(0 0 2px #a98bff) drop-shadow(0 0 14px rgba(150,110,255,.55))}
.pf-out .pf-pic{background:radial-gradient(ellipse 70% 55% at 50% 70%,rgba(255,200,90,.35),transparent 70%)}
.pf-out .pf-pic img{filter:drop-shadow(0 10px 18px rgba(0,0,0,.6))}
.pf-pic{container-type:inline-size}
.pf-lead a{color:#fff;text-decoration:underline;text-decoration-color:#7c4dff;text-underline-offset:4px}
.pf-q{position:absolute;top:56%;left:50%;transform:translate(-50%,-50%);line-height:1;font-family:'Alfa Slab One',serif;font-size:min(13.6rem,76cqw);color:rgba(220,205,255,.85);text-shadow:0 0 24px #7c4dff}
.pf-next{border-color:#7c4dff;box-shadow:0 0 0 1px #7c4dff,0 0 34px rgba(124,77,255,.35)}
.pf-next .pf-q{animation:pfpulse 2.4s ease-in-out infinite}
@keyframes pfpulse{50%{opacity:.35}}
.pf-cap{padding:14px 16px 18px}
.pf-num{display:block;font-family:'Space Mono',monospace;font-size:.75rem;color:#8f80c7;letter-spacing:.12em}
.pf-name{display:block;font-family:'Oswald',sans-serif;font-size:1.45rem;text-transform:uppercase;letter-spacing:.05em;color:#fff;margin:2px 0}
.pf-fac{font-family:'Space Mono',monospace;font-size:.8rem;color:#ffcf6a}
.pf-card:not(.pf-out) .pf-fac{color:#b9a6ff}
.pf-cap p{margin:8px 0 0;font-size:.95rem;color:#cfc6ef;line-height:1.5}
.pf-timer{margin-top:28px;text-align:center;font-family:'Space Mono',monospace;color:#cfc6ef}
.pf-timer b{font-size:1.6rem;color:#fff;letter-spacing:.06em;display:block;margin-top:4px}
.pf-alpha{margin:90px auto 0;max-width:620px;background:#120e26;border:1px solid #3a2f6e;border-radius:20px;padding:36px}
.pf-alpha p{color:#cfc6ef}
.pf-alpha label{color:#ece6ff}
.pf-alpha input,.pf-alpha select{background:#0a0814;color:#fff;border-color:#3a2f6e}
.pf-alpha .form-submit{background:#7c4dff;border-color:#7c4dff;color:#fff}
.pf-alpha .form-note,.pf-alpha .form-note a{color:#9d90cf}
.pf-alpha .form-success h3{color:#fff}
.pf-alpha .form-success,.pf-alpha .form-success p{color:#cfc6ef}
.pf-alpha .form-success a{color:#b9a6ff}
@media (max-width:900px){.pf-roster{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:420px){.pf{padding-top:120px}.pf-roster{gap:12px}.pf-cap{padding:12px}.pf-name{font-size:1.15rem}.pf-alpha{padding:24px}}
@media (prefers-reduced-motion:reduce){.pf-next .pf-q{animation:none}}
</style>
<section class="pf"><div class="pf-in">
  <div class="pf-eyebrow">De-Evolution Studios · File 001</div>
  <div class="pf-stamp">CLASSIFIED</div>
  <div class="pf-stage">
  <div class="pf-line" aria-hidden="true">${[2, 5, 3, 8, 6, 4, 7, 1].map(n => `<img src="/assets/img/flip/shadow-${n}.webp" alt="" width="480" height="640">`).join('')}</div>
  <h1>Project Flip</h1>
  <p class="pf-lead">Something new is being dealt. We can't show you the game yet. What we can do is introduce our Champions. Every Monday, another one steps out of the shadows. Want to know more? <a href="#alpha">Sign up to be an Alpha Tester.</a></p>
  </div>

  <div class="pf-head"><h2>The Champions</h2><div class="pf-count"><b>${shown.size}</b> of ${FLIP.total} revealed</div></div>
  <ul class="pf-roster">${Array.from({ length: FLIP.total }, (_, i) => card(i + 1)).join('\n')}</ul>
  ${next ? `<div class="pf-timer" id="pfTimer" data-at="${nextIso}">Next Champion steps out ${when(next)}<b id="pfLeft"></b></div>` : ''}

  <div class="pf-alpha" id="alpha">
    <h2>Join the alpha</h2>
    <p>We're picking a small group of players to play it first, before anyone else has seen it. Sign up and we'll be in touch when it's your turn.</p>
    <form class="contact-form tester-form" id="testerForm" action="https://assets.mailerlite.com/jsonp/2770936/forms/203289329782490467/subscribe" method="POST">
      <input type="hidden" name="ml-submit" value="1"><input type="hidden" name="anticsrf" value="true"><input type="hidden" name="fields[game]" value="project-flip">
      <div class="form-group"><label for="tname">Your name</label><input type="text" id="tname" name="fields[name]" autocomplete="name" required></div>
      <div class="form-group"><label for="temail">Email address</label><input type="email" id="temail" name="fields[email]" autocomplete="email" required></div>
      <div class="form-group"><label for="tphone">Your phone</label><select id="tphone" name="fields[device]"><option>iPhone</option><option>Android</option><option>Both</option></select></div>
      <button type="submit" class="form-submit">Count me in →</button>
      <p class="form-note">We'll email you when the alpha opens, and news when our games launch; you can unsubscribe at any time. Your sign-up is kept in our mailing list at MailerLite; see our <a href="/privacy/#testers">privacy notice</a>.</p>
    </form>
    <div class="form-success" id="testerSuccess" tabindex="-1" role="status"><h3>You're on the list.</h3><p>Check your inbox and tap the button in our email to confirm. Then keep an eye on this page: a new Champion steps out every Monday.</p></div>
  </div>
</div></section>
<script>(function(){var t=document.getElementById('pfTimer'),o=document.getElementById('pfLeft');if(!t||!o)return;var at=new Date(t.dataset.at).getTime();
function tick(){var s=Math.max(0,Math.floor((at-Date.now())/1000));if(!s){o.textContent='Any moment now…';return;}
var d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=s%60;o.textContent=d+'d '+String(h).padStart(2,'0')+'h '+String(m).padStart(2,'0')+'m '+String(x).padStart(2,'0')+'s';}
tick();setInterval(tick,1000);})();</script>`,
  }));
}

// ── PRIVACY (this website) AND IMPRESSUM ───────────────────────────────────────────────────────────────────────

write('/privacy/', layout({
  url: '/privacy/', title: 'Privacy',
  description: 'Privacy for deevolutionstudios.com, and links to the privacy policy of each De-Evolution Studios game.',
  body: `${pageHeader('Privacy', 'Privacy at<br>De-Evolution.', null, { small: true })}
<article class="doc"><div class="prose">
<h2>Our games</h2>
<p>Each game has its own privacy policy, because each one uses different services:</p>
<ul>${MOBILE.map(g => g.privacy ? `<li><a href="/${g.slug}/privacy/">${esc(g.name)} privacy policy</a>${g.deletion ? ` · <a href="/${g.slug}/delete/">delete your data</a>` : ''}</li>` : `<li>${esc(g.name)}: its policy will be published here before the apps launch.</li>`).join('')}</ul>

<h2>This website</h2>
<p class="meta">deevolutionstudios.com · Effective ${CF_ANALYTICS_TOKEN && CF_ANALYTICS_SINCE ? CF_ANALYTICS_SINCE : 'October 23, 2026'}</p>
<p>This notice covers the website deevolutionstudios.com, run by DE-EVOLUTION STUDIOS LLC ("we", "us"). The games are covered by their own policies above.</p>
<h3>Visiting the site</h3>
${CF_ANALYTICS_TOKEN ? `<p>The site has no accounts and no advertising, and it sets no cookies. To count visits we use Cloudflare Web
Analytics: when a page loads, it records the page, where the visit came from (the referring site), your browser and
device type, your country and how fast the page loaded. It uses no cookies or other storage on your device, doesn't
build a profile of you or follow you to other sites, and doesn't keep your IP address. We see only totals. See
<a href="https://www.cloudflare.com/privacypolicy/">Cloudflare's privacy policy</a>.</p>
<p>Our host, Hostinger,` : `<p>The site has no accounts, no advertising and no analytics or tracking, and it sets no cookies. Our host, Hostinger,`}
keeps standard server logs to deliver and secure the site: your IP address, the date and time, the page requested,
and your browser's user agent. We use them only to run and protect the site. See
<a href="https://www.hostinger.com/legal/privacy-policy">Hostinger's privacy policy</a>.</p>
<p>The fonts and images are served from this site itself; your browser doesn't contact Google Fonts or any other
third party to show these pages. Store badges link to the App Store and Google Play, which have their own policies.</p>
<h3 id="contact">The contact form</h3>
<p>If you send a message through the <a href="/contact/">contact form</a>, the name, email address, subject and
message you enter are sent to us through Formspree, which delivers them to our inbox. We use them only to answer you,
and delete them when they are no longer needed for that. See <a href="https://formspree.io/legal/privacy-policy/">Formspree's
privacy policy</a>. If you email us directly, your email is handled by our email provider, Hostinger.</p>
<h3 id="testers">Signing up as a tester</h3>
<p>If you sign up on the <a href="/testers/">tester page</a>, the name, email address, game and phone type you enter
are kept in our mailing list at MailerLite (<a href="https://www.mailerlite.com/legal/privacy-policy">MailerLite's privacy
policy</a>), after you confirm by email. We use them to invite you to test our games (by email, and by adding your email to
Apple's TestFlight or Google Play's testing list for that game, whose own policies then apply) and to email you news when
our games launch. Every email has an unsubscribe link. We delete your details when you ask us to.</p>
<h3 id="news">New game alerts</h3>
<p>If you sign up for new game alerts (in the footer of our website), your first name and email address are kept in our
mailing list at MailerLite (<a href="https://www.mailerlite.com/legal/privacy-policy">MailerLite's privacy policy</a>) after
you confirm by email. We use them only to email you when we release a new game. Every email has an unsubscribe link, and we
delete your details when you ask us to.</p>
<h3>Your rights</h3>
<p>You can ask us for a copy of the information we hold about you, or ask us to correct or delete it, by emailing
<a href="mailto:${CONTACT}">${CONTACT}</a>. If you live in the European Union or the UK, you can also object to how
we use it and complain to a data protection authority.</p>
<h3>Changes</h3>
<p>If we change this notice, we'll update this page and the date above.</p>
</div></article>`,
}));

write('/impressum/', layout({
  url: '/impressum/', title: 'Impressum',
  description: 'Legal notice (Impressum) for De-Evolution Studios.',
  body: `${pageHeader('Legal notice', 'Impressum', null, { small: true })}
<article class="doc"><div class="prose">
<p>Angaben gemäß § 5 DDG · Information according to § 5 of the German Digital Services Act</p>
<h2>Provider</h2>
<p>DE-EVOLUTION STUDIOS LLC<br>
Donnersbergerstraße 38<br>
80634 München<br>
Germany</p>
<p>Represented by: Richard Laufenburger, Managing Member<br>
Limited liability company registered in New York, USA</p>
<h2>Contact</h2>
<p>Email: <a href="mailto:${CONTACT}">${CONTACT}</a><br>
Phone: <a href="tel:+491728161503">+49 172 8161503</a></p>
<h2>Responsible for content</h2>
<p>Richard Laufenburger, Donnersbergerstraße 38, 80634 München (§ 18 Abs. 2 MStV)</p>
<h2>Consumer dispute resolution</h2>
<p>We are not willing or obliged to take part in dispute resolution proceedings before a consumer arbitration board.</p>
</div></article>`,
}));

// ── 404, ROBOTS, SITEMAP ───────────────────────────────────────────────────────────────────────────────────────

write('/404.html', layout({
  url: '/404.html', title: 'Page not found', noindex: true, description: 'This page could not be found.',
  body: `${pageHeader('Error 404', 'Sploosh!<br>Not Found.', "That page fell in the swamp. Try one of these instead.")}
<section class="section-wrap"><div class="section-inner"><div class="acts"><a class="btn-solid" href="/">Home</a><a class="btn-outline" href="/#games">Our games</a><a class="btn-outline" href="/support/">Support</a></div></div></section>`,
}), { sitemap: false });

// ── "MORE FROM US" LIST ────────────────────────────────────────────────────────────────────────────────────────
// /promo/games.json: the list every game's "More from us" card reads when it opens (Mergy's Settings first, Nov 4).
// Which games are in it, and their order: PROMO below. Store links come from each game's `live` flags in games.js, so
// a game that goes live in a store shows its button in every game without an app update. Read from any app or site
// (CORS open in .htaccess); the games keep their last copy for offline.
const PROMO = ['elementra', 'mergy', 'dumpling', 'd2048', 'candi'];  // Elementra first since its launch (Nov 14)
const promoGames = PROMO.map(slug => MOBILE.find(g => g.slug === slug)).filter(Boolean).map(g => ({
  id: g.slug,
  name: g.shortName || g.name,
  tagline: g.promoTagline || g.tagline, // the one line in every game's More from us card
  icon: `${SITE}/assets/img/${g.slug}/icon.webp`,
  page: `${SITE}/${g.slug}/`,
  ios: g.appStore && g.appStore.live && g.appStore.id ? `https://apps.apple.com/app/id${g.appStore.id}` : null,
  android: g.play && g.play.live && g.play.id ? `https://play.google.com/store/apps/details?id=${g.play.id}` : null,
}));
fs.mkdirSync(path.join(ROOT, 'promo'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'promo/games.json'), JSON.stringify({ version: 1, updated: new Date().toISOString().slice(0, 10), games: promoGames }, null, 2) + '\n');

// /promo/ads.json: our own playable ads (house ads), read by house-ads.js in each game (Nov 5). One entry per game
// that has a playable in /playables/<game>/ (built by tools/build-playables.js); store links as above, so a game is only
// advertised in a store it's live in. The rules here tune the serving in every game without an app update.
// A game with a video ad (playables/<game>/video.html, D2048's since Nov 6, Richard's call) shows that instead.
const adPage = slug => ['video.html', 'index.html'].find(f => fs.existsSync(path.join(ROOT, 'playables', slug, f)));
const houseAds = MOBILE.filter(g => adPage(g.slug)).map(g => ({
  id: g.slug,
  name: g.shortName || g.name,
  // ?v= the file's own fingerprint, so phones and Hostinger's cache always fetch the newest version
  playable: `${SITE}/playables/${g.slug}/${adPage(g.slug)}?v=${require('crypto').createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'playables', g.slug, adPage(g.slug)))).digest('hex').slice(0, 10)}`,
  page: `${SITE}/${g.slug}/`,
  ios: g.appStore && g.appStore.live && g.appStore.id ? `https://apps.apple.com/app/id${g.appStore.id}` : null,
  android: g.play && g.play.live && g.play.id ? `https://play.google.com/store/apps/details?id=${g.play.id}` : null,
}));
fs.writeFileSync(path.join(ROOT, 'promo/ads.json'), JSON.stringify({
  version: 1, updated: new Date().toISOString().slice(0, 10),
  rules: {
    share: 0.2,          // of ad requests, how many get one of ours instead (the rest go to AdMob)
    fallback: true,      // show one of ours whenever AdMob has nothing
    perGamePerDay: 2,    // the most times one game's ad is shown to a player in a day
    afterTapDays: 14,    // after a player taps "Play free" for a game, leave that game out this long
    rewardAfterSec: 25,  // a rewarded ad pays out when the playable ends, or after this long
    closeAfterSec: 5,    // when the X appears
  },
  ads: houseAds,
}, null, 2) + '\n');

const noSitemap = [];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter(p => !noSitemap.includes(p)).map(p => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /_src/\nDisallow: /tools/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${pages.length + 1} pages.`);
