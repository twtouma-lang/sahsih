# Sahsih website

One-page site for Sahsih jelly sticks. There are three lines, each in the same
five flavours:

- **Sahsih Night** for hangovers
- **Sahsih Run** for runners
- **Sahsih Hydrate**, full of electrolytes

Pick a line or a flavour and the whole page changes with it: colours, pack, stick
and copy. Every shape and movement follows the 12.5 degree lean of the logo.

`index.html` is the finished site. It is a single self-contained file (fonts,
images, styles and script are all inside it), so it opens by double-clicking and
can be uploaded to any host as is.

## Changing something

Edit the files in `src/`, then run `python3 build.py` to rebuild `index.html`.
Don't edit `index.html` directly, because the next build overwrites it.

| File | What's in it |
| --- | --- |
| `src/main.js` | Prices, email and checkout link (`CONFIG`), lines and their copy (`LINES`), flavours (`FLAVOURS`), all behaviour |
| `src/page.html` | Page structure and copy |
| `src/style.css` | Styles. Each flavour and each line is one block of colour tokens at the top |
| `src/art/words.json` | The logo, line names and flavour names as vector paths |
| `src/art/*.webp` | One-colour fruit prints, `<flavour>-<line>.webp` for boxes and `<flavour>-stick.webp` for sticks, plus the foil shading |
| `src/fonts/`, `src/icons/` | Anton, Archivo and JetBrains Mono (all OFL); Phosphor icons (MIT) |

The packs are drawn by the page from the print, the lettering and two inks, so a
new colour or line name shows up on the box, the stick and the cart at once. Every
box is open at the top with its ten sticks standing inside (`BOX` and `SLOTS` in
`main.js`).

## Before launch

- **Checkout.** There is no payment step yet. The cart opens an email to
  `CONFIG.email` with the order filled in. Paste a checkout link into
  `CONFIG.checkoutUrl` to replace it. That link opens as is; it does not receive
  the cart contents.
- **Claims and ingredients.** The copy describes a dietary supplement, and the page
  says the full ingredients and allergen statement are still to be confirmed. Run
  lists no ingredients and Hydrate gives no electrolyte amounts, because none were
  supplied. Add them in `LINES`, and get the claims reviewed.
- **Prices and format.** Run and Hydrate use the same price, 15 g stick, box of 10
  and five flavours as Night. Change `CONFIG` or `LINES` if they differ.
- **Reviews.** The three quotes came from the previous version of the site. Make
  sure they are real customers before publishing.

## Deploying

Any static host works. On Netlify, Vercel or Cloudflare Pages use no build command
and publish directory `.` (a `netlify.toml` is included).

The images, `main.js`, `site.css`, `fonts.css` and `sahsih-site.zip` in the root
belong to the previous version and are not used by `index.html`.
