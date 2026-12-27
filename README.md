# Relativity Clock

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

To deploy, upload `index.html`, `style.css` and `script.js` to the same folder.
Paths are relative, so any folder works.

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
| Quotes                          | `QUOTES` in `script.js`                                                                                                               |
| A finding                       | `FINDINGS` in `script.js` **and** its sentence in `index.html`. A link's `data-f="1b"` means finding 1 (counting from 0), second side |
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
- **Link previews have no image.** Add an `og:image` tag with a full URL if you
  want one.
- **Accessibility:** works by keyboard, and `prefers-reduced-motion` slows
  updates to once a second. The raspberry finding links on white are about 3:1
  contrast, below the usual 4.5:1 guideline.
