# Game Picker

Pulls one game off your shelf so you can stop choosing and start playing.

- `index.html`, `style.css`, `app.js`: the app. No build step.
- `sw.js`: lets it open offline. Raise `?v=` in `index.html` and `sw.js`, and the `CACHE` name, when releasing.
- `steam/fetch.mjs`: gets Steam playtime and achievements. `.github/workflows/steam.yml` runs it every half hour and saves the result, publicly, to the `data` branch. Needs the secrets `STEAM_KEY` and `STEAM_ID`.
- `worker/worker.js`: optional Cloudflare Worker, if you want live figures instead.

Never commit your Steam API key. Fonts: Anton and Fira Sans, SIL Open Font License.
