// The design preview (docs/glass-designs.md): the bar at the top of the
// marketing pages and the two glass studies behind it. What these tests
// guard is the promise that the current design is untouched: a study only
// exists under html[data-design='…'], and the bar under html[data-design-bar].
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { fillPartials } from '../scripts/lib/partials.mjs';
import { english, fileFor, PAGES } from './pages.mjs';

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

test('every marketing page carries the bar and the light layer once', () => {
  for (const path of PAGES) {
    const $ = english(path);
    assert.equal($('#dz-bar').length, 1, `${path} has the bar`);
    assert.notEqual($('#dz-bar').attr('hidden'), undefined, `${path}: the bar stays hidden until the head script allows it`);
    assert.deepEqual(
      $('#dz-bar [data-design-pick]')
        .toArray()
        .map((button) => $(button).attr('data-design-pick')),
      ['current', 'aurora', 'obsidian'],
    );
    assert.ok($('#dz-bar .dz-bar-close').attr('aria-label'), 'the close button has a name');
    assert.equal($('.dz-ambient').length, 1);
    assert.equal($('.dz-ambient').attr('aria-hidden'), 'true');
    assert.ok($('body').children('.dz-bar').length, 'the bar is a direct child of the body, above the nav');
  }
});

test('the design is resolved before first paint, and ocur.ai shows no bar unasked', () => {
  const $ = load(fillPartials(read(fileFor('/'))));
  const script = $('head script')
    .toArray()
    .map((element) => $(element).html())
    .find((text) => text.includes('ocur-design'));
  assert.ok(script, 'the head script resolves the design');

  // run it against a small stand-in for the browser
  const run = ({ hostname, search = '', stored = {}, session = {} }) => {
    const store = { ...stored };
    const root = { classList: { add() {} }, dataset: {} };
    const links = [];
    const document = {
      documentElement: root,
      head: { appendChild: (link) => links.push(link) },
      createElement: () => ({}),
    };
    const window = { matchMedia: () => ({ matches: false }) };
    const storage = (bag) => ({ getItem: (key) => (key in bag ? bag[key] : null), setItem: (key, value) => (bag[key] = value) });
    new Function('document', 'window', 'location', 'localStorage', 'sessionStorage', 'URLSearchParams', script)(
      document,
      window,
      { hostname, search },
      storage(store),
      storage({ ...session }),
      URLSearchParams,
    );
    return { root: root.dataset, store, links };
  };

  const visitor = run({ hostname: 'ocur.ai' });
  assert.equal('design' in visitor.root, false, 'a visitor gets the current design');
  assert.equal('designBar' in visitor.root, false, 'and no bar');
  assert.equal(visitor.links.length, 0, 'and downloads no study font');

  const www = run({ hostname: 'www.ocur.ai' });
  assert.equal('designBar' in www.root, false);

  const asked = run({ hostname: 'ocur.ai', search: '?design=obsidian' });
  assert.equal(asked.root.design, 'obsidian');
  assert.equal(asked.root.theme, 'dark', 'Obsidian opens dark');
  assert.equal('designBar' in asked.root, true, 'asking for a study brings the bar');
  assert.equal(asked.store['ocur-design'], 'obsidian', 'and the choice follows to the next page');
  assert.match(asked.links[0].href, /fonts\.googleapis\.com\/css2\?family=Geist/);

  const aurora = run({ hostname: 'ocur.ai', stored: { 'ocur-design': 'aurora', 'ocur-theme': 'dark' } });
  assert.equal(aurora.root.design, 'aurora');
  assert.equal(aurora.root.theme, 'light', 'Aurora opens light, whatever the current design is set to');
  assert.equal(aurora.store['ocur-theme'], 'dark', 'the current design keeps its own theme');

  const preview = run({ hostname: 'ocur-git-some-branch.vercel.app' });
  assert.equal('design' in preview.root, false);
  assert.equal('designBar' in preview.root, true, 'a preview shows the bar straight away');

  const closed = run({ hostname: 'localhost', session: { 'ocur-design-closed': '1' } });
  assert.equal('designBar' in closed.root, false, 'closed a moment ago: no bar on this page');

  const junk = run({ hostname: 'ocur.ai', search: '?design=<script>' });
  assert.equal('design' in junk.root, false);
  assert.equal('ocur-design' in junk.store, false, 'an unknown name is never stored');
});

test('a study never styles the current design', () => {
  for (const study of ['aurora', 'obsidian']) {
    const scope = `html[data-design='${study}']`;
    const list = selectors(read(`src/designs/${study}.css`));
    assert.ok(list.length > 40, `${study}.css has rules`);
    for (const selector of list) {
      for (const part of parts(selector)) {
        assert.ok(part.startsWith(scope), `${study}.css: “${part}” is not scoped to ${scope}`);
      }
    }
  }
});

test('the shared rules exist only for a study or for the bar', () => {
  for (const selector of selectors(read('src/designs/designs.css'))) {
    for (const part of parts(selector)) {
      // .dz-* elements are the preview's own; everything else needs a flag on <html>
      const own = /^\.dz-[a-z-]+/.test(part) && !/[\s>+~]\.(?!dz-)/.test(part);
      const flagged = /^html(\[data-design(-bar|='(aurora|obsidian)')?\]|:not\(\[data-design\]\))/.test(part);
      assert.ok(own || flagged, `designs.css: “${part}” would reach the current design`);
    }
  }
});

test('the three stylesheets are loaded in order, after the site’s own', () => {
  const main = read('src/main.js');
  const order = ['./style.css', './designs/designs.css', './designs/aurora.css', './designs/obsidian.css'].map((file) =>
    main.indexOf(`import '${file}';`),
  );
  assert.ok(order.every((index) => index >= 0), 'all four are imported');
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});
