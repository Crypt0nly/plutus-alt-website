# Glass designs (a preview)

In late 2026 two glass designs were built from scratch on the real site, so
they could be judged on real pages instead of a mock-up: **Prism** and
**Flute**. Prism was chosen and is the site's design now; it is described in
[site-design.md](site-design.md). Flute is kept as a preview beside it, on
pages of its own, and is what this file is about.

| | Prism (the site) | Flute (the preview) |
| --- | --- | --- |
| Idea | The only colour is light: ink on an empty canvas, and one lens of clear glass that carries all the colour | One sheet of glass, one light: warm paper, serif type, and a sheet of fluted glass hanging from the right edge of the window |
| The glass | a polished disc that travels down the page | a reeded sheet that slides open and shut |
| Type | Host Grotesk 400, Geist Mono labels | Instrument Serif headlines, Geist text, Geist Mono labels |
| Layout | centred and round: a pill for a nav, capsule buttons, 28px panes | set from the left margin and squarer: a bar for a nav, 12px buttons, 18px panes |
| Colour | the spectrum the lens splits | one warm light, dawn at the top of a page and dusk at the bottom |
| Headings arrive | word by word out of a blur | line by line out of a mask |
| Between pages | the page dissolves | the new page opens flute by flute |
| Address | `/` | `/flute` |

An earlier round, Aurora and Obsidian, re-skinned the pages of the time in
place instead of drawing new ones. Both were retired when Flute was added;
the git history has them, and the design the site had before Prism.

## Seeing it

A slim bar at the very top of the five marketing pages (and their German
twins) switches between the two: **Current · Flute glass**. *Current* is
the site as it is.

- On a preview deployment and on a local build the bar is always there.
- On `ocur.ai` it is hidden. Open any marketing page with `?design=current`
  and it appears, and stays for the following pages. The × closes it and,
  from Flute, goes back to the site.
- Flute is an address, not a stored choice: picking it goes to the same page
  under its path (`/pricing` → `/flute/pricing`), and `?design=flute` on any
  marketing page does the same. On a Flute page the bar is always shown, on
  `ocur.ai` too, so there is always a way back.
- Flute remembers its own light or dark theme (`ocur-theme-flute`), so
  trying it never changes the theme of the site (`ocur-theme`).
- Flute is English only: from a German page the bar goes to the English
  twin. It draws the five marketing pages; the legal pages, the reading
  pages and the game have no Flute version.

## How it sits beside the site

| File | What it holds |
| --- | --- |
| `partials/design-head.html` | In the head of a marketing page, before first paint: `?design=flute` goes to Flute's page, and `data-design-bar` is set on `<html>` where the bar should show. Nothing else about the page changes. |
| `partials/design-bar.html` | The bar, included by the five marketing pages and the five Flute pages. |
| `src/designs/switch.js` | Wires the bar's buttons and maps a page to its twin (`studyPath`, `sitePath`). `STUDIES` is the list of previews. |
| `src/designs/bar.css` | The bar's own styles. Each design makes room for the bar in its own stylesheet (`--dz-bar`). |
| `vite.config.js` | Five inputs for the preview. |

What keeps a preview safe to have on the live site:

- **It is a preview, and says so to crawlers.** Every Flute page is marked
  `data-study="flute"`, carries `noindex, nofollow`, and names the public
  page as its canonical. The build leaves studies out of the sitemap, the
  Markdown copies and the `llms` files, and `scripts/check-discovery.mjs`
  fails if a study is indexable.
- **It styles only its own pages.** Flute has one stylesheet and one script,
  loaded by its own pages and by nothing else, with a class prefix of its
  own (`fl-`). `tests/designs.test.mjs` fails if the site's classes turn up
  in Flute's pages, or if the site's script loads anything of Flute.
- **The same facts.** Prices, buy links and billing switches are driven by
  `src/pricing.js`, and the contact form by `src/contact-form.js`, through
  the same hooks as the site's pages. The tests compare the prices and the
  form fields with the site's.
- **No tracking.** A Flute page carries no analytics and no ad pixel: a
  preview is not a campaign page.
- **Preferences.** With reduced motion nothing is pinned, scrubbed or
  animated and the glass stands still. With *reduce transparency* or *more
  contrast* the panes are solid. Without WebGL the headline is ordinary text
  and the glass is a still picture drawn in CSS. The canvas lowers its own
  resolution on a device that cannot keep up.
- **One rule for panes**, as on the site: a pane never sits inside another
  pane, and nothing that contains a pane is ever faded or filtered.

Open on the preview: Safari and Firefox have not been looked at by a person
yet, and Flute has no German pages.

## The design

Flute starts from nothing, and from the other end of the room: warm, quiet
and architectural where Prism is cool and round. Its rule is *one sheet of
glass, one light*. The page is warm paper (cream by day, near black at
night) with serif headlines (Instrument Serif, the second half of a heading
in italic), Geist for text and Geist Mono for times and labels. Everything
is set from the left margin.

**The sheet.** One sheet of fluted (reeded) glass hangs from the right edge
of the window, drawn in WebGL on a fixed canvas behind the content
(`src/flute/sheet.js`), with one warm light behind it. Every flute is a
small cylinder lens: it gathers the light behind it into a soft vertical
bar, and has a lit shoulder, a dark groove, and a polished cut edge where
the sheet ends. On the home page the headline is measured glyph by glyph
from the real heading and drawn into the canvas, so the sheet can stand over
the end of it: the letters stay readable, ruled into slices. The light runs
from dawn colours at the top of a page to dusk at the bottom. Every value in
the shader has a light and a dark side, so there is a sheet for each theme.

Three rules keep it calm:

- **It only slides.** The sheet's edge and the light follow their places the
  way a critically damped spring does (`SLIDE` and `DRIFT` in `sheet.js`).
  Nothing overshoots, wobbles or pulses, and scrolling carries the light
  along with the page exactly.
- **Each section says how far it reaches**, with `data-flute`: `hero` (over
  the end of the headline), `page` (beside a page's title), `rest` (a fin
  down the right edge, which the text keeps clear of: `--fl-fin` in the
  stylesheet) and `final` (shut across the whole window).
- **The pointer clears it.** Where a mouse rests on the sheet the flutes
  relax into plain glass, and the light leans a few pixels toward it.
  Nothing chases the pointer.

**The motion**, in the order a visitor meets it on the home page:

| Moment | What happens |
| --- | --- |
| Arrival | The page opens behind the glass; the sheet slides off the headline and the rest of the opening rises. |
| First scroll | The opening holds still while the sheet slides back across the headline, then opens again to a fin for the rest of the page. |
| The statement | One sentence, lit word by word as it is read. |
| The working day | Four jobs down a line that fills as the page passes. Each job's steps land and are ticked off as it comes into view, and its result counts up. |
| Control | Four tall fins of fluted glass; the one under the pointer relaxes into plain glass. |
| The tools | A belt of integrations passes behind a plate of fluted glass. In Chromium the plate really bends what is behind it (the SVG filter `#fl-reed`); elsewhere it frosts it. |
| The family | A bento of three panes. |
| The last word | The sheet slides shut across the whole window and the light settles behind the line. |
| Everywhere | Headings rise line by line out of a mask, panes rise one after another, a sheet of flutes slides across a button under the pointer, the rule under a list row is redrawn in ink, and moving between Flute pages opens the new page flute by flute. |

The other four pages use the same parts: a page head with the sheet beside
the title, the working day again on `/flute/product` with the ledgers as a
ruled list, one sheet of glass ruled into cells and a line that fills in for
the first ten minutes, plan panes with a switch whose ink slides to the
chosen period, and question lists whose heading stays while the questions
pass.

| File | What it holds |
| --- | --- |
| `flute/**/index.html` | The five pages: `/flute`, `/flute/product`, `/flute/pricing`, `/flute/faq`, `/flute/contact`. English only. |
| `partials/flute-head.html` | Robots, typefaces, and the script that resolves theme and motion before first paint. |
| `partials/flute-chrome.html` | The sheet's canvas, its fallback, the `#fl-reed` filter, the nav and the phone menu. |
| `partials/flute-day.html`, `flute-tools.html`, `flute-final.html`, `flute-foot.html` | The working day, the integrations, the closing section and the footer. |
| `src/flute/flute.css` | Tokens, the pane, type, every section. Loaded only by Flute pages. |
| `src/flute/sheet.js` | The sheet: shader, text texture, the glide, adaptive resolution. |
| `src/flute/main.js` | Everything that moves, plus the shared pricing and contact scripts. |

Without WebGL the headline is ordinary text and the sheet is a still fin of
ribbed glass drawn in CSS. With reduced motion the tools are set out in rows
instead of running on a belt. Add `?glass=full` to an address to stop the
sheet from lowering its resolution.

## Adopting it, or removing it

Adopting Flute would mean what adopting Prism meant: its pages replace the
site's. Move each `flute/<page>/index.html` to the page's own address, give
it the public head (canonical, hreflang, JSON-LD, analytics), write its
German dictionary, draw the shared nav, menu and footer in its markup
(`scripts/lib/chrome.mjs`), and take the legal and reading pages through the
new chrome. The commit that made Prism the default is the worked example.

To remove the preview, and the bar with it: delete `flute/`, `src/flute/`,
`src/designs/`, the `partials/flute-*.html` files, `partials/design-bar.html`
and `partials/design-head.html`; take the two `@include` lines out of the
five marketing pages, the five inputs out of `vite.config.js`, the import of
`bar.css` and the `initDesignSwitch()` call out of `src/prism/main.js`, the
`isStudy` branches out of `scripts/`, and delete `tests/designs.test.mjs`
and this file. The `/flute` exception in the page-transition rule
(`partials/prism-head.html`) can go too.

## Checking a change

`npm test`, `npm run build`, then in a browser: Flute on `/flute`,
`/flute/product`, `/flute/pricing`, `/flute/faq` and `/flute/contact`, light
and dark, at 320, 390, 768, 1280 and 1440 wide, the phone menu open. Scroll
the home page from top to bottom once slowly (the sheet sliding shut and
open, the working day, the belt), switch both pricing ladders and every
billing period, open a question, move from one page to another, and look at
one page with reduced motion on. Then the bar: from a marketing page to
Flute and back, from a German page, and closed. The site with the bar closed
must look exactly as it does without it.
