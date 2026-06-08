import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const RIOT_API_KEY = Deno.env.get("RIOT_API_KEY")!;

const REGION_HOSTS: Record<string, string> = {
  tr: "tr1.api.riotgames.com",
  euw: "euw1.api.riotgames.com",
  eune: "eun1.api.riotgames.com",
  na: "na1.api.riotgames.com",
  kr: "kr.api.riotgames.com",
  br: "br1.api.riotgames.com",
};

function getRegionalHost(region: string): string {
  if (region === "kr") return "asia.api.riotgames.com";
  if (["euw", "eune", "tr"].includes(region)) return "europe.api.riotgames.com";
  return "americas.api.riotgames.com";
}

async function riotFetch(url: string) {
  const res = await fetch(url, {
    headers: { "X-Riot-Token": RIOT_API_KEY },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Riot API error ${res.status}: ${body}`);
  }
  return res.json();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { gameName, tagLine, region } = await req.json();

    if (!gameName || !tagLine || !region) {
      return new Response(JSON.stringify({ error: "Tüm alanları doldurun" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get PUUID from Riot ID
    const regionalHost = getRegionalHost(region);
    const account = await riotFetch(
      `https://${regionalHost}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}?api_key=${RIOT_API_KEY}`
    );

    const puuid = account.puuid;

    // Get summoner info for rank
    const platformHost = REGION_HOSTS[region];
    const summoner = await riotFetch(
      `https://${platformHost}/lol/summoner/v4/summoners/by-puuid/${puuid}?api_key=${RIOT_API_KEY}`
    );

    // Get rank info
    let rankTier = null;
    try {
      const entries = await riotFetch(
        `https://${platformHost}/lol/league/v4/entries/by-summoner/${summoner.id}?api_key=${RIOT_API_KEY}`
      );
      const ranked = entries.find((e: any) => e.queueType === "RANKED_SOLO_5x5");
      if (ranked) {
        rankTier = `${ranked.tier} ${ranked.rank}`;
      }
    } catch {
      // Rank data may not be available
    }

    return new Response(JSON.stringify({ puuid, rank_tier: rankTier }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || "Doğrulama başarısız" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
