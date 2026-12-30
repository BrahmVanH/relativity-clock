# Changelog

## 1.0.0 (December 29, 2026)

Rewritten by hand by Brahm Van Houzen, using Jacob Reed's 0.5.2 as the spec for
how it looks and behaves.

### Kept

- Every feature of 0.5.2: the clock, the age slider, both settings rows, quotes,
  personalize with life events and repeating days, findings, light and dark
  mode, and pause.
- The layout, checked side by side against 0.5.2.
- The same files with the same jobs (`index.html`, `style.css`, `script.js`),
  still with no build step.

### Changed

- Light grey text, both credit lines and the first finding's text are a little
  darker, to meet the WCAG AA contrast guideline for small text (approved by
  Jacob).
- Added a footer credit, "Coding by Brahm Van Houzen", and a `humans.txt` with
  the credits.
- Corrected preview image, and the script now loads in the page head with
  `defer`, so it downloads alongside the page.
- Removed email obfuscation, modern spam filters generally catch all of this.

### Fixed

- Older iPhones and iPads (Safari before 17.5) showed the clock as a blank
  circle with missing lines, because they don't understand the newer
  `light-dark()` color function. Plain fallback colors now cover them.
- The footer credit lines up correctly on older iPhones.
- Browsers kept old copies of `script.js` and `style.css` for up to a week after
  an update. The page now asks for them by version number, so an update reaches
  everyone right away.
- Less work per frame while the clock runs, which makes it smoother on phones.
