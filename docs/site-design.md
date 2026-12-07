# Site design

The public site is drawn in **Prism**, a glass design made for it. Prism
began as one of two previews beside the earlier site (see
[glass-designs.md](glass-designs.md)) and became the site's design in
December 2026. Every page wears it except the game (`/be-ai`), which keeps
the look it was built in.

Prism is also the design language of the Ocur app. The app's guide
(`skills/ocur-design-language` in plutus-cloud) takes this site as its
reference implementation and pins the commit it was read from. When a Prism
token, a component or the lens changes here, carry the change into that
guide and move its pin; where the two differ, this site is right.

## The idea

*The only colour is light.* The page is ink on an empty canvas, light or
dark, in one grotesque (Host Grotesk, headlines at weight 400) with mono
labels (Geist Mono). The material is clear glass: panes that frost whatever
passes behind them, with a thin rim that catches light on two corners. All
colour on a page comes from one object, the lens.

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

## Structure of the site

Five marketing pages, each with one job:

| Page | Path | What it holds |
| --- | --- | --- |
| Home | `/` (`index.html`) | the opening (headline in the lens, *Start free* and *Book a demo*), one statement, the work window playing four jobs, *You keep the say* (four promises about control), the tools circling the lens, the product family, the last word |
| Product | `/product` | a page head, the work window, the ledgers as a list, the features, the first ten minutes, a closer look (the reading pages), the last word |
| Pricing | `/pricing` | both plan ladders behind the *Just me / My company* switch, the notes, five pricing questions, the last word |
| FAQ | `/faq` | the questions in three groups, each beside a heading that stays while they pass, a *Book a demo* card, the last word |
| Contact | `/contact` | *Talk to us* (the lead form, `#talk`), the booking page, what happens next |

Every marketing page has a German twin under `/de`, prerendered from the
English page and the dictionary in `src/strings.de.js` (see the README).
Each page's `<body>` names it (`data-page="pricing"`), so a dictionary entry
can be scoped to one page.

**Reading pages.** The legal pages (`/privacy`, `/terms`, `/de/impressum`),
*Where your data goes* (`/data`) and the product guides (`/integrations`,
the use cases) are for reading, so they have no lens: one still light at the
head of the page (`.pz-read-light`), the same nav and footer, and the
stylesheet `src/prism/reading.css` on top of the design's own. A long page
has its contents on a pane beside the text, marking the chapter on screen;
on a phone the contents fold into a row above it. These pages run
`src/prism/reading.js`, which loads no animation library.

**Shared parts.** The pages share their head bits, icon sprite and closing
section as partials (`partials/`, included by `scripts/lib/partials.mjs`).
The nav, the phone menu and the footer are drawn at build time from
`src/site.js` by `scripts/lib/chrome.mjs`, for every page and language, so
they never drift apart. The game keeps its own nav
(`header[data-nav="own"]`).

**Navigation.** The nav is a pill that floats at the top: the mark, four
destinations (Product, Pricing, FAQ, Contact), the theme button, *Log in*
and *Start free*. The current page is marked at build time; a reading page
under Product (integrations, use cases) marks Product. At 860px and below
the links move into the phone menu, and the mark, theme button, *Start free*
and the burger stay. The menu adds Home, *Book a demo* and the language
switch. The footer has three columns of links (Product, Get started, Trust),
the language switch, the theme button and the link to X.

**Language and theme.** The EN | DE switch only appears where a page exists
in both languages, and picking one is remembered (`ocur-lang`). German says
the opening in longer words, so its headline is set a little smaller and the
lens with it, to keep each voice on one line. The theme
follows the system until the visitor chooses (`ocur-theme`), and is resolved
before first paint in `partials/prism-head.html`. The game reads the same
key, so the choice carries across.

**Moving between pages.** Where the browser supports cross-document view
transitions (and the visitor hasn't asked for reduced motion), the page
dissolves under a nav that stays put. A move to or from the game or the
preview is cut, not dissolved.

**Old addresses.** The site used to be one page, so the home page forwards
its old anchors (`/#pricing`, `/#faq`, `/#system` …, and the form's no-JS
return `/?sent=1#talk`) to the page that has them now, before first paint.
While Prism was a preview its pages lived under `/prism`; those addresses
redirect to the public pages (`vercel.json`).

## Rules

- **One pane rule.** A pane (`.pz-glass`) never sits inside another pane,
  and nothing that contains a pane is ever faded or filtered: either would
  leave the pane with nothing behind it to frost. Each pane is animated
  itself. `tests/site.test.mjs` fails on a pane inside a pane.
- **Ink, not colour.** Buttons are ink capsules (`.pz-btn`) or glass ones
  (`.pz-btn-glass`); links are ink with an underline. No coloured fills, no
  coloured text. The spectrum belongs to the lens, the rim of a pane under
  the pointer, and the second line of the last word.
- **Type.** Sentence case. Headlines at weight 400 with tight tracking, the
  second voice of a headline in the dimmer ink (`.pz-dim`). Labels, numbers
  and dates in Geist Mono, small and spaced.
- **Geometry.** A pill for the nav, capsule buttons, 28px panes, a 1180px
  measure; reading prose is bounded to 44rem.
- **Focus keeps the shape.** Keyboard focus is a 2px ink ring, 3px out,
  that follows the control's own radius: a capsule round a capsule, a
  circle round a disc. A field shows it as an inset ink ring on a chip fill instead, and
  makes the outer ring transparent, not absent, so forced colours still
  paint one. The general rule sits in `:where()` (`prism.css`) so that it
  never outweighs a component; the 6px radius beside it weighs nothing and
  only rounds the ring of an element with no radius of its own, a bare text
  link. A component never removes an outline. `tests/site.test.mjs` holds
  the rule to this.
- **Everything is named `.pz-*`** (and `.l-*` for the parts of a reading
  page). The few `.g-*` names left in the pages are hooks the shared scripts
  write into: prices (`src/pricing.js`) and the contact form's state
  (`src/contact-form.js`).

## Motion

Everything that moves hangs off one clock (GSAP's ticker) in
`src/prism/main.js`: the lens, the tools around it and the scroll-scrubbed
parts are drawn in the same frame. Motion gates behind `html.motion`, set in
the head unless the visitor prefers reduced motion or the page says
`data-motion="reduced"`.

| Moment | What happens |
| --- | --- |
| Arrival | The headline gathers out of its red, green and blue copies; the lens swells in. |
| First scroll | The opening holds still while the headline comes apart into colour again and the lens leaves for the next section. |
| The statement | One sentence, lit word by word as it is read. |
| The work window | One pane that plays four jobs on its own: the request is typed, steps tick, the result counts up. Tabs with a sliding thumb and a line of light for progress. |
| The tools | The page holds again; thirteen integrations circle the lens on a tilted ring, passing behind and in front of it. |
| The family | Three panes; the one under the pointer opens. |
| The last word | The second line is lit with the spectrum; the lens comes to rest behind it. |
| Pricing | The switch's thumb slides; prices come up out of a blur when the billing period changes. |
| FAQ | A heading stays while its questions pass; an answer unfolds to its height. |
| Everywhere | Headings arrive word by word out of a blur, panes rise one after another, buttons pull toward the pointer, a pane's rim shows the spectrum under the pointer. |

Guard rails:

- A hidden starting state only exists under `html.motion`, which a script
  in the head sets, or is set by the script itself. With JavaScript off a
  page simply reads. Page titles and the opening's actions never wait for an
  entrance.
- A stylesheet never puts a transition on `transform` or `opacity` of
  something the script moves in, so the two never ease the same property.
- With reduced motion nothing is pinned, scrubbed or animated and the lens
  stands still. With *reduce transparency* or *more contrast* the panes are
  solid. Without WebGL the headline is ordinary text and the lens is a still
  disc of glass drawn in CSS (`.pz-still`). The canvas lowers its own
  resolution on a device that cannot keep up; add `?lens=full` to an address
  to stop that, which a screenshot tool without a GPU otherwise triggers.

## Files

| File | What it holds |
| --- | --- |
| `index.html`, `product/`, `pricing/`, `faq/`, `contact/` | The five marketing pages, in English. |
| `privacy/`, `terms/`, `data/`, `de/privacy/` … | The hand-written reading pages, in each language. |
| `content/pages.js` | The product guides; `scripts/lib/discovery.mjs` draws them as reading pages. |
| `partials/prism-head.html` | Typefaces, icons, and the script that resolves theme and motion before first paint. |
| `partials/prism-chrome.html`, `prism-read-chrome.html`, `prism-defs.html` | What sits behind a marketing page (the lens canvas and its fallback) and behind a reading page (the still light), and the mark. |
| `partials/prism-window.html`, `prism-tools.html`, `prism-final.html` | The work window, the integrations and the last word. |
| `scripts/lib/chrome.mjs` | The nav, the phone menu and the footer, for every page and language. |
| `src/prism/prism.css` | Tokens, the pane, type, the nav, every section, the footer. |
| `src/prism/reading.css` | The reading pages: head, contents, prose, tables, notes. |
| `src/prism/lens.js` | The lens: shader, text texture, the glide, adaptive resolution. |
| `src/prism/chrome.js` | What every page does: theme, nav and menu, language choice, the counted doors, the contents of a reading page. |
| `src/prism/main.js` | A marketing page: everything that moves, pricing, the contact form. |
| `src/prism/reading.js` | A reading page: the chrome and nothing else. |
| `src/strings.de.js` | The German dictionary for the five marketing pages. |

## The game

`/be-ai` is a product of its own on this site and keeps the design it was
built in: `src/style.css` (what the game uses of the earlier site's
stylesheet) with `src/be-ai.css` on top, its own nav and footer in its own
page, and `src/chrome.js`, `src/theme.js` and `src/mobile-menu.js` for their
behaviour. Only the game loads `src/style.css`, and it holds only what the
game uses: the tokens (`--cp-*`, and the `--g-*` names `src/be-ai.css`
reads) in both themes, the base, the buttons, the floating nav with its
phone menu, the headline styles, the hero, the closing and the footer, with
their rules for narrow windows, reduced motion, reduced transparency and
more contrast. A rule belongs there only if the game's page
(`be-ai/index.html`), its scripts, or the burger and menu the build adds to
its nav use it.

The earlier design's pages and scripts are in the git history (the last
commit with them is the parent of the one that made Prism the default), and
so are the rules `src/style.css` had for those pages.

## The preview

A bar at the top of the marketing pages leads to Flute, the other glass
design from the same round, on pages of its own under `/flute`. It is a
preview, not part of the site: its pages are not indexed, nothing of it is
loaded by the site's pages, and the bar stays hidden on ocur.ai unless a
page is opened with `?design=current`. See
[glass-designs.md](glass-designs.md).

## Accessibility

The phone menu closes on Escape and gives focus back to the burger. The work
window's tabs are a real tab list with one stop in the tab order. Language
links only appear when a translation exists. Focus is always visible, in
ink, as one ring in the control's own shape (see *Rules*). With *reduce
transparency* or *more contrast* the panes are solid, and with reduced
motion nothing moves on its own.

## Checking a change

`npm test` and `npm run build` (German prerender, legal and discovery
checks). In a browser: 320, 390, 768, 1120, 1280 and 1440 wide; light and
dark; every marketing page in both languages (`/`, `/product`, `/pricing`,
`/faq`, `/contact` and their `/de` twins); the reading pages (`/privacy`,
`/integrations`, `/data`, `/de/impressum`); the game (`/be-ai`), which must
look as it did. Scroll the home page from top to bottom once slowly (the
opening, the tools ring), switch both pricing ladders and every billing
period, open a question, open the phone menu, move from one page to another,
and look at one page with reduced motion on and one with JavaScript off.
Never send a real message through the contact form while testing.

The link previews (`public/og.jpg`, `og-de.jpg`, `be-ai-og.png`) are drawn
by `npm run gen:og`; bump their `?v=` when they change. The two home cards
are the opening in Prism on the light canvas, and their lens is drawn by
`src/prism/lens.js` itself, so a change to the lens reaches them the next
time they are drawn. The game's card keeps the game's look.
