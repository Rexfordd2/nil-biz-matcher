# NIL Roster design: the reading room

NIL Roster should feel like a college library: prepared, educated and calm, while staying in the
same family as Athlete Houze and Vanta (deep navy, warm metal accents, purposeful motion).

## Palette (tailwind.config.js)

| Token | Hex | Use |
| --- | --- | --- |
| background | #F6F1E6 | Page paper |
| surface | #FFFCF5 | Cards, inputs |
| mid | #F0E9DB | Parchment fills, active nav |
| border | #E3D8C3 | Hairline rules |
| foreground / slate-900 | #13203B | Ink navy text |
| brand.navy | #0E2347 | Primary buttons, crest |
| brand.brass | #B08D57 | Accent rules, focus ring, active marks |
| brand.oxblood | #7A1F2B | Errors, national level |
| brand.forest | #2F5D46 | Success |

The slate and gray scales are retuned to an ivory-to-ink ramp, so existing slate-* and gray-*
classes pick up the theme without per-component edits.

## Type

- Headings: system collegiate serif stack (Iowan Old Style on Apple devices, Palatino elsewhere,
  Georgia fallback). No web font download, so no new dependency and no third-party request.
- Body and UI: system sans.
- Section labels: `.eyebrow` (small caps, wide tracking, deep brass).

## Pieces

- `Crest` / `Wordmark` (src/components/brand/Crest.tsx): navy shield, brass rule, NR monogram.
- `PageMasthead`: section numeral and name above every destination; Today shows the date.
- `.card` card stock with paper shadow; `.card-ruled` adds a brass inner rule.
- `.rule-double`: brass double rule under headers and above footers.
- Navigation: `.nav-index-item` (sidebar, brass bar on the active item) and `.nav-tab-item`
  (mobile tabs, brass underline). Both animate in and respect reduced motion.

## Next (needs a yes before it ships)

- A hosted serif (for example Source Serif 4 or EB Garamond) for identical type on Android and
  Windows. Self-hosting needs a font package or committed font files.
