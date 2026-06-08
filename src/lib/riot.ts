const RIOT_API_KEY = import.meta.env.VITE_RIOT_API_KEY as string;

export type RiotRegion = 'tr' | 'euw' | 'eune' | 'na' | 'kr' | 'br';

const REGION_HOSTS: Record<RiotRegion, string> = {
  tr: 'tr1.api.riotgames.com',
  euw: 'euw1.api.riotgames.com',
  eune: 'eun1.api.riotgames.com',
  na: 'na1.api.riotgames.com',
  kr: 'kr.api.riotgames.com',
  br: 'br1.api.riotgames.com',
};

const ASIA_REGIONS: RiotRegion[] = ['kr'];
const EUROPE_REGIONS: RiotRegion[] = ['euw', 'eune', 'tr'];

function getRegionalHost(region: RiotRegion): string {
  if (ASIA_REGIONS.includes(region)) return 'asia.api.riotgames.com';
  if (EUROPE_REGIONS.includes(region)) return 'europe.api.riotgames.com';
  return 'americas.api.riotgames.com';
}

async function riotFetch(url: string) {
  const res = await fetch(url, {
    headers: { 'X-Riot-Token': RIOT_API_KEY },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Riot API error ${res.status}: ${body}`);
  }
  return res.json();
}

export async function getAccountByRiotId(gameName: string, tagLine: string, region: RiotRegion) {
  const host = getRegionalHost(region);
  return riotFetch(`https://${host}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}?api_key=${RIOT_API_KEY}`);
}

export async function getSummonerByPuuid(puuid: string, region: RiotRegion) {
  const host = REGION_HOSTS[region];
  return riotFetch(`https://${host}/lol/summoner/v4/summoners/by-puuid/${puuid}?api_key=${RIOT_API_KEY}`);
}

export async function getMatchIds(puuid: string, region: RiotRegion, count = 10) {
  const host = getRegionalHost(region);
  return riotFetch(`https://${host}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}&api_key=${RIOT_API_KEY}`);
}

export async function getMatch(matchId: string, region: RiotRegion) {
  const host = getRegionalHost(region);
  return riotFetch(`https://${host}/lol/match/v5/matches/${matchId}?api_key=${RIOT_API_KEY}`);
}

export async function getMatchTimeline(matchId: string, region: RiotRegion) {
  const host = getRegionalHost(region);
  return riotFetch(`https://${host}/lol/match/v5/matches/${matchId}/timeline?api_key=${RIOT_API_KEY}`);
}

export async function getLeagueEntries(summonerId: string, region: RiotRegion) {
  const host = REGION_HOSTS[region];
  return riotFetch(`https://${host}/lol/league/v4/entries/by-summoner/${summonerId}?api_key=${RIOT_API_KEY}`);
}

export const REGION_LABELS: Record<RiotRegion, string> = {
  tr: 'Turkey (TR)',
  euw: 'EU West (EUW)',
  eune: 'EU Nordic (EUNE)',
  na: 'North America (NA)',
  kr: 'Korea (KR)',
  br: 'Brazil (BR)',
};
