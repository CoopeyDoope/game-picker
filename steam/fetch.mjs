// Saves your Steam library, playtime and achievements to a file. Run by .github/workflows/steam.yml
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const out = process.argv[2];
const key = (process.env.STEAM_KEY || '').trim(), id = (process.env.STEAM_ID || '').trim();
const API = process.env.STEAM_API || 'https://api.steampowered.com/';

// Timed runs only warn, so a Steam wobble does not email you every half hour
function stop(message) {
  const timed = process.env.GITHUB_EVENT_NAME === 'schedule';
  console.log(`::${timed ? 'warning' : 'error'}::${message}`);
  process.exit(timed ? 0 : 1);
}
const call = (path, params) => fetch(API + path + '?' + new URLSearchParams({ key, steamid: id, format: 'json', ...params }),
  { signal: AbortSignal.timeout(20000) });

if (!key || !id) stop('Add STEAM_KEY and STEAM_ID as repository secrets first.');
if (!/^\d{17}$/.test(id)) stop('STEAM_ID should be your 17-digit Steam ID.');

let owned;
try {
  const res = await call('IPlayerService/GetOwnedGames/v1/', { include_appinfo: '1', include_played_free_games: '1' });
  if (res.status === 401 || res.status === 403) stop('Steam refused the key. Check STEAM_KEY.');
  if (!res.ok) stop(`Steam answered with error ${res.status}. Try again later.`);
  owned = (await res.json()).response?.games || [];
} catch { stop('Could not reach Steam. Try again later.'); }
if (!owned.length) stop('Steam sent no games. Set Game details to Public in your Steam privacy settings, and check STEAM_ID.');

const games = owned
  .map(g => ({ name: g.name, minutes: g.playtime_forever, appid: g.appid, last: g.rtime_last_played || 0 }))
  .sort((a, b) => b.last - a.last || b.minutes - a.minutes);

// Achievements need one request per game, so keep to the 60 played most recently
for (const g of games.filter(g => g.minutes).slice(0, 60)) {
  try {
    const all = (await (await call('ISteamUserStats/GetPlayerAchievements/v1/', { appid: g.appid })).json()).playerstats?.achievements || [];
    if (all.length) g.ach = { done: all.filter(a => a.achieved).length, total: all.length };
  } catch { /* some games have none */ }
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ updated: Date.now(), games }));
console.log(`Saved ${games.length} games.`);
