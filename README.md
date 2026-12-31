# Mustafa Waheed: portfolio

My portfolio: maps, games and apps you can open, and a live demo of my Roman Urdu parser.

![The opening of the page: my name and portrait](assets/share.jpg)

Plain HTML, CSS and JavaScript. There is no framework and no build step, so any static host can serve the folder as it is.

## What is on the page

| Section | What it does |
|---|---|
| Work | PakkaPata, Hivewreck and Tracker with their ads, then SarakNama, RoadScan and BixiBud |
| Say it the way you talk | Type a plan or a price in Roman Urdu and see what my parser understands |
| More projects | Five smaller projects with links to the code |
| About | Experience, education, certificates and tools |
| Agency | VELOQ, my web agency |
| Contact | Email, LinkedIn, GitHub, and a form that opens an email with the message filled in |

## Run it

```bash
npx serve .      # or: python -m http.server
npm test         # needs Node 20 or newer
```

Opening `index.html` by double-clicking will not work, because browsers block JavaScript modules on `file://` pages.

## Structure

```
index.html          all the text and links
style.css           colours and type at the top, then one block per section
js/
  parser.js         JavaScript port of Roman Urdu Parser 0.1.0
  describe.js       turns the parser's answer into the rows on the page
  main.js           demo, ads, menu and contact form
assets/             photo, posters, clips, ads, resume and fonts
tests/              run with npm test
```

## How to change things

- **Text or links:** edit `index.html`.
- **Colours:** change the values under `:root` in `style.css`.
- **Resume:** replace `assets/Mustafa_Waheed_Resume.pdf` and keep the name.
- **A new poster:** copy an `<article>` in the Work section and add `name.webp`, `name-clip.mp4` (short and silent) and `name-ad.mp4` (with sound) to `assets`. Use the same `name` in `data-film`.

## Tests

`tests/parser.test.js` runs 130 test sentences taken from the [Kotlin library's own tests](https://github.com/mustafa007-1/roman-urdu-parser), so the demo gives the same answers as the library. `tests/site.test.js` checks that every file and page link exists.

## Accessibility

Works with a keyboard, has a skip link and text alternatives, and does not move for people who ask their device for less motion. The silent clips do not load in data-saver mode.

## Licence

© 2026 Mustafa Waheed. All rights reserved, except the parser port (MIT) and the fonts (OFL). See [LICENSE](LICENSE).
