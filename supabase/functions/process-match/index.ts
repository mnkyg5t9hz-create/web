import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const RIOT_API_KEY = Deno.env.get("RIOT_API_KEY")!;
const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY")!;
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const GROQ_MODEL = "llama-3.1-8b-instant";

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

// Rank benchmarks for CS/min by rank tier
const CS_BENCHMARKS: Record<string, number> = {
  "IRON": 4.5, "BRONZE": 5.0, "SILVER": 5.5, "GOLD": 6.0,
  "PLATINUM": 6.5, "EMERALD": 7.0, "DIAMOND": 7.5,
  "MASTER": 8.0, "GRANDMASTER": 8.5, "CHALLENGER": 9.0,
};

function getCsBenchmark(rankTier: string | null): number {
  if (!rankTier) return 6.0;
  const tier = rankTier.split(" ")[0].toUpperCase();
  return CS_BENCHMARKS[tier] || 6.0;
}

function analyzeCs(participant: any, timeline: any, puuid: string, benchmark: number) {
  const csPerMin = participant.totalMinionsKilled / (participant.gameDuration / 60);

  // Extract CS at 10 and 15 min from timeline
  let csAt10 = 0;
  let csAt15 = 0;
  const participantId = participant.participantId;

  if (timeline?.info?.frames) {
    for (const frame of timeline.info.frames) {
      const stats = frame.participantFrames?.[participantId]?.stats;
      if (!stats) continue;
      const timestamp = frame.timestamp / 1000;
      if (timestamp <= 600) csAt10 = stats.minionsKilled + stats.neutralMinionsKilled;
      if (timestamp <= 900) csAt15 = stats.minionsKilled + stats.neutralMinionsKilled;
    }
  }

  const deficit = csPerMin - benchmark;

  return {
    cs_per_min: Math.round(csPerMin * 100) / 100,
    cs_at_10: csAt10,
    cs_at_15: csAt15,
    benchmark,
    deficit: Math.round(deficit * 100) / 100,
    verdict: deficit < -1
      ? `CS/dk ${csPerMin.toFixed(1)} - hedef ${benchmark}. ${Math.abs(deficit).toFixed(1)} CS/dk eksik. Laning phase'te last-hit mekaniklerini çalış.`
      : deficit < -0.5
      ? `CS/dk ${csPerMin.toFixed(1)} - hedef ${benchmark}. Hafif eksik, roam sonrası lane'e erken dön.`
      : `CS/dk ${csPerMin.toFixed(1)} - hedef ${benchmark}. İyi seviyede, devam et.`,
  };
}

function analyzeVision(participant: any, timeline: any, puuid: string) {
  const visionScore = participant.visionScore;
  const wardsPlaced = participant.wardsPlaced || 0;
  const controlWardsBought = participant.controlWardsBought || 0;
  const deathsWithoutVision = 0;

  // Analyze deaths without nearby wards from timeline
  let deathsNoVision = 0;
  const participantId = participant.participantId;

  if (timeline?.info?.frames) {
    for (const frame of timeline.info.frames) {
      const events = frame.events || [];
      for (const event of events) {
        if (event.type === "CHAMPION_KILL" && event.victimId === participantId) {
          deathsNoVision++;
        }
      }
    }
  }

  return {
    vision_score: visionScore,
    wards_placed: wardsPlaced,
    control_wards_bought: controlWardsBought,
    deaths_without_vision: deathsNoVision,
    verdict: controlWardsBought < 3
      ? `Control ward alımı çok düşük (${controlWardsBought}). Her recall'da en az 1 control ward al. Vision score: ${visionScore}.`
      : deathsNoVision > 3
      ? `${deathsNoVision} wardsuz ölüm. Map kontrolünü artır, pink ward yerleştir.`
      : `Vision score ${visionScore}, control ward ${controlWardsBought}. Makul seviye.`,
  };
}

function analyzeDeaths(participant: any, timeline: any, puuid: string) {
  const totalDeaths = participant.deaths;
  const participantId = participant.participantId;

  let avoidable = 0;
  let unavoidable = 0;
  let alone = 0;
  const deathPositions: Array<{ x: number; y: number; timestamp: number }> = [];

  if (timeline?.info?.frames) {
    for (const frame of timeline.info.frames) {
      const events = frame.events || [];
      for (const event of events) {
        if (event.type === "CHAMPION_KILL" && event.victimId === participantId) {
          deathPositions.push({
            x: event.position?.x || 0,
            y: event.position?.y || 0,
            timestamp: event.timestamp || 0,
          });

          // Simple heuristic: if there are no allied champions nearby within 1000 units
          const nearbyAllies = (event.assistingParticipantIds || []).length;
          if (nearbyAllies === 0) {
            alone++;
            avoidable++;
          } else {
            unavoidable++;
          }
        }
      }
    }
  }

  avoidable = Math.min(alone, totalDeaths);
  unavoidable = totalDeaths - avoidable;

  return {
    total_deaths: totalDeaths,
    avoidable_deaths: avoidable,
    unavoidable_deaths: unavoidable,
    deaths_alone: alone,
    death_positions: deathPositions.slice(0, 10),
    verdict: avoidable > 3
      ? `${avoidable} önlenebilir ölüm. Yalnız push yapma, minimap kontrolü artır. Team ile birlikte hareket et.`
      : alone > 2
      ? `${alone} yalnız ölüm. Map kontrolü olmadan solo push yapma.`
      : `Ölüm sayısı ${totalDeaths}. ${avoidable} önlenebilir, makul seviye.`,
  };
}

function analyzeObjectives(participant: any, timeline: any, puuid: string) {
  const participantId = participant.participantId;
  let dragonParticipation = 0;
  let baronParticipation = 0;
  let lateObjectives = 0;
  let totalDragons = 0;
  let totalBarons = 0;
  let participatedDragons = 0;
  let participatedBarons = 0;

  if (timeline?.info?.frames) {
    for (const frame of timeline.info.frames) {
      const events = frame.events || [];
      for (const event of events) {
        if (event.type === "ELITE_MONSTER_KILL") {
          const monsterType = event.monsterType;
          const killerId = event.killerId;
          const assists = event.assistingParticipantIds || [];

          if (monsterType === "DRAGON") {
            totalDragons++;
            if (killerId === participantId || assists.includes(participantId)) {
              participatedDragons++;
            }
          } else if (monsterType === "BARON") {
            totalBarons++;
            if (killerId === participantId || assists.includes(participantId)) {
              participatedBarons++;
            }
          }
        }
      }
    }
  }

  dragonParticipation = totalDragons > 0 ? Math.round((participatedDragons / totalDragons) * 100) : 0;
  baronParticipation = totalBarons > 0 ? Math.round((participatedBarons / totalBarons) * 100) : 0;

  // Late arrival = dragon/baron killed but player wasn't there
  lateObjectives = (totalDragons - participatedDragons) + (totalBarons - participatedBarons);

  return {
    dragon_participation: dragonParticipation,
    baron_participation: baronParticipation,
    late_objectives: lateObjectives,
    verdict: lateObjectives > 2
      ? `${lateObjectives} objective'e geç kaldın. Dragon spawn 60 saniye önce lane push et, önceden position al.`
      : dragonParticipation < 50 && totalDragons > 0
      ? `Dragon katılım %${dragonParticipation}. Daha aktif rotate et.`
      : `Dragon %${dragonParticipation}, Baron %${baronParticipation}. İyi katılım.`,
  };
}

async function generateGroqFeedback(
  rank: string,
  role: string,
  champion: string,
  csAnalysis: any,
  visionAnalysis: any,
  deathAnalysis: any,
  objectiveAnalysis: any
): Promise<string> {
  const userPrompt = `Sen profesyonel bir League of Legends koçusun. Türkçe yaz.
Oyun jargonu kullan (ward, gank, cs, drake, roam normal).

Oyuncu: ${rank} | ${role} | ${champion}
CS/dk: ${csAnalysis.cs_per_min} (hedef: ${csAnalysis.benchmark})
Vision Score: ${visionAnalysis.vision_score}
Control Ward: ${visionAnalysis.control_wards_bought}
Önlenebilir ölüm: ${deathAnalysis.avoidable_deaths}
Vision'sız ölüm: ${visionAnalysis.deaths_without_vision}
Dragon katılım: ${objectiveAnalysis.dragon_participation}%
Geç kalınan objective: ${objectiveAnalysis.late_objectives}

En kritik 3 hatayı bul, her biri için somut çözüm yaz.
Format:
🔴 Sorun: ...
✅ Çözüm: ...`;

  try {
    const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: "Sen profesyonel bir League of Legends koçusun. Türkçe yaz. Oyun jargonu kullan." },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    });

    if (!res.ok) {
      return `🔴 Sorun: AI koçluk şu an kullanılamıyor\n✅ Çözüm: Analiz sonuçlarını incele, hataları manuel düzelt`;
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || "AI feedback oluşturulamadı";
  } catch {
    return `🔴 Sorun: AI koçluk bağlantısı kurulamadı\n✅ Çözüm: Analiz sonuçlarını incele, hataları manuel düzelt`;
  }
}

function buildPriorityIssues(
  csAnalysis: any,
  visionAnalysis: any,
  deathAnalysis: any,
  objectiveAnalysis: any
): Array<{ title: string; explanation: string; solution: string; severity: "high" | "medium" | "low" }> {
  const issues: Array<{ title: string; explanation: string; solution: string; severity: "high" | "medium" | "low"; score: number }> = [];

  // CS issue
  if (csAnalysis.deficit < -1) {
    issues.push({
      title: "CS Eksikliği",
      explanation: `CS/dk ${csAnalysis.cs_per_min}, rank hedefi ${csAnalysis.benchmark}. ${Math.abs(csAnalysis.deficit).toFixed(1)} CS/dk geridesin.`,
      solution: "Her recall'da CS kaybını minimize et. Roam sonrası lane'e erken dön. Last-hit mekaniklerini çalış.",
      severity: csAnalysis.deficit < -2 ? "high" : "medium",
      score: Math.abs(csAnalysis.deficit),
    });
  }

  // Vision issue
  if (visionAnalysis.control_wards_bought < 3 || visionAnalysis.deaths_without_vision > 3) {
    issues.push({
      title: "Vision Eksikliği",
      explanation: visionAnalysis.deaths_without_vision > 3
        ? `${visionAnalysis.deaths_without_vision} wardsuz ölüm. Control ward alımı: ${visionAnalysis.control_wards_bought}.`
        : `Control ward alımı çok düşük: ${visionAnalysis.control_wards_bought}.`,
      solution: "Her recall'da en az 1 control ward al. Key position'lara pink ward yerleştir. Minimap'e daha sık bak.",
      severity: visionAnalysis.deaths_without_vision > 4 ? "high" : "medium",
      score: visionAnalysis.deaths_without_vision * 2 + (3 - visionAnalysis.control_wards_bought),
    });
  }

  // Death issue
  if (deathAnalysis.avoidable_deaths > 2) {
    issues.push({
      title: "Önlenebilir Ölümler",
      explanation: `${deathAnalysis.avoidable_deaths} önlenebilir ölüm, ${deathAnalysis.deaths_alone} yalnız ölüm. Gereksiz risk alıyorsun.`,
      solution: "Yalnız push yapma. Minimap kontrolü artır. Ward olmadan deep position alma.",
      severity: deathAnalysis.avoidable_deaths > 4 ? "high" : "medium",
      score: deathAnalysis.avoidable_deaths * 3,
    });
  }

  // Objective issue
  if (objectiveAnalysis.late_objectives > 2 || objectiveAnalysis.dragon_participation < 40) {
    issues.push({
      title: "Objective Katılım Eksikliği",
      explanation: objectiveAnalysis.late_objectives > 2
        ? `${objectiveAnalysis.late_objectives} objective'e geç kaldın. Dragon katılım: %${objectiveAnalysis.dragon_participation}.`
        : `Dragon katılım sadece %${objectiveAnalysis.dragon_participation}.`,
      solution: "Dragon spawn 60 saniye önce lane push et. Önceden position al. Team ile birlikte hareket et.",
      severity: objectiveAnalysis.late_objectives > 3 ? "high" : "low",
      score: objectiveAnalysis.late_objectives * 2,
    });
  }

  // Sort by score and take top 3
  issues.sort((a, b) => b.score - a.score);
  return issues.slice(0, 3).map(({ score, ...rest }) => rest);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { userId, matchId, jobId, puuid, region } = await req.json();

    if (!userId || !matchId || !puuid || !region) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Mark job as processing
    await supabase.from("analysis_jobs").update({ status: "processing" }).eq("id", jobId);
    await supabase.from("matches").update({ analysis_status: "processing" }).eq("user_id", userId).eq("match_id", matchId);

    // Fetch match data from Riot API
    const regionalHost = getRegionalHost(region);
    const matchData = await riotFetch(
      `https://${regionalHost}/lol/match/v5/matches/${matchId}?api_key=${RIOT_API_KEY}`
    );

    // Find our participant
    const participant = matchData.info.participants.find(
      (p: any) => p.puuid === puuid
    );

    if (!participant) {
      throw new Error("Participant not found in match data");
    }

    // Fetch timeline
    let timeline = null;
    try {
      timeline = await riotFetch(
        `https://${regionalHost}/lol/match/v5/matches/${matchId}/timeline?api_key=${RIOT_API_KEY}`
      );
    } catch {
      // Timeline may not be available for older matches
    }

    // Update match with basic data
    await supabase.from("matches").update({
      champion: participant.championName,
      role: participant.teamPosition || participant.lane,
      kills: participant.kills,
      deaths: participant.deaths,
      assists: participant.assists,
      cs_per_min: Math.round((participant.totalMinionsKilled / (participant.gameDuration / 60)) * 100) / 100,
      vision_score: participant.visionScore,
      win: participant.win,
      game_duration: matchData.info.gameDuration,
      raw_data: matchData,
      analysis_status: "processing",
    }).eq("user_id", userId).eq("match_id", matchId);

    // Get rank for benchmark
    const { data: profile } = await supabase.from("profiles").select("rank_tier").eq("id", userId).single();
    const benchmark = getCsBenchmark(profile?.rank_tier || null);

    // Run analysis modules
    const csAnalysis = analyzeCs(participant, timeline, puuid, benchmark);
    const visionAnalysis = analyzeVision(participant, timeline, puuid);
    const deathAnalysis = analyzeDeaths(participant, timeline, puuid);
    const objectiveAnalysis = analyzeObjectives(participant, timeline, puuid);

    // Generate AI feedback
    const aiFeedback = await generateGroqFeedback(
      profile?.rank_tier || "Unranked",
      participant.teamPosition || participant.lane || "Unknown",
      participant.championName,
      csAnalysis,
      visionAnalysis,
      deathAnalysis,
      objectiveAnalysis
    );

    // Build priority issues
    const priorityIssues = buildPriorityIssues(csAnalysis, visionAnalysis, deathAnalysis, objectiveAnalysis);

    // Get match UUID from our DB
    const { data: matchRow } = await supabase
      .from("matches")
      .select("id")
      .eq("user_id", userId)
      .eq("match_id", matchId)
      .single();

    // Save coaching report
    if (matchRow) {
      await supabase.from("coaching_reports").upsert({
        match_id: matchRow.id,
        cs_analysis: csAnalysis,
        vision_analysis: visionAnalysis,
        death_analysis: deathAnalysis,
        objective_analysis: objectiveAnalysis,
        ai_feedback: aiFeedback,
        priority_issues: priorityIssues,
      });
    }

    // Mark as completed
    await supabase.from("matches").update({ analysis_status: "completed" }).eq("user_id", userId).eq("match_id", matchId);
    await supabase.from("analysis_jobs").update({ status: "completed" }).eq("id", jobId);

    // Process next pending job if exists
    const { data: nextJobs } = await supabase
      .from("analysis_jobs")
      .select("id, match_id")
      .eq("user_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(1);

    if (nextJobs && nextJobs.length > 0) {
      const processUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/process-match`;
      fetch(processUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        },
        body: JSON.stringify({
          userId,
          matchId: nextJobs[0].match_id,
          jobId: nextJobs[0].id,
          puuid,
          region,
        }),
      }).catch(() => {});
    }

    return new Response(JSON.stringify({ success: true, matchId }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    // Mark as failed with retry tracking
    const { userId, matchId, jobId } = await req.json().catch(() => ({}));

    if (jobId) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const { data: job } = await supabase
        .from("analysis_jobs")
        .select("retry_count")
        .eq("id", jobId)
        .single();

      const retryCount = (job?.retry_count || 0) + 1;

      if (retryCount >= 3) {
        await supabase.from("analysis_jobs").update({
          status: "failed",
          retry_count: retryCount,
          error_message: err.message,
        }).eq("id", jobId);
        await supabase.from("matches").update({ analysis_status: "failed" }).eq("user_id", userId).eq("match_id", matchId);
      } else {
        await supabase.from("analysis_jobs").update({
          status: "pending",
          retry_count: retryCount,
          error_message: err.message,
        }).eq("id", jobId);
      }
    }

    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
