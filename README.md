# Relativity Clock

**Version 0.5.2** (December 27, 2026)

A visual representation of why a year feels faster than it did when you were a
kid.

The circle is a whole life so far. The hand moves by _time passed ÷ life so
far_, so the same second turns it less and less as the life grows.

Concept and design by Jacob Reed. Code written with Claude, Anthropic's AI
model.

## Files

| File         | What it holds                                                                  |
| ------------ | ------------------------------------------------------------------------------ |
| `index.html` | Page structure and fixed text, including the sentences in the findings section |
| `style.css`  | All styling. Colors are variables at the top                                   |
| `script.js`  | All behavior. Content to edit (findings, event colors, quotes) is near the top |

Plain HTML, CSS and JavaScript. There is no build step, framework, library or
server code, and the page loads nothing from other sites.

## Run and deploy

Open `index.html` in a browser, or serve the folder with
`python3 -m http.server`.

To deploy, upload `index.html`, `style.css`, `script.js` and
`RelativityClock-PreviewImage.jpg` to the same folder. The page works from any
folder, but the link preview tags name the current address.

## How it works

- **Time is measured in days.** An average year is 365.2425 days and a month is
  a twelfth of that. Calendar dates are converted by `ageAt()`, so birthdays
  land exactly on whole years.
- **State** is one object, `state`. `currentAge()` is `state.age` plus the
  seconds run since it was set, times the chosen speed.
- **`frame()`** runs on every screen refresh. It moves the hand and redraws the
  wedges. Captions update once per second in `updateCaptions()`.
- **Wedges** are SVG paths from `wedgePath(from, to, radius)`, in turns
  clockwise from twelve o'clock. The circle's radius is 100 units.
- **The green slice** is one unit of time, starting at the top. It fades to grey
  by age 100 (`updateAccent()`).
- **Life events** run from their start to their end. When events overlap,
  `assignRadii()` keeps the longest at full radius and steps the shorter ones
  in.
- **Repeating days** are drawn as one thin ray per year.
- **Findings** jump to an age, pause the clock and show the stretch of time
  leading up to that age.

## Common changes

| To change                       | Edit                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Quotes                          | `QUOTES` in `script.js`. An optional third item links the author's name to a source                                                   |
| A finding                       | `FINDINGS` in `script.js` **and** its sentence in `index.html`. A link's `data-f="1b"` means finding 1 (counting from 0), second side |
| Colors of the finding pairs     | the `[data-f^='0']` to `[data-f^='4']` lines in `style.css`                                                                           |
| Starting colors for events      | `EVENT_COLORS` in `script.js`                                                                                                         |
| End of the age bar              | `LIFE_EXPECTANCY` in `script.js`, plus `max` (in months) and the number and note in `index.html`                                      |
| Overlap step (3% of the radius) | the `3` in `assignRadii()`                                                                                                            |
| Hand length                     | `#hand-outside` in `index.html`                                                                                                       |
| Green and grey                  | `ACCENT_YOUNG` and `ACCENT_OLD` in `script.js`                                                                                        |
| Email address                   | `fillEmailAddress()` in `script.js`. It is assembled there to avoid spam harvesters                                                   |

## Good to know

- **Browsers:** needs one from roughly 2024 or later, mainly for the CSS
  `light-dark()` function.
- **Testing so far** was in Chromium at phone, tablet and desktop widths.
  Safari, Firefox and real phones still need a check, especially dragging the
  age slider and the date and color fields.
- **Unverified figure:** the page says 73.66 years for global life expectancy.
  Confirm it against the linked Macrotrends page.
- **Nothing personal is stored.** Birth dates and events are lost on reload.
  Only the light or dark choice is saved, in `localStorage` under `clock-theme`.
- **The inline script in `index.html`** has to stay in the `<head>`. It applies
  the saved theme before the page draws.
- **Link preview image:** `RelativityClock-PreviewImage.jpg` belongs in this
  folder. The preview tags in `index.html` use full web addresses, so update
  them if the site moves.
- **Accessibility:** works by keyboard, and `prefers-reduced-motion` slows
  updates to once a second. The colored finding links on white are about 3:1
  contrast, below the usual 4.5:1 guideline.

## Change log

Small fixes raise the last number, new features the middle one. When you release
a version, update it here, at the top of this file, and in the first lines of
`index.html`, `style.css` and `script.js`.

| Version | Date               | What changed                                                                                                                                            |
| ------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.5.2   | Dec 27, 2026       | "Fruit flies" quote credited to "Anonymous?" with a link to its history. Preview image for shared links. Each pair of findings has its own sorbet color |
| 0.5.1   | Dec 26, 2026       | Code split into three files with readable names and this README                                                                                         |
| 0.5.0   | Dec 24 to 26, 2026 | Light and dark toggle, click to pause, findings section, date entry fixes                                                                               |
| 0.4.0   | Dec 24, 2026       | Personalize section with life events and repeating days                                                                                                 |
| 0.3.0   | Dec 23, 2026       | Title, byline, quotes and the life expectancy note                                                                                                      |
| 0.2.0   | Dec 23, 2026       | The hand slows and the slice thins as the life grows                                                                                                    |
| 0.1.0   | Dec 23, 2026       | First circle, hand, age slider and unit controls                                                                                                        |
