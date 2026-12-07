// The site in its design, Prism (docs/site-design.md): the five marketing
// pages, their German twins, and the reading pages that share their chrome.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { fillPartials } from '../scripts/lib/partials.mjs';
import { contentRoutes, enrichPage, renderContentPage } from '../scripts/lib/discovery.mjs';
import { CONTACT, NAV, SIGN_UP } from '../src/site.js';
import { DE, DE_ATTRS } from '../src/strings.de.js';
import { english, fileFor, german, PAGES } from './pages.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const LINKS = [...NAV, CONTACT].map((item) => item.path);
const hrefs = ($, selector) => $(selector).toArray().map((a) => $(a).attr('href'));

// The hand-written reading pages, as the build draws them.
const READING = ['privacy', 'terms', 'data', 'de/privacy', 'de/terms', 'de/data', 'de/impressum'];
const reading = (path) => load(enrichPage(fillPartials(read(`${path}/index.html`))));

test('the opening says what Ocur is and opens both doors', () => {
  const $ = english();
  assert.equal($('main h1').length, 1);
  assert.equal($('main h1').attr('id'), 'pz-hero-title');
  assert.ok($('main > section').first().hasClass('pz-hero'), 'the opening is the first thing on the page');
  assert.match($('#pz-hero-title').text().replace(/\s+/g, ' ').trim(), /^Less busywork\. More business\.$/);
  const [start, book] = $('.pz-hero a').toArray();
  assert.equal($(start).attr('href'), SIGN_UP);
  assert.equal($(book).attr('data-book'), 'hero');
  assert.equal($(book).attr('href'), 'https://api.ocur.ai/api/book/gJM0Hx8-5SY');
  assert.equal($('.pz-hero a').length, 2, 'two doors, nothing else to click');
});

test('every job in the work window has its tab, an ask, three steps and a result', () => {
  const $ = english();
  const tabs = $('.pz-tabs [role="tab"]').toArray();
  const jobs = $('.pz-job').toArray();
  assert.equal(tabs.length, 4);
  assert.deepEqual(
    tabs.map((tab) => $(tab).attr('aria-controls')),
    jobs.map((job) => $(job).attr('id')),
  );
  jobs.forEach((job, index) => {
    const $job = $(job);
    const tab = $(tabs[index]);
    assert.equal($job.attr('role'), 'tabpanel');
    assert.equal($job.attr('aria-labelledby'), tab.attr('id'), 'the tab names its job');
    assert.equal(tab.attr('aria-selected'), String(index === 0), 'the first job is the one shown');
    assert.equal(tab.attr('tabindex'), index === 0 ? undefined : '-1', 'one stop in the tab order');
    assert.equal($job.attr('data-active') !== undefined, index === 0);
    assert.ok($job.find('.pz-ask').text().trim());
    assert.ok($job.find('.pz-reply').text().trim());
    assert.equal($job.find('.pz-steps > li').length, 3);
    assert.equal($job.find('.pz-result-k, .pz-result-v, .pz-result-l').length, 3);
  });
});

test('the German dictionary lines up with the pages, entry by entry', () => {
  const pages = PAGES.map((path) => [path, english(path)]);
  for (const [selector, value] of DE) {
    const hits = pages.map(([path, $]) => [path, $(selector).length]).filter(([, found]) => found > 0);
    assert.ok(hits.length > 0, `${selector}: matches nothing on any page`);
    if (!Array.isArray(value)) continue;
    for (const [path, found] of hits) assert.equal(found, value.length, `${path} ${selector}: ${found} elements for ${value.length} strings`);
  }
  for (const [selector] of DE_ATTRS) assert.ok(pages.some(([, $]) => $(selector).length > 0), `${selector}: matches nothing`);
});

test('the pages share one nav, one menu and one footer, and the current page is marked', () => {
  for (const path of PAGES) {
    const $ = english(path);
    assert.deepEqual(hrefs($, 'header.pz-nav .pz-links a'), LINKS, path);
    assert.equal($('header.pz-nav .pz-links a[aria-current="page"]').attr('href'), path === '/' ? undefined : path, `${path}: current page`);
    assert.deepEqual(hrefs($, '#pz-menu nav a'), ['/', ...LINKS], `${path}: the menu starts at home`);
    assert.equal($('#pz-menu nav a[aria-current="page"]').attr('href'), path, `${path}: current page in the menu`);
    assert.notEqual($('#pz-menu').attr('hidden'), undefined, `${path}: the menu is closed until asked for`);
    assert.equal($('.pz-burger').attr('aria-controls'), 'pz-menu');
    assert.equal($('footer.pz-foot .pz-foot-col').length, 3, `${path}: three columns of links`);
    for (const place of ['#pz-menu', 'footer.pz-foot']) {
      assert.deepEqual(
        $(`${place} .pz-lang a`)
          .toArray()
          .map((a) => [$(a).attr('lang'), $(a).attr('href'), $(a).attr('aria-current')]),
        [
          ['en', path, 'true'],
          ['de', path === '/' ? '/de' : `/de${path}`, undefined],
        ],
        `${path}: language switch in ${place}`,
      );
    }
    assert.ok($('.pz-theme').length >= 2, `${path}: the theme switch, in the nav and the footer`);
    assert.equal($('main h1').length, 1, `${path}: one page title`);
    for (const legal of ['/privacy', '/terms', '/data']) assert.equal($(`footer.pz-foot a[href="${legal}"]`).length, 1, `${path}: the footer links to ${legal}`);
  }
});

test('every page keeps both doors open, and the founding cohort stays gone', () => {
  for (const path of PAGES) {
    const $ = english(path);
    assert.doesNotMatch($.html(), /founding|cohort|data-apply|COHORT_/i, `${path}: no founding cohort left`);
    assert.equal($('header.pz-nav .pz-nav-free').attr('href'), SIGN_UP, `${path}: Start free in the nav`);
    assert.equal($('#pz-menu .pz-menu-cta a[href^="https://app.ocur.ai/?auth=sign-up"]').length, 1, `${path}: Start free in the menu`);
    for (const place of ['menu', 'footer']) assert.equal($(`a[data-book="${place}"]`).length, 1, `${path}: Book a demo in the ${place}`);
    $('a[data-book]').each((_, a) => assert.equal($(a).attr('href'), 'https://api.ocur.ai/api/book/gJM0Hx8-5SY', `${path}: ${$(a).attr('data-book')}`));
  }
  for (const path of PAGES) {
    assert.doesNotMatch(german(path).html(), /Pilotprogramm|Pilotpreis|Pilotkunden|bewirb|Bewerbung/i, `${path}: no Pilotprogramm left in German`);
  }
});

test('pricing opens the contact form with its plan; the form is a plain message', () => {
  const $ = english('/pricing');
  for (const plan of ['team', 'growth', 'scale', 'enterprise']) {
    assert.equal($(`a[data-talk="${plan}"]`).attr('href'), `/contact?plan=${plan}#talk`);
  }
  const contact = english('/contact');
  assert.equal(contact('#talk form#g-talk').length, 1);
  assert.equal(contact('#g-talk input[name="kind"]').length, 0, 'not an application any more');
  assert.deepEqual(
    contact('#g-talk [required]')
      .toArray()
      .map((el) => contact(el).attr('name')),
    ['email', 'name', 'message'],
  );
  assert.equal(contact('#g-talk .g-talk-status[role="status"]').length, 1, 'where the form says what happened');
  assert.equal(contact('#g-talk .g-talk-plan').length, 1, 'where the form names the plan it was opened for');
  assert.equal(contact('#g-talk input[name="locale"]').attr('value'), 'en');
  assert.equal(german('/contact')('#g-talk input[name="locale"]').attr('value'), 'de', 'a German message says so');
});

test('the German pages read German, and each count-up ends on what the page says', () => {
  const en = english();
  const de = german();
  assert.match(de('#pz-hero-title').text().replace(/\s+/g, ' ').trim(), /^Weniger Routine\. Mehr Unternehmen\.$/);
  const translated = ['.pz-hero-sub', '.pz-hero a', '.pz-ask', '.pz-reply', '.pz-result-k', '.pz-result-l'];
  for (const selector of translated) {
    assert.ok(en(selector).length > 0, `${selector} is on the page`);
    de(selector).each((index, element) => {
      assert.notEqual(de(element).text(), en(selector).eq(index).text(), `${selector} #${index + 1} is still English`);
    });
  }
  // every page: the headline is translated, and a German page says German
  for (const path of PAGES) {
    assert.notEqual(german(path)('main h1').text(), english(path)('main h1').text(), `${path}: the headline is still English`);
  }
  for (const [$, locale] of [
    [en, 'en-US'],
    [de, 'de-DE'],
  ]) {
    assert.ok($('[data-count]').length > 0);
    $('[data-count]').each((_, element) => {
      const $el = $(element);
      const value = Number($el.attr('data-count')).toLocaleString(locale);
      assert.equal($el.text(), ($el.attr('data-prefix') || '') + value + ($el.attr('data-suffix') || ''), `${locale}: ${$el.text()}`);
    });
  }
});

test('a marketing page is a public page drawn in Prism, with its light behind it', () => {
  const titles = new Set();
  for (const path of PAGES) {
    const $ = english(path);
    assert.deepEqual(Object.keys($('html').attr()), ['lang'], `${path}: a public page, not a preview`);
    assert.ok($('body').hasClass('pz'), path);
    assert.ok($('body').attr('data-page'), `${path}: the dictionary can tell the pages apart`);
    assert.match($('meta[name="robots"]').attr('content'), /^index, follow/, `${path} is indexed`);
    assert.equal($('link[rel="canonical"]').attr('href'), `https://ocur.ai${path}`);
    assert.deepEqual(
      $('link[rel="alternate"][hreflang]')
        .toArray()
        .map((link) => $(link).attr('hreflang')),
      ['en', 'de', 'x-default'],
      `${path}: both languages are announced`,
    );
    assert.ok($('meta[property="og:image"]').attr('content'), `${path}: a link preview`);
    assert.equal($('script[type="application/ld+json"]').length, 1, `${path}: structured data`);
    titles.add($('title').text());
    assert.deepEqual(
      $('script[src]')
        .toArray()
        .map((script) => $(script).attr('src')),
      ['/src/prism/main.js'],
      `${path}: one script, the design’s own`,
    );
    assert.equal($('canvas.pz-gl').length, 1, `${path}: one canvas for the lens`);
    assert.equal($('.pz-still').length, 1, 'and a still picture for where WebGL is not available');
    assert.equal($('.pz-glass .pz-glass').length, 0, `${path}: no pane inside a pane — the inner one would have nothing to frost`);
    assert.equal($('[class*="g-nav"], [class*="g-foot"], .g-wrap, .hx, .ps-section').length, 0, `${path}: nothing of the retired design is left`);
  }
  assert.equal(titles.size, PAGES.length, 'every page has a title of its own');
});

test('the home link preview has one address everywhere, so a redrawn card reaches every page', () => {
  // a crawler keeps a card by its URL: a page left on an old ?v= goes on showing the old card
  const files = [...PAGES.map(fileFor), ...READING.map((path) => `${path}/index.html`), 'scripts/lib/discovery.mjs', 'scripts/prerender-de.mjs'];
  const versions = new Set();
  for (const file of files) {
    const found = [...read(file).matchAll(/\.jpg\?v=(\d+)/g)].map((match) => match[1]);
    assert.ok(found.length, `${file} names the card`);
    found.forEach((version) => versions.add(version));
  }
  assert.equal(versions.size, 1, `one ?v=, not ${[...versions].join(' and ')}`);
});

test('the X pixel rides on the marketing pages and the pages a campaign can land on', () => {
  const pixel = (html) => /twq\('config','reji3'\)/.test(html);
  for (const path of PAGES) assert.ok(pixel(english(path).html()), `${path} carries the pixel`);
  for (const path of ['privacy', 'terms', 'de/privacy', 'de/terms', 'de/impressum']) assert.ok(pixel(reading(path).html()), `${path} carries the pixel`);
  for (const path of ['data', 'de/data']) assert.ok(!pixel(reading(path).html()), `${path} never had it`);
});

test('the legal and data pages wear the same chrome, without the lens', () => {
  for (const path of READING) {
    const $ = reading(path);
    const lang = path.startsWith('de/') ? 'de' : 'en';
    assert.equal($('html').attr('lang'), lang, path);
    assert.ok($('body').hasClass('pz') && $('body').hasClass('pz-read'), `${path} is a reading page`);
    assert.deepEqual(
      $('script[src]')
        .toArray()
        .map((script) => $(script).attr('src')),
      ['/src/prism/reading.js'],
      `${path}: the light script, no animation library`,
    );
    assert.equal($('canvas').length, 0, `${path}: no lens on a page for reading`);
    assert.equal($('.pz-read-light').length, 1);
    assert.equal(hrefs($, 'header.pz-nav .pz-links a').length, LINKS.length, `${path}: the site’s nav`);
    assert.equal($('header.pz-nav .pz-links a[aria-current="page"]').length, 0, `${path} is not in the nav`);
    assert.equal($('#pz-menu').length, 1);
    assert.equal($('footer.pz-foot .pz-foot-col').length, 3, `${path}: the site’s footer`);
    assert.equal($('main h1').length, 1);
    assert.equal($('[class*="g-nav"], [class*="g-foot"], .g-wrap, .lg, .glare').length, 0, `${path}: nothing of the retired design is left`);
    // a long page has its contents beside it and, folded, above it on a phone
    if ($('.l-toc').length) {
      assert.ok($('.l-toc').hasClass('pz-glass'), `${path}: the contents sit on a pane`);
      $('.l-toc a[href^="#"]').each((_, a) => {
        assert.equal($(`[id="${decodeURIComponent($(a).attr('href').slice(1))}"]`).length, 1, `${path}: ${$(a).attr('href')} leads to a chapter`);
      });
    }
    assert.equal($('.pz-glass .pz-glass').length, 0, `${path}: no pane inside a pane`);
  }
  // German law asks for the Impressum; only the German footer carries it
  assert.equal(reading('de/privacy')('footer.pz-foot a[href="/de/impressum"]').length, 1);
  assert.equal(reading('privacy')('footer.pz-foot a[href*="impressum"]').length, 0);
  // the page Google's OAuth review reads
  assert.match(reading('privacy').html(), /developers\.google\.com\/terms\/api-services-user-data-policy/);
});

test('a product guide is a reading page with a way back and a door at its end', () => {
  assert.ok(contentRoutes.length >= 6);
  for (const route of contentRoutes) {
    const $ = load(renderContentPage(route));
    assert.equal($('html').attr('lang'), route.lang, route.path);
    assert.ok($('body').hasClass('pz-read'));
    assert.equal($('link[rel="canonical"]').attr('href'), `https://ocur.ai${route.path}`);
    assert.equal($('main h1').length, 1);
    assert.ok($('.l-crumbs a').length >= 2, `${route.path}: the way back to the product page`);
    assert.equal($('.l-cta a.pz-btn').attr('href'), SIGN_UP, `${route.path}: Start free at the end`);
    assert.equal(hrefs($, 'header.pz-nav .pz-links a').length, LINKS.length);
    assert.equal($('footer.pz-foot .pz-foot-col').length, 3);
    assert.equal($('.l-toc a').length, $('.l-prose section[id]').length, `${route.path}: every chapter is in the contents`);
  }
  // …and the product page lists them
  for (const [$, lang] of [
    [english('/product'), 'en'],
    [german('/product'), 'de'],
  ]) {
    const listed = hrefs($, '#guides a.pz-row');
    assert.deepEqual(listed, contentRoutes.filter((route) => route.lang === 'en').map((route) => route.path), `${lang}: the guides, in order`);
  }
});

test('the site’s stylesheet styles only its own classes, and the game keeps its own', () => {
  const css = read('src/prism/prism.css').replace(/\/\*[\s\S]*?\*\//g, '');
  // the shared scripts write prices and the form's state into .g-… hooks;
  // those are only ever styled inside one of the design's own elements
  for (const [selector] of css.matchAll(/[^{}]*\.g-[a-z-]+[^{}]*(?=\{)/g)) {
    for (const part of selector.split(',')) {
      if (/\.g-/.test(part)) assert.match(part.trim(), /^\.pz(-[a-z]+)*[.\s:[]/, `prism.css: “${part.trim()}” is not scoped to the design`);
    }
  }
  const main = read('src/prism/main.js');
  assert.match(main, /import '\.\/prism\.css';/);
  assert.doesNotMatch(main, /['"]\.\.\/style\.css|\.\.\/flute\//, 'nothing of the game’s stylesheet or of the preview');
  const game = read('src/be-ai.js');
  assert.match(game, /import '\.\/style\.css';/, 'the game wears its own design');
  assert.doesNotMatch(game, /prism/);
  const page = load(read('be-ai/index.html'));
  assert.equal(page('header.g-nav[data-nav="own"]').length, 1, 'and its own nav');
  assert.equal(page('[class^="pz-"], .pz').length, 0);
});

test('the focus ring follows a control’s own shape, and no stylesheet takes it away', () => {
  // A rule for "whatever has focus" must not outweigh a component. Written
  // as `.pz :focus-visible` it weighed two classes: every focused capsule
  // and disc took its 6px radius, and a field showed a second ring round its
  // own. So its scope sits in :where(), and a radius it sets weighs nothing
  // at all. The preview's stylesheet carried the same rule.
  for (const file of ['src/prism/prism.css', 'src/prism/reading.css', 'src/flute/flute.css']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    let general = 0;
    for (const [, list, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      for (const part of list.split(/,(?![^(]*\))/).map((selector) => selector.trim())) {
        // a selector that names an element or a class is a component's own rule
        if (!/(^|[\s(])\*?:focus-visible\)?$/.test(part)) continue;
        general += 1;
        assert.match(part, /^:where\(/, `${file}: “${part}” outweighs the components it reaches`);
        if (/border-radius/.test(body)) assert.match(part, /^:where\([^()]*\)$/, `${file}: “${part}” would reshape a focused control`);
      }
    }
    if (!file.endsWith('reading.css')) assert.ok(general >= 1, `${file} draws the ring`);
    // a component may recolour the ring (a field's turns transparent beside
    // its inset one, and forced colours still paint it), never remove it
    assert.doesNotMatch(css, /outline(-style|-width)?:\s*(none|0)\b/, `${file} removes a focus ring`);
  }
});
