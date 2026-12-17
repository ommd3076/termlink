# Design

## Mode

Operate. This is product UI: the operator is in the middle of a task, and the interface should disappear into that task. It is not a brand surface. Familiar patterns beat clever ones.

## Principles

**a. Drops first.** The drops list is the first section of the dashboard. Overview figures and charts support the list; they never push it down the page.

**b. One primary action per view.** The global primary action is "New drop". Each drop's primary action is "Copy pull command". Everything else lives in a menu (the three-dot overflow button) or behind a disclosure.

**c. Proximity and spacing before containers.** Group related things with space and alignment before reaching for a border or a box. No card grids. No nested cards. A section has at most one bordered surface.

**d. Say it once.** Do not repeat information. The active mode appears only on its switch. A count appears only where it is being counted.

## Color

Tokens:

| Token | Value | Use |
| --- | --- | --- |
| paper | #FAF9F6 | Page background |
| surface | #FFFFFF | Controls, panels, menus |
| ink | #141413 | Text, primary buttons, focus ring |
| muted | #5C5A54 | Secondary text, captions, meta |
| hairline | #E6E4DD | Borders and rules |

Status colors are for state only, never for decoration:

- Slate #475569: off, or markdown-only (`.md` only).
- Forest #166534: on, or live.
- Amber #92400E: paused, warning, or destructive action.

Secondary text on a colored surface is tinted from that surface's hue, never plain gray.

## Typography

- **Family.** Inter for all UI text. IBM Plex Mono only for codes and slugs, pull commands, filenames, file contents, and numbers in data cells (with tabular numerals). Mono is never used as a decorative "technical" voice, and never for button labels, filters, segmented controls or timestamps in prose.
- **Case.** Sentence case everywhere. No uppercase micro-labels. No eyebrows or kickers above headings. The heading carries its own weight.
- **Scale.** 12, 13, 14, 16, 18, 22 and 28px. Weights 400, 500 and 600 only.

## Shape

- Controls have a 6px radius. Panels have a 10px radius.
- Borders are 1px, in the hairline color.
- No shadows, with one exception: the drawer and the menu overlay carry one soft, offset shadow.

## Buttons

Exactly three variants:

- **Primary.** Ink background, paper text. One per view.
- **Secondary.** Surface background, hairline border.
- **Quiet.** Text only, muted until hover.

Icon-only buttons are 32 by 32 pixels and always carry an accessible label. Destructive actions use the amber tone inside a menu or a confirmation, never as a page-level button.

## Motion

Motion runs between 150 and 250 milliseconds and only conveys state:

- Switch knob: spring.
- Drawer: slide in and out.
- Menu: fade and scale from 0.98 to 1.
- Row layout: animates when the list is filtered or a row is deleted.
- Copy to check: a short morph on the icon and label.
- Chart bars: rise once on first load.
- Numbers: counters animate when their data changes.

There are no staggered page-load sequences. Everything respects `prefers-reduced-motion`.

## Browser surfaces

Parts the browser draws must also carry the design:

- Selection uses ink text on a light forest tint.
- The caret is ink.
- Focus rings are 2px ink with a 2px offset.
- Scrollbars are thin and quiet.

## Layout

- A sticky top bar, 56px tall, holds the wordmark, two compact switches and sign out.
- The main column is at most 1080px wide.
- Sections run in this order: "Drops", then "Activity". Sections are separated by 48px of space and one hairline rule.
- Responsive overrides live after the base rules they override; a test enforces this.

## Mobile

At 360px and above:

- The two switches move to a second row in the top bar.
- Drop rows stack vertically.
- Menus stay within the viewport.
