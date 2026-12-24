# Sahsih website

One-page site for Sahsih, a hangover jelly stick. Pick a flavour and the whole
page changes with it: colours, pack, copy and floating jelly.

`index.html` is the finished site. It is a single self-contained file (fonts,
images, styles and script are all inside it), so it opens by double-clicking and
can be uploaded to any host as is.

## Changing something

Edit the files in `src/`, then run `python3 build.py` to rebuild `index.html`.
Don't edit `index.html` directly, because the next build overwrites it.

| File | What's in it |
| --- | --- |
| `src/main.js` | Prices, email and checkout link (`CONFIG`), flavours (`FLAVOURS`), all behaviour |
| `src/page.html` | Page structure and copy |
| `src/style.css` | Styles. Each flavour is one block of colour tokens at the top |
| `src/img/` | Cut-out packs, box photos, jelly drops, logo letters |
| `src/fonts/`, `src/icons/` | Anton, Playfair Display and Archivo (all OFL); Phosphor icons (MIT) |

## Before launch

- **Checkout.** There is no payment step yet. The cart opens an email to
  `CONFIG.email` with the order filled in. Paste a checkout link into
  `CONFIG.checkoutUrl` to replace it. That link opens as is; it does not receive
  the cart contents.
- **Claims.** The copy describes a dietary supplement, and the ingredient panel is
  marked as provisional. Get the claims reviewed.
- **Reviews.** The three quotes came from the previous version of the site. Make
  sure they are real customers before publishing.

## Deploying

Any static host works. On Netlify, Vercel or Cloudflare Pages use no build command
and publish directory `.` (a `netlify.toml` is included).

The images, `main.js`, `site.css`, `fonts.css` and `sahsih-site.zip` in the root
belong to the previous version and are not used by `index.html`.
