// The doors out of the site: sign-up, the demo world, a founder's calendar.
// What is counted, and which links carry a campaign's tags with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { english, german, PAGES } from './pages.mjs';
import { APP_LINKS, isSignupHref, SIGNUP_LINKS } from '../src/doors.js';

test('the home page opens each product: Ocur free, the Drops, the demo world', () => {
  for (const $ of [english(), german()]) {
    const doors = $('.pz-family a')
      .toArray()
      .map((a) => $(a).attr('href'));
    assert.deepEqual(doors, ['https://app.ocur.ai/?auth=sign-up', 'https://odrops.ai', 'https://oworlds.ai/?demo=1']);
    const demo = $('.pz-family a[href="https://oworlds.ai/?demo=1"]');
    assert.equal(demo.attr('data-demo'), 'oworlds', 'demo visits are counted');
    assert.equal($('a[href*="app.ocur.ai/worlds"]').length, 0, 'no oWorlds door opens on app.ocur.ai');
  }
});

test('a sign-up is told from every other link into the products', () => {
  assert.ok(isSignupHref('https://oworlds.ai/?auth=sign-up&drop=milo'));
  assert.ok(isSignupHref('https://app.ocur.ai/?auth=sign-up&plan=pro&checkout=1'));
  assert.ok(!isSignupHref('https://oworlds.ai/?demo=1'), 'the demo is not a sign-up');
  assert.ok(!isSignupHref('https://app.ocur.ai/?auth=sign-in'));
  assert.ok(!isSignupHref(undefined));
});

test('every page has sign-up links to count, and they carry campaign tags like every link into the products', () => {
  for (const path of PAGES) {
    const $ = english(path);
    const signups = $(SIGNUP_LINKS).toArray();
    assert.ok(signups.length >= 2, `${path}: Start free in the nav and the menu at least`);
    const tagged = $(APP_LINKS);
    for (const link of signups) assert.ok(tagged.is(link), `${path}: ${$(link).attr('href')} keeps the campaign that brought the visit`);
    assert.ok(tagged.is('a[href="https://app.ocur.ai/?auth=sign-in"]'), `${path}: Log in too`);
  }
  assert.ok(english()(APP_LINKS).is('a[data-demo="oworlds"]'), 'and the demo world');
});

test('each sign-up link sits somewhere the analytics can name', () => {
  // src/prism/chrome.js, SIGNUP_PLACES: the first container that matches
  const source = readFileSync(new URL('../src/prism/chrome.js', import.meta.url), 'utf8');
  const block = source.slice(source.indexOf('const SIGNUP_PLACES'), source.indexOf('export function signupPlacement'));
  const places = [...block.matchAll(/\['([^']+)',\s*'([^']+)'\]/g)].map(([, selector, name]) => [selector, name]);
  assert.ok(places.length >= 10);
  const seen = new Set();
  for (const path of PAGES) {
    const $ = english(path);
    $(SIGNUP_LINKS).each((_, link) => {
      const place = places.find(([selector]) => $(link).closest(selector).length);
      const named = place ? place[1] : $(link).closest('main section[id]').length ? 'product-section' : null;
      assert.ok(named, `${path}: ${$(link).attr('href')} would be counted as “page”`);
      seen.add(named);
    });
  }
  for (const name of ['menu', 'nav', 'hero', 'products', 'pricing-card', 'final']) assert.ok(seen.has(name), `a sign-up link sits in “${name}”`);
});
