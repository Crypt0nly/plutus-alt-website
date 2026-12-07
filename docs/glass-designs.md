# Glass designs (a preview)

Two proposals for a possible new Ocur design language, glassmorphism, built
on the real site so they can be judged on real pages instead of a mock-up.
Each is a design built from scratch, with pages, layout and motion of its
own. They sit beside the current design, which stays the default and is not
changed by anything described here.

| | Prism | Flute |
| --- | --- | --- |
| Idea | The only colour is light: ink on an empty canvas, and one lens of clear glass that carries all the colour | One sheet of glass, one light: warm paper, serif type, and a sheet of fluted glass hanging from the right edge of the window |
| The glass | a polished disc that travels down the page | a reeded sheet that slides open and shut |
| Type | Host Grotesk 400, Geist Mono labels | Instrument Serif headlines, Geist text, Geist Mono labels |
| Layout | centred and round: a pill for a nav, capsule buttons, 28px panes | set from the left margin and squarer: a bar for a nav, 12px buttons, 18px panes |
| Colour | the spectrum the lens splits | one warm light, dawn at the top of a page and dusk at the bottom |
| Headings arrive | word by word out of a blur | line by line out of a mask |
| Between pages | the page dissolves | the new page opens flute by flute |
| Address | `/prism` | `/flute` |

An earlier round, Aurora and Obsidian, re-skinned the current pages in place
instead of drawing new ones. Both were retired when Flute was added; the git
history has them.

## Seeing them

A slim bar at the very top of the five marketing pages (and their German
twins) switches between the three: **Current · Prism glass · Flute glass**.

- On a preview deployment and on a local build the bar is always there.
- On `ocur.ai` it is hidden. Open any marketing page with `?design=current`
  and it appears, and stays for the following pages. The × closes it and
  goes back to the current design.
- A glass design is an address, not a stored choice: picking one goes to the
  same page under its path (`/pricing` → `/flute/pricing`, and from
  `/prism/pricing` too), and `?design=prism` or `?design=flute` on any
  marketing page does the same. On a glass page the bar is always shown, on
  `ocur.ai` too, so there is always a way back.
- Each design remembers its own light or dark theme (`ocur-theme-prism`,
  `ocur-theme-flute`). Both have the theme button in the nav and in the
  footer and open in the visitor's own light or dark setting, and trying one
  never changes the theme of the current design.
- The glass designs are English only: from a German page the bar goes to the
  English twin.

The legal pages, the reading pages (`/integrations`, the use cases) and the
game keep the current design: the previews cover the pages a design decision
is made on.

## What the two share

| File | What it holds |
| --- | --- |
| `partials/head.html` | On a classic page, before first paint: `?design=prism` or `?design=flute` goes to that design's page, and `data-design-bar` is set on `<html>` where the bar should show. Nothing else about a classic page changes. |
| `partials/designs.html`, `partials/design-bar.html` | The bar. The first is what the five marketing pages include; the second is the bar itself, which the glass pages include directly. |
| `src/designs/switch.js` | Wires the bar's buttons and maps a page to its twin in each design (`studyPath`, `classicPath`). `STUDIES` is the list of glass designs. |
| `src/designs/bar.css` | The bar's own styles. |
| `src/designs/designs.css` | The room the classic pages make for the bar. |
| `vite.config.js` | Five inputs per design. |

What keeps a glass design safe to have on the live site:

- **It is a preview, and says so to crawlers.** Every glass page is marked
  `data-study="…"`, carries `noindex, nofollow`, and names the public page
  as its canonical. The build leaves studies out of the sitemap, the
  Markdown copies and the `llms` files, and `scripts/check-discovery.mjs`
  fails if a study is indexable.
- **It styles only its own pages.** Each design has one stylesheet and one
  script, loaded by its own pages and by nothing else, with a class prefix
  of its own (`pz-`, `fl-`). `tests/designs.test.mjs` fails if one design's
  classes turn up in the other's pages, or if the classic script loads
  either.
- **The same facts.** Prices, buy links and billing switches are driven by
  `src/pricing.js`, and the contact form by `src/contact-form.js`, through
  the same hooks as the classic pages. The tests compare the prices and the
  form fields with the classic pages.
- **Preferences.** With reduced motion nothing is pinned, scrubbed or
  animated and the glass stands still. With *reduce transparency* or *more
  contrast* the panes are solid. Without WebGL the headline is ordinary text
  and the glass is a still picture drawn in CSS. The canvas lowers its own
  resolution on a device that cannot keep up.
- **One rule for panes.** A pane never sits inside another pane, and nothing
  that contains a pane is ever faded or filtered: either would leave the pane
  with nothing behind it to frost. Each pane is animated itself. For the same
  reason a stylesheet never puts a transition on `transform` or `opacity` of
  something the script moves in.

Open on a preview: Safari and Firefox have not been looked at by a person
yet, and neither design has German pages.

## Prism

Prism starts from nothing: new markup, new layout, new motion. Its rule is
*the only colour is light*. The page is ink on an empty canvas (light or
dark), in one grotesque (Host Grotesk, headlines at weight 400) with mono
labels (Geist Mono). The material is clear glass: panes that frost whatever
passes behind them, with a thin rim that catches light on two corners. All
colour on the page comes from one object.

**The lens.** One polished disc of clear glass, drawn in WebGL on a fixed
canvas behind the content (`src/prism/lens.js`): all but flat across its
face, rounded over at the edge, with a bright rim, a shadow where it rests
and the light it lets out on the far side. It carries a small field of
coloured light with it, and it bends what it lies on: on the home page the
headline is measured glyph by glyph from the real heading and drawn into the
canvas, so the lens shows it a little larger and leaves a hair of spectrum
on the letters at the bevel. Panes passing in front of it frost it. Every
value in the shader has a light and a dark side, so there is a lens for each
theme.

The lens is the calm thing on the page, and three rules keep it so:

- **It is a true circle.** It does not wobble, stretch or breathe.
- **It never overshoots.** It follows its place the way a critically damped
  spring does (`TRAVEL` and `GROW` in `lens.js`): about two seconds across
  the window, slowing all the way in. Scrolling carries it along with the
  page exactly; only a change of place is a glide.
- **It keeps to one side.** Each section names its place with `data-lens`,
  and the places of one page stay on one side of it where they can, so a new
  section is a short move. At rest it drifts a hand's width over half a
  minute; under a mouse it leans toward the pointer (two fifths of the way
  in the opening and the last section, a few pixels elsewhere) instead of
  chasing it.

**The motion**, in the order a visitor meets it on the home page:

| Moment | What happens |
| --- | --- |
| Arrival | The headline gathers out of its red, green and blue copies; the lens swells in. |
| First scroll | The opening holds still while the headline comes apart into colour again and the lens leaves for the next section. |
| The statement | One sentence, lit word by word as it is read. |
| The work window | One pane that plays four jobs on its own: the request is typed, steps tick, the result counts up. Tabs with a sliding thumb and a line of light for progress. |
| The tools | The page holds again; thirteen integrations circle the lens on a tilted ring, passing behind and in front of it. |
| The family | Three panes; the one under the pointer opens. |
| The last word | The second line is lit with the spectrum; the lens comes to rest behind it. |
| Everywhere | Headings arrive word by word out of a blur, panes rise one after another, buttons pull toward the pointer, a pane's rim shows the spectrum under the pointer, and moving between Prism pages dissolves the page under a nav that stays put. |

The other four pages use the same parts: a page head with the lens beside
the title, the work window again on `/prism/product` with the ledgers as a
plain list and a line that fills in for the first ten minutes, plan cards
whose prices come up out of a blur when the billing period changes, and
question lists whose heading stays while the questions pass.

| File | What it holds |
| --- | --- |
| `prism/**/index.html` | The five pages: `/prism`, `/prism/product`, `/prism/pricing`, `/prism/faq`, `/prism/contact`. English only. |
| `partials/prism-head.html` | Robots, typefaces, and the script that resolves theme and motion before first paint. |
| `partials/prism-chrome.html` | The lens canvas, its fallback, the nav and the phone menu. |
| `partials/prism-window.html`, `prism-tools.html`, `prism-final.html`, `prism-foot.html` | The work window, the integrations, the closing section and the footer. |
| `src/prism/prism.css` | Tokens, the pane, type, every section. Loaded only by Prism pages. |
| `src/prism/lens.js` | The lens: shader, text texture, the glide, adaptive resolution. |
| `src/prism/main.js` | Everything that moves, plus the shared pricing and contact scripts. |

Without WebGL the headline is ordinary text and the lens is a still disc of
glass drawn in CSS. Add `?lens=full` to an address to stop the lens from
lowering its resolution, which a screenshot tool without a GPU otherwise
triggers.

## Flute

Flute starts from nothing as well, and from the other end: warm, quiet and
architectural where Prism is cool and round. Its rule is *one sheet of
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

## Adopting one, or removing them

Adopting a glass design means its pages replace the classic ones. Move each
`<design>/<page>/index.html` to the page's own address, give it the classic
head (canonical, hreflang, JSON-LD, analytics), translate it for `/de`, and
take the legal, reading and game pages through the new chrome. The
plutus-cloud design guide (`skills/ocur-design-language`) is the source of
truth for the app and would change first.

To remove one design, say Flute: delete `flute/`, `src/flute/` and the
`partials/flute-*.html` files, then take its name out of `vite.config.js`
(five inputs), `STUDIES` in `src/designs/switch.js`, the bar
(`partials/design-bar.html` and the selector in `src/designs/bar.css`), the
`asked === …` line in `partials/head.html`, and `STUDY` in
`tests/designs.test.mjs`.

To remove the whole preview: both designs as above, then `src/designs/`,
`partials/designs.html`, `partials/design-bar.html`, the five `@include`
lines, the import and the `initDesignSwitch()` call in `src/main.js`, the
design block in `partials/head.html`, the `isStudy` branches in `scripts/`,
`tests/designs.test.mjs` and this file.

## Checking a change

`npm test`, `npm run build`, then in a browser: each design on `/`,
`/product`, `/pricing`, `/faq` and `/contact`, light and dark, at 320, 390,
768, 1280 and 1440 wide, the phone menu open, and one `/de` page. The
current design with the bar closed must look exactly as it did before.

For a glass design also: scroll the home page from top to bottom once slowly
(Prism: the opening and the tools ring; Flute: the sheet sliding shut and
open, the working day, the belt), switch both pricing ladders and every
billing period, open a question, move from one page to another, and look at
one page with reduced motion on.
