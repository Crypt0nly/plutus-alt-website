// The design preview (docs/glass-designs.md): the bar at the top of the
// marketing pages, and Flute, the other glass design it switches to, on
// pages of its own. What these tests guard is the promise that the site is
// untouched by it: the bar only exists under html[data-design-bar], and the
// preview only under its own path (/flute), where no search engine is asked
// to look. Prism, once a preview here too, is the site's design now
// (tests/site.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { fillPartials } from '../scripts/lib/partials.mjs';
import { english, fileFor, PAGES } from './pages.mjs';
import { sitePath, DESIGNS, STUDIES, studyPath } from '../src/designs/switch.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// Every style rule's selector list in a stylesheet, whatever at-rule it sits
// in. Keyframes are skipped: their "selectors" are percentages.
function selectors(css) {
  const found = [];
  const walk = (block) => {
    let depth = 0;
    let start = 0;
    let prelude = '';
    for (let i = 0; i < block.length; i += 1) {
      const char = block[i];
      if (char === '{') {
        if (depth === 0) {
          prelude = block.slice(start, i).trim();
          start = i + 1;
        }
        depth += 1;
      } else if (char === '}') {
        depth -= 1;
        if (depth === 0) {
          const body = block.slice(start, i);
          if (/^@(media|supports|container|layer)\b/.test(prelude)) walk(body);
          else if (!prelude.startsWith('@')) found.push(prelude.replace(/\s+/g, ' '));
          start = i + 1;
        }
      } else if (char === ';' && depth === 0) {
        start = i + 1; // an at-rule without a block
      }
    }
  };
  walk(css.replace(/\/\*[\s\S]*?\*\//g, ''));
  return found;
}

// a selector list, split at the commas that are not inside :is(…)
function parts(list) {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < list.length; i += 1) {
    if (list[i] === '(') depth += 1;
    else if (list[i] === ')') depth -= 1;
    else if (list[i] === ',' && depth === 0) {
      out.push(list.slice(from, i).trim());
      from = i + 1;
    }
  }
  out.push(list.slice(from).trim());
  return out;
}

test('every marketing page carries the bar once', () => {
  for (const path of PAGES) {
    const $ = english(path);
    assert.equal($('#dz-bar').length, 1, `${path} has the bar`);
    assert.notEqual($('#dz-bar').attr('hidden'), undefined, `${path}: the bar stays hidden until the head script allows it`);
    assert.deepEqual(
      $('#dz-bar [data-design-pick]')
        .toArray()
        .map((button) => $(button).attr('data-design-pick')),
      DESIGNS,
    );
    assert.ok($('#dz-bar .dz-bar-close').attr('aria-label'), 'the close button has a name');
    assert.ok($('body').children('.dz-bar').length, 'the bar is a direct child of the body, above the nav');
  }
});

// The inline scripts of a page's <head>, run against a small stand-in for
// the browser.
function headScript(path, marker) {
  const $ = load(fillPartials(read(fileFor(path))));
  const script = $('head script')
    .toArray()
    .map((element) => $(element).html())
    .find((text) => text.includes(marker));
  assert.ok(script, `${path}: a head script mentions ${marker}`);
  return ({ hostname = 'ocur.ai', search = '', pathname = path, stored = {}, session = {}, dark = false } = {}) => {
    const store = { ...stored };
    const went = [];
    const classes = [];
    const root = { classList: { add: (name) => classes.push(name) }, dataset: {} };
    const document = { documentElement: root };
    const window = { matchMedia: (query) => ({ matches: dark && /dark/.test(query) }), addEventListener() {} };
    const storage = (bag) => ({ getItem: (key) => (key in bag ? bag[key] : null), setItem: (key, value) => (bag[key] = value) });
    new Function('document', 'window', 'location', 'localStorage', 'sessionStorage', 'URLSearchParams', script)(
      document,
      window,
      { hostname, search, pathname, href: `https://${hostname}${pathname}${search}`, replace: (to) => went.push(to) },
      storage(store),
      storage({ ...session }),
      URLSearchParams,
    );
    return { root: root.dataset, classes, store, went };
  };
}

test('the bar is resolved before first paint, and ocur.ai shows none unasked', () => {
  for (const path of PAGES) {
    const run = headScript(path, 'ocur-design');

    const visitor = run();
    assert.equal('designBar' in visitor.root, false, `${path}: a visitor gets no bar`);
    assert.equal('design' in visitor.root, false, 'the site’s own pages are never marked as a preview');
    assert.deepEqual(visitor.went, [], 'and stays where they are');
    assert.equal('designBar' in run({ hostname: 'www.ocur.ai' }).root, false);

    // the preview has pages of its own: asking for it is a move to the same
    // page there
    for (const study of STUDIES) {
      const asked = run({ search: `?design=${study}`, pathname: '/de/pricing/' });
      assert.deepEqual(asked.went, [`/${study}/pricing`]);
      assert.equal('ocur-design' in asked.store, false, 'nothing is stored for a move');
      assert.deepEqual(run({ search: `?design=${study}`, pathname: '/' }).went, [`/${study}`]);
      assert.deepEqual(run({ search: `?design=${study}`, pathname: '/de' }).went, [`/${study}`]);
      assert.deepEqual(run({ search: `?design=${study}`, pathname: '/privacy' }).went, [`/${study}`]);
    }

    const current = run({ search: '?design=current' });
    assert.equal('designBar' in current.root, true, 'asking for the bar brings it');
    assert.equal(current.store['ocur-design'], 'current', 'and it follows to the next page');
    assert.deepEqual(current.went, []);
    assert.equal('designBar' in run({ stored: { 'ocur-design': 'current' } }).root, true);

    const preview = run({ hostname: 'ocur-git-some-branch.vercel.app' });
    assert.equal('designBar' in preview.root, true, 'a preview deployment shows the bar straight away');
    assert.equal('design' in preview.root, false);

    const closed = run({ hostname: 'localhost', session: { 'ocur-design-closed': '1' } });
    assert.equal('designBar' in closed.root, false, 'closed a moment ago: no bar on this page');

    // names that are not previews: Prism is the site itself now, and the two
    // first studies are long gone
    for (const name of ['<script>', 'prism', 'aurora', 'obsidian']) {
      const junk = run({ search: `?design=${encodeURIComponent(name)}` });
      assert.deepEqual(junk.went, [], `${name} leads nowhere`);
      assert.equal('designBar' in junk.root, false);
      assert.equal('design' in junk.root, false);
      assert.equal('ocur-design' in junk.store, false, 'an unknown name is never stored');
    }
  }
});

test('the site resolves its theme before first paint, apart from the preview’s', () => {
  for (const path of PAGES) {
    const run = headScript(path, 'ocur-theme');
    assert.equal(run().root.theme, 'light', `${path}: light unless the system or the visitor says otherwise`);
    assert.equal(run({ dark: true }).root.theme, 'dark', 'the system’s choice');
    assert.equal(run({ dark: true, stored: { 'ocur-theme': 'light' } }).root.theme, 'light', 'the visitor’s choice wins');
    assert.equal(run({ stored: { 'ocur-theme': 'dark' } }).root.theme, 'dark');
    assert.equal(run({ stored: { 'ocur-theme-flute': 'dark', 'ocur-theme-prism': 'dark' } }).root.theme, 'light', 'the preview keeps a theme of its own');
    assert.equal(run({ stored: { 'ocur-theme': 'sepia' } }).root.theme, 'light', 'anything else is not a theme');
    assert.ok(run().classes.includes('js'));
  }
});

test('the bar’s rules reach nothing but the bar', () => {
  const list = selectors(read('src/designs/bar.css'));
  assert.ok(list.length >= 6, 'bar.css has rules');
  for (const selector of list) {
    for (const part of parts(selector)) {
      // .dz-* elements are the bar's own; everything else needs a flag on <html>
      const own = /^\.dz-[a-z-]+/.test(part) && !/[\s>+~]\.(?!dz-)/.test(part);
      const flagged = /^html(\[data-design(-bar|='flute')?\]|:not\(\[data-design\]\))/.test(part);
      assert.ok(own || flagged, `bar.css: “${part}” would reach the page`);
    }
  }
});

test('the site loads the bar beside its own design, and nothing of the preview', () => {
  const main = read('src/prism/main.js');
  const order = ['./prism.css', '../designs/bar.css'].map((file) => main.indexOf(`import '${file}';`));
  assert.ok(order.every((index) => index >= 0), 'both are imported');
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  for (const study of STUDIES) assert.doesNotMatch(main, new RegExp(`['"]\\.\\./${study}/`), `the site’s script loads nothing of ${study}`);
});

test('the design before Prism is retired, and Prism’s preview addresses lead to the site', () => {
  for (const gone of [
    'src/main.js',
    'src/hero.js',
    'src/product-showcase.js',
    'src/product-showcase.css',
    'src/legal.js',
    'src/legal.css',
    'src/designs/designs.css',
    'src/designs/aurora.css',
    'src/designs/obsidian.css',
    'partials/head.html',
    'partials/final.html',
    'partials/designs.html',
    'prism/index.html',
  ]) {
    assert.equal(existsSync(new URL(`../${gone}`, import.meta.url)), false, `${gone} is gone`);
  }
  const { redirects } = JSON.parse(read('vercel.json'));
  const to = (source) => redirects.find((rule) => rule.source === source);
  assert.equal(to('/prism').destination, '/');
  for (const path of ['/product', '/pricing', '/faq', '/contact']) {
    const rule = to(`/prism${path}`);
    assert.equal(rule.destination, path);
    assert.notEqual(rule.permanent, true, 'not permanent: the address may be wanted again');
  }
});

// ------------------------------------------------- the preview: Flute

// what the preview calls its own parts
const STUDY = {
  flute: { prefix: 'fl', glass: 'the sheet of glass' },
};
const STUDY_PAGES = ['/', '/product', '/pricing', '/faq', '/contact'];
const studyFile = (study, path) => `${study}${path === '/' ? '' : path}/index.html`;
const page = (study, path) => load(fillPartials(read(studyFile(study, path))));

test('the bar knows the site and its one preview', () => {
  assert.deepEqual(STUDIES, Object.keys(STUDY));
  assert.deepEqual(DESIGNS, ['current', ...STUDIES]);
});

test('the bar finds the same page in the preview, and the way back', () => {
  for (const study of STUDIES) {
    assert.equal(studyPath(study, '/'), `/${study}`);
    assert.equal(studyPath(study, '/pricing'), `/${study}/pricing`);
    assert.equal(studyPath(study, '/pricing/'), `/${study}/pricing`);
    assert.equal(studyPath(study, '/de'), `/${study}`, 'a preview is English only');
    assert.equal(studyPath(study, '/de/faq'), `/${study}/faq`);
    assert.equal(studyPath(study, '/privacy'), `/${study}`, 'a page the design does not draw goes to its home page');
    assert.equal(sitePath(`/${study}`), '/');
    assert.equal(sitePath(`/${study}/`), '/');
    assert.equal(sitePath(`/${study}/contact`), '/contact');
    for (const path of STUDY_PAGES) {
      assert.equal(sitePath(studyPath(study, path)), path);
      for (const other of STUDIES) assert.equal(studyPath(other, studyPath(study, path)), studyPath(other, path));
    }
  }
  assert.equal(sitePath('/pricing'), '/pricing', 'a page of the site is where it already is');
  assert.equal(sitePath('/de/pricing'), '/de/pricing');
  assert.equal(sitePath('/flutes'), '/flutes', 'only the preview’s own path is taken for it');
  assert.equal(sitePath('/prism/pricing'), '/prism/pricing', 'Prism is no preview any more');
});

test('every page of the preview is a preview: not indexed, canonical to the public page', () => {
  for (const study of STUDIES) {
    for (const path of STUDY_PAGES) {
      const $ = page(study, path);
      const name = studyFile(study, path);
      assert.equal($('html').attr('data-study'), study, `${name} is marked as a study`);
      assert.equal($('html').attr('lang'), 'en');
      assert.match($('meta[name="robots"]').attr('content') || '', /noindex.*nofollow/, `${name} asks not to be indexed`);
      assert.equal($('link[rel="canonical"]').length, 1);
      assert.equal($('link[rel="canonical"]').attr('href'), `https://ocur.ai${path === '/' ? '/' : path}`, `${name} points at the public page`);
      assert.equal($('link[rel="alternate"][hreflang]').length, 0);
      assert.equal($('script[type="application/ld+json"]').length, 0);
      assert.equal($('main h1').length, 1, `${name} has one headline`);
      assert.ok($('title').text().trim().length > 10);
      assert.equal($('title').text(), english(path)('title').text(), `${name} keeps the public page’s title`);
      assert.equal($(`script[src="/src/${study}/main.js"]`).length, 1, `${name} loads the design’s own script`);
      assert.equal($('script[src]').length, 1, 'and no other: not the site’s');
      assert.equal($('link[href*="style.css"]').length, 0);
      // the head marks the design for the bar before first paint
      const head = $('head script')
        .toArray()
        .map((element) => $(element).html())
        .join('\n');
      assert.match(head, new RegExp(`dataset\\.design = '${study}'`), `${name} marks itself for the bar`);
      assert.match(head, new RegExp(`ocur-theme-${study}`), `${name} keeps a theme of its own`);
    }
  }
});

test('a page of the preview carries the bar and keeps its visitor inside it', () => {
  for (const study of STUDIES) {
    const { prefix, glass } = STUDY[study];
    const inside = new RegExp(`^/${study}(/|$)`);
    for (const path of STUDY_PAGES) {
      const $ = page(study, path);
      const name = studyFile(study, path);
      assert.deepEqual(
        $('#dz-bar [data-design-pick]')
          .toArray()
          .map((button) => $(button).attr('data-design-pick')),
        DESIGNS,
      );
      const nav = $(`#${prefix}-nav a[href^="/"]`)
        .toArray()
        .map((link) => $(link).attr('href'));
      assert.ok(nav.length >= 5, 'the nav links to the other pages');
      for (const href of nav) assert.match(href, inside, `${name}: the nav leaves ${study} at ${href}`);
      // links inside the page: a marketing page has a twin here, so use it
      $(`main a[href^="/"], .${prefix}-menu a[href^="/"], .${prefix}-foot a[href^="/"]`).each((_, link) => {
        const href = $(link).attr('href');
        const to = href.split(/[?#]/)[0];
        assert.ok(!['/product', '/pricing', '/faq', '/contact'].includes(to), `${name}: ${href} leaves ${study} for a page it draws itself`);
        for (const other of STUDIES) {
          if (other !== study) assert.doesNotMatch(to, new RegExp(`^/${other}(/|$)`), `${name}: ${href} leads into ${other}`);
        }
      });
      assert.equal($(`canvas.${prefix}-gl`).length, 1, `one canvas for ${glass}`);
      assert.equal($(`.${prefix}-still`).length, 1, 'and a still picture for where WebGL is not available');
      assert.equal($(`.${prefix}-glass .${prefix}-glass`).length, 0, 'no pane inside a pane: the inner one would have nothing to frost');
      assert.equal($(`.${prefix}-theme`).length >= 1, true, `${name} has a theme switch`);
      // one design's classes never turn up in the other's markup
      for (const other of STUDIES) {
        if (other === study) continue;
        const foreign = $(`[class*="${STUDY[other].prefix}-"]`)
          .toArray()
          .filter((element) => $(element).attr('class').split(/\s+/).some((token) => token.startsWith(`${STUDY[other].prefix}-`)));
        assert.equal(foreign.length, 0, `${name} uses classes of ${other}`);
      }
    }
  }
});

test('the preview styles only its own pages', () => {
  for (const study of STUDIES) {
    const { prefix } = STUDY[study];
    const css = read(`src/${study}/${study}.css`);
    const list = selectors(css);
    assert.ok(list.length > 200, `${study}.css has rules`);
    // the hooks the shared scripts write prices and the form's state into
    // (.g-…) are only ever styled inside one of the preview's own elements
    for (const selector of list) {
      for (const part of parts(selector)) {
        if (/\.g-/.test(part)) assert.match(part, new RegExp(`^\\.${prefix}(-[a-z]+)*[.\\s]`), `${study}.css: “${part}” is not scoped to the preview`);
      }
    }
    const script = read(`src/${study}/main.js`);
    assert.match(script, new RegExp(`import '\\./${study}\\.css';`));
    assert.match(script, /import '\.\.\/designs\/bar\.css';/, 'the bar’s own rules');
    assert.doesNotMatch(script, /style\.css|\.\.\/prism\//, 'nothing of the game’s stylesheet or of the site’s design');
    for (const other of STUDIES) {
      if (other !== study) assert.doesNotMatch(script, new RegExp(`\\.\\./${other}/`), `${study} loads nothing of ${other}`);
    }
  }
});

test('the preview’s pricing and contact pages keep the hooks the shared scripts drive', () => {
  for (const study of STUDIES) {
    const pricing = page(study, '/pricing');
    for (const [interval, plan, count] of [
      ['data-solo-interval', 'data-solo-plan', 3],
      ['data-billing-interval', 'data-company-plan', 3],
    ]) {
      assert.ok(pricing(`[${interval}]`).length >= 2);
      const cards = pricing(`[${plan}]`);
      assert.equal(cards.length, count);
      cards.each((_, card) => {
        for (const part of ['.g-price', '.g-price-alt', '.g-price-saving']) assert.equal(pricing(card).find(part).length, 1);
        const buy = pricing(card).find('a[href^="https://app.ocur.ai"]');
        assert.equal(buy.length, 1);
        assert.match(buy.attr('href'), new RegExp(`plan=${pricing(card).attr(plan)}&checkout=1`));
      });
    }
    assert.equal(pricing('[data-ladder-pick]').length, 2, 'the two ladders can be told apart');
    assert.deepEqual(
      pricing('[data-ladder]')
        .toArray()
        .map((ladder) => [ladder.attribs['data-ladder'], 'hidden' in ladder.attribs]),
      [
        ['solo', false],
        ['company', true],
      ],
    );
    // the same prices as the site's page, card by card
    const site = english('/pricing');
    for (const plan of ['starter', 'pro', 'pro-plus']) {
      assert.equal(pricing(`[data-solo-plan="${plan}"] .g-price`).text(), site(`[data-solo-plan="${plan}"] .g-price`).text());
    }
    for (const plan of ['team', 'growth', 'scale']) {
      assert.equal(pricing(`[data-company-plan="${plan}"] .g-price`).text(), site(`[data-company-plan="${plan}"] .g-price`).text());
    }

    const contact = page(study, '/contact');
    const form = contact('#g-talk');
    const original = english('/contact')('#g-talk');
    assert.equal(form.attr('action'), original.attr('action'));
    assert.equal(form.attr('data-endpoint'), original.attr('data-endpoint'));
    const names = (root) =>
      root
        .find('[name]')
        .toArray()
        .map((field) => field.attribs.name)
        .sort();
    assert.deepEqual(names(form), names(original), 'the same fields reach the founder');
    assert.equal(form.find('.g-talk-status[role="status"]').length, 1);
    assert.equal(form.find('.g-talk-plan').length, 1);
    assert.equal(contact('#talk').length, 1, 'the pricing cards link to #talk');
  }
});

test('the preview tells the same story as the home page', () => {
  // the four jobs, the four promises about control and the three products
  const site = english('/');
  for (const study of STUDIES) {
    const $ = page(study, '/');
    const text = $('main').text().replace(/\s+/g, ' ');
    for (const phrase of ['Asks before anything important', 'Every action on the record', 'Only what you connect', 'Your data stays yours', 'oDrops', 'oWorlds']) {
      assert.ok(text.includes(phrase), `${study} home page says “${phrase}”`);
      assert.ok(site('main').text().includes(phrase), `…as the site’s does`);
    }
    assert.ok($('main a[href="https://app.ocur.ai/?auth=sign-up"]').length >= 2, `${study} home page asks to start free`);
  }
});
