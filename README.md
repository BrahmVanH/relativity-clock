# Relativity Clock

**Version 1.0.0** (December 29, 2026)

A visual representation of why a year feels faster than it did when you were a
kid.

The circle is a whole life so far. The hand moves by time passed divided by life
so far, so the same second turns it less and less as the life grows.

Concept and design by Jacob Reed. Code written by hand by Brahm Van Houzen, from
Jacob's 0.5.2 prototype.

## Files

- `index.html`: the page.
- `style.css`: all the styles, including light and dark mode.
- `script.js`: everything that moves. The quotes and the findings are near the
  top, under "Editable Content".
- `humans.txt`: the credits.
- `RelativityClock-PreviewImage.jpg`: the image shown when someone shares the
  link.

There is no build step. The page works as plain files on any web host.

## Putting it online

Upload all five files to the same folder on your server, replacing the old ones.

When you change `style.css` or `script.js`, open `index.html` and bump the
number at the end of their addresses (`?v=1.0.1` to `?v=1.0.2`). Your server
tells browsers to keep those two files for a week, and the number is what makes
them fetch the new ones.

After changing the preview image, paste the page address into the Facebook
Sharing Debugger (developers.facebook.com/tools/debug) and press "Scrape Again",
so shared links show the new image.

## Changing the words

- **Quotes:** in `script.js`, under `QUOTES`. Each quote is the text, the
  author, and an optional link for the author's name.
- **Findings:** the sentences are in `index.html`, inside the findings panel.
  The ages and lengths each link compares are in `script.js`, under `FINDINGS`.
- **Average lifespan:** `LIFE_EXPECTANCY` near the top of `script.js` (73), and
  the note next to the slider in `index.html`.
- **Colors:** at the top of `style.css`. Each color has a light and a dark
  value. If you change one, also change it in the block that starts with
  `@supports not`, near the bottom, which older iPhones and iPads use.

## Privacy

The page sets no cookies and stores nothing you type. Only your light or dark
choice is saved, in your own browser.
