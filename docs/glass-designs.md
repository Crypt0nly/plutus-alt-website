# Glass designs (a preview)

Two studies for a possible new Ocur design language, glassmorphism, drawn on
the real site so they can be judged on real pages instead of a mock-up. They
sit beside the current design, which stays the default and is not changed by
anything described here.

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
twins) switches between the three: **Current · Aurora glass · Obsidian glass**.

- On a preview deployment and on a local build the bar is always there.
- On `ocur.ai` it is hidden. Open any marketing page with `?design=aurora`,
  `?design=obsidian` or `?design=current` and it appears, and stays for the
  following pages. The × closes it and puts the current design back.
- A choice is stored in the browser (`localStorage`, key `ocur-design`) and
  the page reloads into it, so every measurement the scroll choreography
  takes is taken in the new design.
- Each study remembers its own light or dark theme (`ocur-theme-aurora`,
  `ocur-theme-obsidian`); the footer's theme button works in all three, and
  trying a study never changes the theme of the current design.

The legal pages, the reading pages (`/integrations`, the use cases) and the
game keep the current design: the studies cover the pages a design decision
is made on.

## How it is built

| File | What it holds |
| --- | --- |
| `partials/head.html` | Before first paint: reads `?design=` and the stored choice, sets `data-design` and `data-design-bar` on `<html>`, picks the study's theme, and loads the study's display font. No study, no extra font. |
| `partials/designs.html` | The bar and the fixed light layer (`.dz-ambient`), included by the five marketing pages. |
| `src/designs/switch.js` | Wires the bar's buttons: store, clean the address, reload. |
| `src/designs/designs.css` | The bar, and the skeleton both studies share: where the page stops painting an opaque canvas and which surfaces become panes. |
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

## Adopting one, or removing both

To make a study the site's design, move its token values into the `--cp-*`
block at the top of `src/style.css`, fold its component rules into the
sections they override, and take the remaining pages (legal, reading, game)
through the same change. The plutus-cloud design guide
(`skills/ocur-design-language`) is the source of truth for the app and would
change first.

To remove the preview: delete `src/designs/`, `partials/designs.html`, its
five `@include` lines, the three imports and the `initDesignSwitch()` call in
`src/main.js`, the design block in `partials/head.html`, the per-design map
in `src/theme.js`, `tests/designs.test.mjs` and this file.

## Checking a change

`npm test`, `npm run build`, then in a browser: each design on `/`,
`/product`, `/pricing`, `/faq` and `/contact`, light and dark, at 320, 390,
768, 1280 and 1440 wide, the phone menu open, and one `/de` page. The
current design with the bar closed must look exactly as it did before.
