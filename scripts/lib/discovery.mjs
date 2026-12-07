import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { contentPages } from '../../content/pages.js';
import { renderNav, renderMenu, renderFooter, languageLinks } from './chrome.mjs';
import { fillPartials } from './partials.mjs';
import { SIGN_UP } from '../../src/site.js';

export const ORIGIN = 'https://ocur.ai';
const sourceHome = load(readFileSync(new URL('../../index.html', import.meta.url), 'utf8'));
const identity = JSON.parse(sourceHome('script[type="application/ld+json"]').first().text())['@graph'];
export const contentRoutes = contentPages.flatMap((page) => ['en', 'de'].map((lang) => ({
  ...page[lang], lang, path: `${lang === 'de' ? '/de' : ''}${page.path}`, sibling: page.path,
})));

const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const homePath = (lang) => lang === 'de' ? '/de' : '/';
const productPath = (lang) => lang === 'de' ? '/de/product' : '/product';
export const canonicalPath = (path) => path === '/' ? '/' : path.replace(/\/+$/, '');
export const canonicalUrl = (path) => ORIGIN + canonicalPath(path);
export const htmlPath = (path) => path === '/' ? 'index.html' : `${canonicalPath(path).slice(1)}/index.html`;
export const markdownPath = (path) => path === '/' ? '/index.md' : `${canonicalPath(path)}.md`;

export { languageLinks };

function resourceLinks(lang) {
  return contentRoutes.filter((page) => page.lang === lang).map((page) => `<a href="${page.path}">${escape(page.label)}</a>`).join('');
}

// A design preview (docs/glass-designs.md) is a preview of a public page, not
// a public page: it keeps its own nav and footer, points its canonical URL at
// the page it previews and asks not to be indexed. Nothing here adds to it.
export const isStudy = ($) => $('html').attr('data-study') !== undefined;

export function enrichPage(html) {
  const $ = load(html);
  if (isStudy($)) return html;
  const lang = $('html').attr('lang') === 'de' ? 'de' : 'en';
  const canonical = $('link[rel="canonical"]').attr('href');
  if (!canonical) throw new Error('Every public page needs a canonical URL');
  const url = canonicalUrl(new URL(canonical).pathname);

  // Normalize internal URLs alongside Vercel's trailingSlash:false setting.
  $('a[href], link[href], meta[property="og:url"]').each((_, element) => {
    const attr = element.tagName === 'meta' ? 'content' : 'href';
    const value = $(element).attr(attr);
    if (!value || !(value.startsWith('/') || value.startsWith(ORIGIN))) return;
    const parsed = new URL(value, ORIGIN);
    if (parsed.origin !== ORIGIN) return;
    parsed.pathname = canonicalPath(parsed.pathname);
    $(element).attr(attr, value.startsWith(ORIGIN) ? parsed.href : parsed.pathname + parsed.search + parsed.hash);
  });
  if (!$('meta[name="robots"]').length) {
    $('head').append('<meta name="robots" content="index, follow, max-image-preview:large" />');
  }

  const en = $('link[rel="alternate"][hreflang="en"]').attr('href');
  const de = $('link[rel="alternate"][hreflang="de"]').attr('href');
  const alternates = en && de ? { en, de } : null;
  const path = new URL(url).pathname;
  // The shared chrome (scripts/lib/chrome.mjs): one nav, one phone menu and
  // one footer for every page, in the page's language.
  const nav = $('header.pz-nav');
  if (nav.length) {
    nav.html(renderNav(lang, path));
    $('#pz-menu').remove();
    nav.after(renderMenu(lang, path, alternates));
    $('footer[data-site-footer]').html(renderFooter(lang, alternates));
  }
  // The game keeps a nav of its own, and still gets a phone menu.
  const own = $('.g-nav[data-nav="own"]');
  own.removeClass('lg glare');
  if (own.length && !$('#g-menu').length) {
    own.append(`<button class="g-burger" type="button" aria-label="${lang === 'de' ? 'Menü' : 'Menu'}" aria-expanded="false" aria-controls="g-menu"><span aria-hidden="true"></span><span aria-hidden="true"></span></button>`);
    own.after(`<div class="g-menu" id="g-menu" hidden><nav class="g-menu-links" aria-label="${lang === 'de' ? 'Menü' : 'Menu'}">${own.find('.g-links').html() || ''}</nav><div class="g-menu-foot"></div></div>`);
  }

  const title = $('title').text();
  const description = $('meta[name="description"]').attr('content');
  const app = structuredClone(identity.find((node) => node['@type'] === 'SoftwareApplication'));
  app.inLanguage = ['en', 'de'];
  if (lang === 'de') app.description = 'Ocur ist das KI-Betriebssystem für Unternehmen. Es beantwortet E-Mails und Anrufe, arbeitet in verbundenen Tools und führt Zusagen, Geld, Pipeline und Lagerbestand als lebende Register — auf Anfrage oder im Autopilot.';
  const website = { '@type': 'WebSite', '@id': `${ORIGIN}/#website`, url: `${ORIGIN}/`, name: 'Ocur', alternateName: ['OcurAI', 'Ocur AI'], inLanguage: ['en', 'de'], publisher: { '@id': `${ORIGIN}/#organization` } };
  const webpage = { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: title, description, inLanguage: lang, isPartOf: { '@id': website['@id'] }, about: { '@id': app['@id'] }, publisher: website.publisher };
  if (new URL(url).pathname === homePath(lang)) webpage.mainEntity = { '@id': app['@id'] };
  const graph = [structuredClone(identity.find((node) => node['@type'] === 'Organization')), website, app, webpage];
  const route = contentRoutes.find((page) => canonicalUrl(page.path) === url);
  if (route) {
    const breadcrumbs = { '@type': 'BreadcrumbList', '@id': `${url}#breadcrumbs`, itemListElement: [
      { '@type': 'ListItem', position: 1, name: lang === 'de' ? 'Startseite' : 'Home', item: canonicalUrl(homePath(lang)) },
      { '@type': 'ListItem', position: 2, name: lang === 'de' ? 'Produkt' : 'Product', item: canonicalUrl(productPath(lang)) },
      { '@type': 'ListItem', position: 3, name: route.label, item: url },
    ] };
    graph.push(breadcrumbs);
    webpage.breadcrumb = { '@id': breadcrumbs['@id'] };
  }
  // Replace the existing identity graph, preserving unrelated structured data.
  $('script[type="application/ld+json"]').each((_, element) => {
    const value = JSON.parse($(element).text());
    if ($(element).attr('data-discovery-schema') || value['@graph']?.some((node) => node['@id'] === app['@id'])) $(element).remove();
  });
  $('head').append(`<script type="application/ld+json" data-discovery-schema>${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`);

  // A footer of its own (the game) still links the product reading pages;
  // the shared footer lists them in its first column.
  $('.d-resource-links').remove();
  $('.g-foot:not([data-site-footer])').append(`<nav class="d-resource-links" aria-label="${lang === 'de' ? 'Produkt und Anwendungsfälle' : 'Product and use cases'}">${resourceLinks(lang)}</nav>`);
  // The product page ends with a closer look at specific jobs: the guides,
  // as one more plain list before the last word.
  $('.pz-guides').remove();
  if (path === productPath(lang)) {
    const german = lang === 'de';
    const rows = contentRoutes.filter((page) => page.lang === lang).map((page, index) => `<li><a class="pz-row" href="${page.path}"><span class="pz-row-n">${String(index + 1).padStart(2, '0')}</span><div class="pz-row-t"><p class="pz-row-k">${german ? 'Leitfaden' : 'Guide'}</p><h3>${escape(page.label)}</h3></div><p class="pz-row-p">${escape(page.description)}</p><svg class="pz-i pz-row-i" aria-hidden="true"><use href="#i-arrow-right" /></svg></a></li>`).join('');
    $('.pz-final').before(`<section class="pz-sec pz-guides" id="guides" data-lens="right" aria-labelledby="pz-guides-title">
        <header class="pz-head">
          <p class="pz-label">${german ? 'Zum Weiterlesen' : 'Read on'}</p>
          <h2 class="pz-h2" id="pz-guides-title">${german ? 'Ein genauerer Blick <span class="pz-dim">auf die Arbeit.</span>' : 'A closer look <span class="pz-dim">at the work.</span>'}</h2>
          <p class="pz-lede">${german ? 'Was du verbinden kannst und wie du mit einer konkreten Aufgabe beginnst.' : 'What you can connect, and how to start with a specific job.'}</p>
        </header>
        <ul class="pz-rows">${rows}</ul>
      </section>

      `);
  }
  return $.html();
}

// A product guide (content/pages.js), drawn as a reading page: the same
// head, chrome and stylesheet as the hand-written legal pages
// (src/prism/reading.css).
export function renderContentPage(page, assetTags = '<script type="module" src="/src/prism/reading.js"></script>') {
  const { lang, path, sibling, title, description, heading, intro, sections } = page;
  const de = lang === 'de';
  const home = homePath(lang);
  const locale = de ? 'de_DE' : 'en_US';
  return enrichPage(fillPartials(`<!doctype html><html lang="${lang}"><head>
    <meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="application-name" content="Ocur" />
    <title>${escape(title)}</title><meta name="description" content="${escape(description)}" />
    <link rel="canonical" href="${canonicalUrl(path)}" />
    <link rel="alternate" hreflang="en" href="${canonicalUrl(sibling)}" />
    <link rel="alternate" hreflang="de" href="${canonicalUrl('/de' + sibling)}" />
    <link rel="alternate" hreflang="x-default" href="${canonicalUrl(sibling)}" />
    <meta property="og:type" content="website" /><meta property="og:site_name" content="Ocur" />
    <meta property="og:title" content="${escape(title)}" /><meta property="og:description" content="${escape(description)}" />
    <meta property="og:url" content="${canonicalUrl(path)}" /><meta property="og:locale" content="${locale}" />
    <meta property="og:locale:alternate" content="${de ? 'en_US' : 'de_DE'}" />
    <meta property="og:image" content="${ORIGIN}/og${de ? '-de' : ''}.jpg?v=4" />
    <meta name="twitter:card" content="summary_large_image" /><meta name="twitter:site" content="@ocur_ai" />
    <meta name="twitter:title" content="${escape(title)}" /><meta name="twitter:description" content="${escape(description)}" />
    <meta name="twitter:image" content="${ORIGIN}/og${de ? '-de' : ''}.jpg?v=4" />
    <!-- @include partials/prism-head.html -->
    ${assetTags}
  </head><body class="pz pz-read">
    <!-- @include partials/prism-read-chrome.html -->
    <main class="l-page l-guide"><div class="l-wrap">
      <nav class="l-crumbs" aria-label="${de ? 'Seitenpfad' : 'Breadcrumb'}"><a href="${home}">${de ? 'Startseite' : 'Home'}</a> / <a href="${productPath(lang)}">${de ? 'Produkt' : 'Product'}</a> / <span aria-current="page">${escape(page.label)}</span></nav>
      <div class="l-head"><p class="l-eyebrow">${escape(page.label)}</p><h1 class="l-h1">${escape(heading)}</h1><p class="l-lede">${escape(intro)}</p></div>
      <div class="l-layout"><nav class="l-toc pz-glass" aria-label="${de ? 'Inhalt' : 'Contents'}"><h2>${de ? 'Inhalt' : 'Contents'}</h2><ol>${sections.map(([label], index) => `<li><a href="#section-${index + 1}">${escape(label)}</a></li>`).join('')}</ol></nav>
      <article class="l-prose">${sections.map(([label, body], index) => `<section id="section-${index + 1}"><h2>${escape(label)}</h2>${body}</section>`).join('')}
      <div class="l-cta"><h2>${de ? 'Mit einer Aufgabe beginnen.' : 'Start with one job.'}</h2><p>${de ? 'Der kostenlose Tarif ist für Einzelpersonen ohne Bewerbung und ohne Kreditkarte zugänglich. Geplante Arbeit und Telefonfunktionen benötigen einen passenden kostenpflichtigen Tarif.' : 'The free solo plan is open without an application or credit card. Scheduled work and phone features need a suitable paid plan.'}</p><a class="pz-btn" href="${SIGN_UP}"><span>${de ? 'Kostenlos starten' : 'Start free'}</span></a></div></article></div>
    </div></main>
    <footer class="pz-foot" data-site-footer></footer>
  </body></html>`));
}

export function pageMarkdown(html) {
  const $ = load(html);
  const url = $('link[rel="canonical"]').attr('href');
  const main = $('main').clone();
  main.find('script, style, svg, form, nav, footer, button, [aria-hidden="true"], .pz-guides').remove();
  const inline = (node) => {
    if (node.type === 'text') return node.data.replace(/\s+/g, ' ');
    const value = (node.children || []).map(inline).join('');
    const tag = node.tagName;
    if (/^h[1-6]$/.test(tag || '')) return `\n\n${'#'.repeat(Number(tag[1]))} ${value.trim()}\n\n`;
    if (tag === 'a' && node.attribs.href) return `[${value.trim()}](${new URL(node.attribs.href, url).href})`;
    if (tag === 'br') return '\n';
    if (tag === 'li') return `\n- ${value.trim()}\n`;
    if (tag === 'strong' || tag === 'b') return `**${value.trim()}**`;
    if (['p', 'section', 'div', 'details', 'ul', 'ol', 'article', 'tr'].includes(tag)) return `\n\n${value.trim()}\n\n`;
    return value;
  };
  return `<!-- Source: ${url} -->\n\n${main.toArray().map(inline).join('').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}
