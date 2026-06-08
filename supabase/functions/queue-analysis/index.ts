import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const RIOT_API_KEY = Deno.env.get("RIOT_API_KEY")!;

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
    const { userId, puuid, region } = await req.json();

    if (!userId || !puuid || !region) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Check quota for free users
    const { data: profile } = await supabase
      .from("profiles")
      .select("plan, monthly_analyses_used, analyses_reset_at")
      .eq("id", userId)
      .single();

    if (!profile) {
      return new Response(JSON.stringify({ error: "Profile not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Reset monthly counter if needed
    const resetDate = new Date(profile.analyses_reset_at);
    const now = new Date();
    let analysesUsed = profile.monthly_analyses_used;

    if (now.getMonth() !== resetDate.getMonth() || now.getFullYear() !== resetDate.getFullYear()) {
      analysesUsed = 0;
      await supabase
        .from("profiles")
        .update({ monthly_analyses_used: 0, analyses_reset_at: now.toISOString() })
        .eq("id", userId);
    }

    if (profile.plan === "free" && analysesUsed >= 10) {
      return new Response(JSON.stringify({ error: "Aylık analiz kotanız doldu. Pro plana geçin." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch last 10 match IDs from Riot API
    const regionalHost = getRegionalHost(region);
    const matchIds = await riotFetch(
      `https://${regionalHost}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=10&api_key=${RIOT_API_KEY}`
    );

    // Insert matches and queue jobs
    const matchRows = [];
    const jobRows = [];

    for (const matchId of matchIds) {
      // Check if match already exists
      const { data: existing } = await supabase
        .from("matches")
        .select("id")
        .eq("user_id", userId)
        .eq("match_id", matchId)
        .single();

      if (existing) continue;

      matchRows.push({
        user_id: userId,
        match_id: matchId,
        analysis_status: "pending",
      });
      jobRows.push({
        user_id: userId,
        match_id: matchId,
        status: "pending",
      });
    }

    if (matchRows.length > 0) {
      await supabase.from("matches").insert(matchRows);
      await supabase.from("analysis_jobs").insert(jobRows);

      // Update monthly analysis count
      const newCount = analysesUsed + matchRows.length;
      await supabase
        .from("profiles")
        .update({ monthly_analyses_used: newCount })
        .eq("id", userId);
    }

    // Trigger processing for pending jobs
    // In production, this would be triggered by a cron/scheduled function
    // For now, process the first job immediately
    const { data: pendingJobs } = await supabase
      .from("analysis_jobs")
      .select("id, match_id")
      .eq("user_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(1);

    if (pendingJobs && pendingJobs.length > 0) {
      // Invoke process-match function for the first job
      const processUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/process-match`;
      // Non-blocking fire-and-forget
      fetch(processUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        },
        body: JSON.stringify({
          userId,
          matchId: pendingJobs[0].match_id,
          jobId: pendingJobs[0].id,
          puuid,
          region,
        }),
      }).catch(() => {});
    }

    return new Response(JSON.stringify({
      queued: matchRows.length,
      total: matchIds.length,
      skipped: matchIds.length - matchRows.length,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
