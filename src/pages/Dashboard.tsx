import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import type { Match, CoachingReport } from '../lib/types';
import {
  BarChart3, Play, Trophy, Target, Clock, Loader2,
  ChevronRight, AlertTriangle, CheckCircle2, XCircle, Swords
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip
} from 'recharts';

type MatchWithReport = Match & { report?: CoachingReport };

export default function Dashboard() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<MatchWithReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (!profile?.puuid) { navigate('/setup'); return; }
    loadMatches();
  }, [user, profile]);

  async function loadMatches() {
    if (!user) return;
    setLoading(true);

    const { data: matchData } = await supabase
      .from('matches')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (matchData && matchData.length > 0) {
      const matchIds = matchData.map((m: Match) => m.id);
      const { data: reports } = await supabase
        .from('coaching_reports')
        .select('*')
        .in('match_id', matchIds);

      const reportMap = new Map<string, CoachingReport>();
      if (reports) {
        for (const r of reports as CoachingReport[]) {
          reportMap.set(r.match_id, r);
        }
      }

      const combined = matchData.map((m: Match) => ({
        ...m,
        report: reportMap.get(m.id),
      }));
      setMatches(combined);
      setPendingCount(matchData.filter((m: Match) => m.analysis_status === 'pending' || m.analysis_status === 'processing').length);
    }

    setLoading(false);
  }

  async function handleAnalyze() {
    if (!user || !profile?.puuid || !profile.region) return;
    if (profile.plan === 'free' && profile.monthly_analyses_used >= 10) return;

    setAnalyzing(true);

    try {
      const { data, error } = await supabase.functions.invoke('queue-analysis', {
        body: {
          userId: user.id,
          puuid: profile.puuid,
          region: profile.region,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      await refreshProfile();
      await loadMatches();
    } catch (err: any) {
      console.error('Analysis failed:', err);
    } finally {
      setAnalyzing(false);
    }
  }

  const wins = matches.filter((m) => m.win).length;
  const losses = matches.filter((m) => !m.win).length;
  const winRate = matches.length > 0 ? Math.round((wins / matches.length) * 100) : 0;

  const avgCs = matches.length > 0
    ? (matches.reduce((a, m) => a + Number(m.cs_per_min), 0) / matches.length).toFixed(1)
    : '0';

  const avgVision = matches.length > 0
    ? Math.round(matches.reduce((a, m) => a + m.vision_score, 0) / matches.length)
    : 0;

  const avgDeaths = matches.length > 0
    ? (matches.reduce((a, m) => a + m.deaths, 0) / matches.length).toFixed(1)
    : '0';

  const trendData = matches.slice(0, 10).reverse().map((m, i) => ({
    name: `M${i + 1}`,
    cs: Number(m.cs_per_min),
    vision: m.vision_score,
    deaths: m.deaths,
  }));

  const analysesRemaining = profile?.plan === 'free'
    ? Math.max(0, 10 - (profile?.monthly_analyses_used || 0))
    : Infinity;

  function getStatusIcon(status: string) {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-primary-400" />;
      case 'processing': return <Loader2 className="w-4 h-4 text-accent-400 animate-spin" />;
      case 'pending': return <Clock className="w-4 h-4 text-dark-400" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-400" />;
      default: return <Clock className="w-4 h-4 text-dark-400" />;
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Merhaba, {profile?.summoner_name || 'Sumoner'}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            {profile?.rank_tier && (
              <span className="text-primary-400 font-medium">{profile.rank_tier}</span>
            )}
            <span className="text-dark-500">|</span>
            <span className="text-dark-400 text-sm">
              {profile?.plan === 'pro' ? 'Pro Plan' : 'Free Plan'}
            </span>
          </div>
        </div>

        <button
          onClick={handleAnalyze}
          className="btn-accent flex items-center gap-2 self-start sm:self-auto"
          disabled={analyzing || (profile?.plan === 'free' && analysesRemaining <= 0)}
        >
          {analyzing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Analiz Ediliyor...
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Son 10 Maçı Analiz Et
            </>
          )}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
        </div>
      ) : (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="card">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-primary-500/10 rounded-lg flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-primary-400" />
                </div>
                <div>
                  <p className="text-dark-400 text-xs uppercase tracking-wider">Win Rate</p>
                  <p className="font-display font-bold text-xl text-white">{winRate}%</p>
                </div>
              </div>
              <p className="text-dark-500 text-xs">{wins}W {losses}L</p>
            </div>

            <div className="card">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-accent-500/10 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-accent-400" />
                </div>
                <div>
                  <p className="text-dark-400 text-xs uppercase tracking-wider">Ort. CS/dk</p>
                  <p className="font-display font-bold text-xl text-white">{avgCs}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-dark-400 text-xs uppercase tracking-wider">Ort. Vision</p>
                  <p className="font-display font-bold text-xl text-white">{avgVision}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-red-500/10 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <p className="text-dark-400 text-xs uppercase tracking-wider">Ort. Ölüm</p>
                  <p className="font-display font-bold text-xl text-white">{avgDeaths}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quota bar */}
          {profile?.plan === 'free' && (
            <div className="card mb-8">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-dark-300">Aylık Analiz Kotası</span>
                <span className="text-sm text-primary-400 font-medium">
                  {10 - analysesRemaining} / 10 kullanıldı
                </span>
              </div>
              <div className="w-full bg-dark-800 rounded-full h-2">
                <div
                  className="bg-primary-500 rounded-full h-2 transition-all duration-500"
                  style={{ width: `${((10 - analysesRemaining) / 10) * 100}%` }}
                />
              </div>
            </div>
          )}

          {pendingCount > 0 && (
            <div className="bg-accent-500/10 border border-accent-500/20 rounded-xl px-5 py-4 mb-8 flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-accent-400 animate-spin" />
              <span className="text-accent-300 text-sm">
                {pendingCount} maç analiz ediliyor. Tamamlandığında otomatik görünecek.
              </span>
            </div>
          )}

          {/* Trend chart */}
          {trendData.length > 0 && (
            <div className="card mb-8">
              <h2 className="font-display font-semibold text-white mb-4">Performans Trendi</h2>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="csGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#25a96d" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#25a96d" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1b2e" />
                  <XAxis dataKey="name" stroke="#6d708c" fontSize={12} />
                  <YAxis stroke="#6d708c" fontSize={12} />
                  <Tooltip
                    contentStyle={{ background: '#1a1b2e', border: '1px solid #3d3e50', borderRadius: '8px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="cs" stroke="#25a96d" fill="url(#csGrad)" name="CS/dk" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Match list */}
          <div>
            <h2 className="font-display font-semibold text-white text-lg mb-4">Son Maçlar</h2>
            {matches.length === 0 ? (
              <div className="card text-center py-16">
                <Swords className="w-12 h-12 text-dark-600 mx-auto mb-4" />
                <p className="text-dark-400 text-lg mb-2">Henüz analiz edilmiş maç yok</p>
                <p className="text-dark-500 text-sm mb-6">
                  "Son 10 Maçı Analiz Et" butonuna tıkla ve başla
                </p>
                <button
                  onClick={handleAnalyze}
                  className="btn-primary"
                  disabled={analyzing}
                >
                  {analyzing ? 'Analiz Ediliyor...' : 'İlk Analizini Başlat'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {matches.map((match) => (
                  <Link
                    key={match.id}
                    to={match.analysis_status === 'completed' ? `/match/${match.id}` : '#'}
                    className={`card-hover flex items-center gap-4 ${
                      match.analysis_status !== 'completed' ? 'opacity-60 cursor-default' : ''
                    }`}
                    onClick={(e) => match.analysis_status !== 'completed' && e.preventDefault()}
                  >
                    {/* Result indicator */}
                    <div className={`w-1 h-12 rounded-full ${match.win ? 'bg-primary-500' : 'bg-red-500'}`} />

                    {/* Champion + KDA */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-white">{match.champion || 'Bilinmiyor'}</span>
                        <span className={match.win ? 'badge-win' : 'badge-loss'}>
                          {match.win ? 'ZAFER' : 'MAĞLUBİYET'}
                        </span>
                        {getStatusIcon(match.analysis_status)}
                      </div>
                      <p className="text-dark-400 text-sm">
                        {match.kills}/{match.deaths}/{match.assists} KDA
                        <span className="mx-2 text-dark-600">|</span>
                        CS/dk: {Number(match.cs_per_min).toFixed(1)}
                        <span className="mx-2 text-dark-600">|</span>
                        Vision: {match.vision_score}
                      </p>
                    </div>

                    {/* Priority issue preview */}
                    {match.report?.priority_issues && match.report.priority_issues.length > 0 && (
                      <div className="hidden sm:block text-right max-w-xs">
                        <p className="text-red-400 text-xs font-medium">
                          {match.report.priority_issues[0].title}
                        </p>
                      </div>
                    )}

                    <ChevronRight className="w-5 h-5 text-dark-500 flex-shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
