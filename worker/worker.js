// Cloudflare Worker: passes your Steam library to the app without exposing the API key.
// Add two secrets in Cloudflare: STEAM_KEY and STEAM_ID (your 17-digit SteamID64).
const ORIGIN = 'https://coopeydoope.github.io';
const API = 'https://api.steampowered.com/';

export default {
  async fetch(request, env) {
    const headers = { 'Access-Control-Allow-Origin': ORIGIN, 'Cache-Control': 'no-store' };
    const call = (path, params) =>
      fetch(API + path + '?' + new URLSearchParams({ key: env.STEAM_KEY, steamid: env.STEAM_ID, format: 'json', ...params }));

    // ?achievements=APPID gives the unlocked and total counts for one game
    const app = new URL(request.url).searchParams.get('achievements');
    if (app !== null) {
      if (!/^\d+$/.test(app)) return new Response('Bad app id', { status: 400, headers });
      const res = await call('ISteamUserStats/GetPlayerAchievements/v1/', { appid: app });
      const data = await res.json().catch(() => ({}));
      const all = data.playerstats?.achievements || [];
      return Response.json({ done: all.filter(a => a.achieved).length, total: all.length }, { headers });
    }

    const res = await call('IPlayerService/GetOwnedGames/v1/', { include_appinfo: '1', include_played_free_games: '1' });
    if (!res.ok) return new Response('Steam error', { status: 502, headers });
    const data = await res.json();
    const games = (data.response?.games || []).map(g => ({
      name: g.name, minutes: g.playtime_forever, appid: g.appid, last: g.rtime_last_played || 0
    }));
    return Response.json(games, { headers });
  }
};
