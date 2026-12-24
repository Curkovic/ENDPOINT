# For AI agents

ENDPOINT is a start page for `kiwix-serve`: one self-contained HTML file, no dependencies, no build tools except Python 3.

## If the user wants to install it

1. Find out how `kiwix-serve` is started on this machine (service file, script, container). Don't start a second one next to it.
2. Put `endpoint.html` where that process can read it.
3. Add `--customIndex /full/path/to/endpoint.html` to the existing command and restart it. Change nothing else.
4. Check: the start page contains `<title>ENDPOINT</title>`, and `/catalog/v2/entries?count=-1` lists the libraries.

To undo: remove the option and restart. The `.zim` files are never touched.

## If the user wants to change it

| File | What |
|---|---|
| `src/style.css` | the look; colours are the variables in `:root` |
| `src/icons.json` | one SVG path per library; the key is the beginning of the `.zim` file name, `*` is the fallback |
| `src/page.html` | the HTML, the name, the browser icon |
| `src/app.js` | everything that moves |
| `build.py` | puts `src/` and `fonts/` into `endpoint.html` |

Never edit `endpoint.html` by hand. Change `src/`, run `python3 build.py`, restart `kiwix-serve` (it reads the file only at start), and commit both.

The colours inside articles are a separate list, `DARK` in `src/app.js`, because articles are pages of their own.

## Rules

- **Everything stays in one file and works offline.** No CDN, no web fonts, no analytics, no request to anything but the same `kiwix-serve`.
- **No `{{` in the output.** `kiwix-serve` treats the page as a template. `build.py` stops if it finds one.
- **The result list never jumps.** After the first draw, rows keep their place and late answers only join at the bottom (`List` in `app.js`).
- **Be gentle with `kiwix-serve`.** At most three full-text searches at once, and no title search for one or two letters while typing: on big libraries they are the slowest question there is.
- **Text from libraries is untrusted.** Use `textContent`, never `innerHTML`, for anything that comes from a catalog, a title or an article.
- Plain JavaScript that runs in current Safari, Chrome and Firefox. No framework.

## What the page asks for

`/catalog/v2/entries?count=-1` libraries · `/suggest?content=ID&term=…` titles · `HEAD /content/ID/Title` is there a plain Wikipedia article (it goes first) · `/search?format=xml&content=ID&pattern=…` inside articles · `/random?content=ID` the line on the start page · `/content/ID/…` articles, shown in an iframe

## Check before you finish

Run `kiwix-serve` with at least two libraries and try: typing a word, `Enter`, `↑` `↓`, a word that is in no title, a library from the list at the bottom, the browser's back button, and a phone-sized window. An article must never flash white.
