# Technical Debt

## CSS architecture: mobile-first refactor

Status: planned, optional.

The current `style.css` is organized by full breakpoint rewrites:

- base styles for header and hero
- `@media (min-width: 1280px)` for desktop sections and footer
- `@media (max-width: 1279px)` tablet reset
- `@media (min-width: 768px) and (max-width: 1279px)` for tablet
- `@media (max-width: 767px)` for mobile
- `@media (min-width: 375px) and (max-width: 767px)` for mobile padding overrides

This creates a lot of duplicated component styles for `.case-card`, `.job-card`, `.skill-card`, `.contact-right`, and related blocks.

Recommended future refactor:

- Move mobile styles to the base layer.
- Add tablet overrides in `@media (min-width: 768px)`.
- Add desktop overrides in `@media (min-width: 1280px)`.
- Keep shared component styles outside breakpoint-specific blocks.
- Preserve the current visual output with screenshot checks for mobile, tablet, and desktop.

Risk: high visual-regression risk. Do this as a separate branch/task after layout stabilization, not together with Figma section implementation.

## Backlog: SEO and metadata

Status: planned.

Prerequisites before implementation:

- Confirm the production canonical domain URL.
- Prepare Open Graph preview image (`og:image`, e.g. 1200×630) in `assets/images/`.

Tasks across all pages (`index.html`, `works.html`, `cpro.html`, `optima.html`):

- Add `og:type`, `og:title`, `og:description`, `og:url`, `og:image` and `twitter:card` meta tags (required for clean link previews in Telegram and other messengers).
- Add `<link rel="canonical" ...>` and `<meta name="theme-color" ...>`.
- Add `robots.txt` and `sitemap.xml` at the site root.

## CSS workaround: `.kpi-section` horizontal scroll shadow unclipping

Status: active workaround.

Where: `style.css` — `.optima-page .kpi-section, .flores-page .kpi-section` inside `@media (min-width: 768px) and (max-width: 1279px)` and `@media (max-width: 767px)`.

Why: In Figma, `kpi-section` has clipping disabled, so `.kpi-card`'s drop shadow (`4px 4px 12px 0px #160c04`) renders freely into the 40px gap below the row while the frame height stays exact (`259px` tablet, `239px` mobile Flores, `215px` mobile Optima). In CSS, `overflow-x: auto` forces vertical clipping too (you cannot pair `overflow-x: auto` with `overflow-y: visible`), which cuts off the bottom shadow.

Workaround applied:

```css
padding-bottom: 16px;
margin-bottom: -16px;
```

- `padding-bottom: 16px` gives the full vertical shadow (`4px` offset + `12px` blur) space to render inside the scroll container without clipping.
- `margin-bottom: -16px` cancels the extra box height in document flow so the vertical spacing to the next chapter matches Figma (`40px`).

Caveat for audits: `element.getBoundingClientRect().height` on `.kpi-section` itself will report `+16px` taller than the Figma frame height on `800px` and `360px` viewports. Measure the visible `.kpi-card` height and the `y`-position / spacing to the next section instead.

Note: If card shadows or vertical spacing under `.kpi-section` ever change, update both `padding-bottom` and the matching negative `margin-bottom` together (or drop the workaround if the horizontal scroller or outer shadow is removed).
