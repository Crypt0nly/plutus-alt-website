# Glass designs (a preview)

Three proposals for a possible new Ocur design language, glassmorphism, built
on the real site so they can be judged on real pages instead of a mock-up.
They sit beside the current design, which stays the default and is not
changed by anything described here.

- **Aurora** and **Obsidian** are studies drawn on the current pages: the
  same markup and layout, re-skinned.
- **Prism** is a design built from scratch, with pages, layout and motion of
  its own. It has its own section [below](#prism).

| | Current | Aurora | Obsidian |
| --- | --- | --- | --- |
| Idea | The app language: opaque cards, glass only on floating controls | Liquid light: bright frosted panes over slow pastel colour | Smoked glass: dark panes with hairline edges in a lit, near-black room |
| Opens in | the visitor's theme | light | dark |
| Corners | 26px cards, capsule buttons | 28px cards, capsule buttons | 18px cards, 12px buttons |
| Headlines | Inter 700 | Plus Jakarta Sans 800 | Geist 500, set large and tight |
| Second voice of a headline | gray | a blue-to-violet-to-warm gradient | Instrument Serif italic, champagne to amber |
| Primary button | flat blue | glossy blue-to-violet, with a glow | pearl (dark theme) or graphite (light theme) |
| Accent | blue | indigo | fox amber |
| Opening | two columns | two columns, glass marbles behind the deck | centred, the deck below, over a horizon |
| Labels | plain | a small glass pill | mono, upper case |

## Seeing them

A slim bar at the very top of the five marketing pages (and their German
twins) switches between the four: **Current · Aurora glass · Obsidian glass ·
Prism glass**.

- On a preview deployment and on a local build the bar is always there.
- On `ocur.ai` it is hidden. Open any marketing page with `?design=aurora`,
  `?design=obsidian` or `?design=current` and it appears, and stays for the
  following pages. The × closes it and puts the current design back.
- Aurora and Obsidian: a choice is stored in the browser (`localStorage`, key
  `ocur-design`) and the page reloads into it, so every measurement the
  scroll choreography takes is taken in the new design.
- Prism is an address, not a stored choice: picking it goes to the same page
  under `/prism` (`/pricing` → `/prism/pricing`), and `?design=prism` on any
  page does the same. On a Prism page the bar is always shown, on `ocur.ai`
  too, so there is always a way back.
- Each design remembers its own light or dark theme (`ocur-theme-aurora`,
  `ocur-theme-obsidian`, `ocur-theme-prism`); the footer's theme button works
  in all of them, and trying one never changes the theme of the current
  design. Prism also has the button in its nav, and opens in the visitor's
  own light or dark setting.

The legal pages, the reading pages (`/integrations`, the use cases) and the
game keep the current design: the studies cover the pages a design decision
is made on.

## How it is built

| File | What it holds |
| --- | --- |
| `partials/head.html` | Before first paint: reads `?design=` and the stored choice, sets `data-design` and `data-design-bar` on `<html>`, picks the study's theme, and loads the study's display font. No study, no extra font. |
| `partials/designs.html` | The fixed light layer (`.dz-ambient`) and the bar, included by the five marketing pages. |
| `partials/design-bar.html` | The bar itself, shared with the Prism pages. |
| `src/designs/switch.js` | Wires the bar's buttons: store, clean the address, reload; or go to and from `/prism`. |
| `src/designs/bar.css` | The bar's own styles, shared with the Prism pages. |
| `src/designs/designs.css` | The skeleton both studies share: where the page stops painting an opaque canvas and which surfaces become panes. |
| `src/designs/aurora.css` | Aurora: tokens, light, type, buttons, details. |
| `src/designs/obsidian.css` | Obsidian: the same list, plus the centred opening. |
| `src/theme.js` | The theme key and the browser's theme colour per design. |

A study is a set of `--cp-*` token values plus a handful of `--dz-*`
properties that describe its pane (fill, rim, blur, shadow, corner). The
site's own stylesheet is untouched; every rule of a study starts with
`html[data-design='aurora']` or `html[data-design='obsidian']`, and
`tests/designs.test.mjs` fails if one does not.

Three things the glass needed beyond colour:

- **Something behind it.** `.dz-ambient` is fixed to the window, so a pane
  crosses different light on its way up the screen. The motion is
  transform-only and stops with reduced motion.
- **No opaque layers in between.** In a study the opening scrolls away with
  the page instead of holding still under a rising sheet, and the sheet is
  only a tint. A blurred ancestor would also stop the cards inside it from
  frosting what is behind them, so the sheet itself never blurs.
- **Preferences.** With *reduce transparency* or *more contrast* the panes
  turn solid and lose their blur; the layout stays the same.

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

What keeps it safe to have on the live site:

- **It is a preview, and says so to crawlers.** Every Prism page is marked
  `data-study="prism"`, carries `noindex, nofollow`, and names the public
  page as its canonical. The build leaves studies out of the sitemap, the
  Markdown copies and the `llms` files, and `scripts/check-discovery.mjs`
  fails if a study is indexable.
- **The same facts.** Prices, buy links and billing switches are driven by
  `src/pricing.js`, and the contact form by `src/contact-form.js`, through
  the same hooks as the classic pages. `tests/designs.test.mjs` compares the
  prices and the form fields with the classic pages.
- **Preferences.** With reduced motion nothing is pinned, scrubbed or
  animated and the lens stands still. With *reduce transparency* or *more
  contrast* the panes are solid. Without WebGL the headline is ordinary text
  and the lens is a still disc of glass drawn in CSS. The lens lowers its own resolution
  on a device that cannot keep up.
- **One rule for panes.** A pane never sits inside another pane, and nothing
  that contains a pane is ever faded or filtered: either would leave the pane
  with nothing behind it to frost. Each pane is animated itself.

Open on a preview: Safari and Firefox have not been looked at by a person
yet, and Prism has no German pages.

## Adopting one, or removing both

To make a study the site's design, move its token values into the `--cp-*`
block at the top of `src/style.css`, fold its component rules into the
sections they override, and take the remaining pages (legal, reading, game)
through the same change. The plutus-cloud design guide
(`skills/ocur-design-language`) is the source of truth for the app and would
change first.

Adopting Prism is a different job: its pages replace the classic ones. Move
each `prism/<page>/index.html` to the page's own address, give it the
classic head (canonical, hreflang, JSON-LD, analytics), translate it for
`/de`, and take the legal, reading and game pages through the new chrome.

To remove the preview: delete `src/designs/`, `partials/designs.html`,
`partials/design-bar.html`, the five `@include` lines, the three imports and
the `initDesignSwitch()` call in `src/main.js`, the design block in
`partials/head.html`, the per-design map in `src/theme.js`,
`tests/designs.test.mjs` and this file. To remove Prism alone: delete
`prism/`, `src/prism/`, the `partials/prism-*.html` files, its five inputs in
`vite.config.js`, the `prism` entry in `src/designs/switch.js` and the bar,
the `asked === 'prism'` lines in `partials/head.html`, and the `isStudy`
branches in `scripts/`.

## Checking a change

`npm test`, `npm run build`, then in a browser: each design on `/`,
`/product`, `/pricing`, `/faq` and `/contact`, light and dark, at 320, 390,
768, 1280 and 1440 wide, the phone menu open, and one `/de` page. The
current design with the bar closed must look exactly as it did before.

For Prism also: scroll the home page from top to bottom once slowly (the
opening, the tools ring), switch both pricing ladders and every billing
period, open a question, and look at one page with reduced motion on. Add
`?lens=full` to an address to stop the lens from lowering its resolution,
which a screenshot tool without a GPU otherwise triggers.
