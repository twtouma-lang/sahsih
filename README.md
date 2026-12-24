# Sahsih website

One-page site for Sahsih jelly sticks. There are three lines, each in the same
five flavours:

- **Sahsih Night** for hangovers
- **Sahsih Run** for runners
- **Sahsih Hydrate**, full of electrolytes

Every few seconds the page moves on to the next flavour by itself, and all the
colours, the pack and the stick change with it. Visitors can still pick a line or a
flavour, and the one they pick stays while they are at the top of the page. A pause
button sits next to the flavours. In the first screen a change is one leaning edge that
sweeps across the page (`sweep` in `main.js`); further down the colours melt over
(`melt`). Browsers without view transitions melt everywhere. Every shape and movement follows the 12.5 degree lean of the logo.

`index.html` is the finished site. It is a single self-contained file (fonts,
images, styles and script are all inside it), so it opens by double-clicking and
can be uploaded to any host as is.

## Changing something

Edit the files in `src/`, then run `python3 build.py` to rebuild `index.html`.
Don't edit `index.html` directly, because the next build overwrites it.

| File | What's in it |
| --- | --- |
| `src/main.js` | Prices, email, checkout link and the seconds between colours (`CONFIG`, `changeEvery`), lines and their copy (`LINES`), flavours (`FLAVOURS`), all behaviour |
| `src/page.html` | Page structure and copy |
| `src/style.css` | Styles. Each flavour and each line is one block of colour tokens at the top |
| `src/art/words.json` | The logo, line names and flavour names as vector paths |
| `src/art/*.webp` | One-colour fruit prints: `<flavour>-night.webp` for Night and Run boxes, `<flavour>-hydrate.webp` with water drops, `<flavour>-stick.webp` for sticks, plus the foil shading. The builds skip the older `<flavour>-run.webp` files |
| `src/squeeze/*.webp` | The tear and squeeze as 48 rendered 3D frames, in grey. The page prints and colours them for each product |
| `src/fonts/`, `src/icons/` | Anton, Archivo and JetBrains Mono (all OFL); Phosphor icons (MIT) |

The packs are drawn by the page from the print, the lettering and two inks, so a
new colour or line name shows up on the box, the stick and the cart at once. Every box
is open at the top with its ten sticks standing inside (`BOX` and `SLOTS` in
`main.js`). The big box in the first screen is one canvas: `press` prints its sides and
`drawBox` puts them in perspective, so it looks the same in every browser. Safari flattens
a box made of CSS 3D sides during the colour sweep and shows its back, mirrored. Change the
layout of the print both there and in `box`.

## Shopify theme

`python3 build_shopify.py` builds the theme from the same source and writes two files:

- `sahsih-shopify-theme.zip`: Online Store > Themes > Add theme > Upload zip file
- `sahsih-products.csv`: Products > Import. Three products (`sahsih-night`, `sahsih-run`,
  `sahsih-hydrate`), each with the variants Berry, Mango, Pineapple, Watermelon, Citrus and
  Full Set. The theme finds them by these names. Weights are the jelly only, so add the
  packaging before setting shipping rates by weight.

`sahsih-product-photos.zip` has one picture per variant, for the checkout and for search results.

| File | What's in it |
| --- | --- |
| `shopify/theme/` | Layout, sections, snippets, templates and texts |
| `shopify/theme.src.js` | Cart, products and theme editor support. The `@use` lines are filled with the `@shared` blocks of `src/main.js` |
| `shopify/theme.extra.css` | Styles for the pages the one-page site doesn't have |

Copy, links, menu, colours on opening and the speed of the colour change are settings in the
theme editor. The reviews section is hidden until real reviews are filled in.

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
