# ENDPOINT

A search engine for the end of the internet.

ENDPOINT is a start page for [Kiwix](https://kiwix.org). It gives your `kiwix-serve` one clean, dark search box for all your offline libraries: Wikipedia, guides, manuals, Q&A.

**One HTML file. No changes to Kiwix. No internet needed.**

The story behind it: [ENDPOINT: A Search Engine for the End of the Internet](https://itechie.eu/blog/endpoint.html)

![Start page](screenshots/start.png)

## Install

Already running `kiwix-serve`? Two steps.

**1. Get the file** ([or download it here](endpoint.html))

```
curl -LO https://raw.githubusercontent.com/Curkovic/ENDPOINT/main/endpoint.html
```

**2. Start Kiwix with one extra option**

```
kiwix-serve --port 8080 --customIndex endpoint.html /path/to/your/*.zim
```

Open `http://your-server:8080` and you have the same look as in the pictures. Fonts and icons are inside the file, there is nothing else to install.

No Kiwix yet? Get [kiwix-tools](https://download.kiwix.org/release/kiwix-tools/) and a few libraries from [library.kiwix.org](https://library.kiwix.org). They run on any small computer.

If you change `endpoint.html`, restart `kiwix-serve`.

## What it does

![Search](screenshots/search.png)

- **Results as you type**, from all libraries in one list. The list never jumps around: late answers join at the bottom
- **Dark articles**, also for libraries that have no dark mode, formulas and drawings included
- **Search in one library**: pick it from the list at the bottom, or type its name
- **Search inside the articles** when no title fits
- **Another language?** Results from it get a small mark, like `HR`
- **A random line** from your own libraries under the search box, different every time
- Works on phones, and remembers nothing about you

![Article](screenshots/article.png)

## Keys

| Key | |
|---|---|
| `Enter` | open the first result, or search inside the articles when there is none |
| `↑` `↓` | choose another result |
| `Shift` + `Enter` | always search inside the articles |
| `Backspace` in an empty box | leave the chosen library |
| `Esc` | close the results |

## Good to know

- Tested with kiwix-tools 4.0.0, in Chrome.
- Big libraries on a spinning disk are slow the first time you search. A moving line in the search box shows it is working. After that it is fast.
- There is no login. Anyone who can reach the address can read your libraries, same as with Kiwix itself.

## Make it yours

Everything is in `src/`: `style.css` for the colours, `icons.json` for the icons, `page.html` for the name. Then run `python3 build.py` and you have a new `endpoint.html`. An icon belongs to every library whose file name starts with its key.

## Thanks

To [Kiwix](https://kiwix.org) and [openZIM](https://openzim.org), who do the hard part. ENDPOINT is not made by them.

Fonts: Megrim and Fira Code, both under the SIL Open Font License, see `fonts/`. The article in the screenshots is from Wikipedia, CC BY-SA 4.0.

## License

[MIT](LICENSE)
