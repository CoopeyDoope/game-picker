// Cloudflare Worker: passes your Steam playtime to the app without exposing the API key.
// Add two secrets in Cloudflare: STEAM_KEY and STEAM_ID (your 17-digit SteamID64).
const ORIGIN = 'https://coopeydoope.github.io';

export default {
  async fetch(request, env) {
    const headers = { 'Access-Control-Allow-Origin': ORIGIN, 'Cache-Control': 'no-store' };
    const url = new URL('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/');
    url.search = new URLSearchParams({
      key: env.STEAM_KEY, steamid: env.STEAM_ID,
      include_appinfo: '1', include_played_free_games: '1', format: 'json'
    });
    const res = await fetch(url);
    if (!res.ok) return new Response('Steam error', { status: 502, headers });
    const data = await res.json();
    const games = (data.response.games || []).map(g => ({ name: g.name, minutes: g.playtime_forever }));
    return Response.json(games, { headers });
  }
};
