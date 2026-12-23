# Game Picker

Pulls one game off your shelf so you can stop choosing and start playing.

- `index.html`, `style.css`, `app.js`: the app. No build step.
- `sw.js`: lets it open offline. Raise `?v=` in `index.html` and `sw.js`, and the `CACHE` name, when releasing.
- `worker/worker.js`: optional Cloudflare Worker for Steam playtime, covers and achievements.

Never commit your Steam API key. Fonts: Anton and Fira Sans, SIL Open Font License.
