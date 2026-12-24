#!/usr/bin/env python3
"""Puts src/ and fonts/ together into one file: endpoint.html. Only needed when you change something."""
import base64, json, os
D = os.path.dirname(os.path.abspath(__file__)) + "/"
rd = lambda f: open(D + f, encoding="utf-8").read()
font = lambda f: "data:font/woff2;base64," + base64.b64encode(open(D + "fonts/" + f, "rb").read()).decode()
face = lambda name, f, weight, chars: '@font-face{font-family:"%s";font-weight:%d;font-display:swap;src:url(%s) format("woff2");unicode-range:%s}\n' % (name, weight, font(f), chars)
LATIN, EXT = "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122", "U+0100-02BA,U+1E00-1E9F"
fonts = face("Megrim", "megrim.woff2", 400, "U+0000-00FF") + "".join(face("Fira Code", "fira-code-%s-%d-normal.woff2" % (s, w), w, c) for w in (400, 500) for s, c in (("latin", LATIN), ("latin-ext", EXT)))
page = rd("src/page.html").replace("/*STYLE*/", rd("src/style.css").replace("/*FONTS*/", fonts)).replace("/*SCRIPT*/", rd("src/app.js").replace("/*ICONS*/{}", json.dumps(json.loads(rd("src/icons.json")), ensure_ascii=False)))
assert "{{" not in page, "kiwix-serve would read {{ as a template"
open(D + "endpoint.html", "w", encoding="utf-8").write(page)
print("endpoint.html,", len(page) // 1024, "KB")
