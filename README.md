# The Content Edit: portfolio site

Static site (HTML + CSS + a little JS). No build step, free to host anywhere
(Cloudflare Pages, Netlify, GitHub Pages).

## Adding videos and photos
Drop files into `videos/` and `images/` using the names in `index.html`
(e.g. `videos/top-reel.mp4`, `images/paige.jpg`). A slot whose file is missing
shows a styled placeholder, so the site always looks finished.

## Preview locally
    python3 -m http.server 8090   # then open http://localhost:8090
