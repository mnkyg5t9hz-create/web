import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import type { Match, CoachingReport, PriorityIssue } from '../lib/types';
import {
  ArrowLeft, Target, Eye, AlertTriangle, Swords,
  Clock, Loader2
} from 'lucide-react';

type TabId = 'cs' | 'vision' | 'deaths' | 'objectives';

const TABS: { id: TabId; label: string; icon: typeof Target }[] = [
  { id: 'cs', label: 'CS Analizi', icon: Target },
  { id: 'vision', label: 'Vision', icon: Eye },
  { id: 'deaths', label: 'Ölümler', icon: AlertTriangle },
  { id: 'objectives', label: 'Objective', icon: Swords },
];

export default function MatchDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [match, setMatch] = useState<Match | null>(null);
  const [report, setReport] = useState<CoachingReport | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('cs');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !id) { navigate('/dashboard'); return; }
    loadData();
  }, [user, id]);

  async function loadData() {
    if (!user || !id) return;
    setLoading(true);

    const { data: matchData } = await supabase
      .from('matches')
      .select('*')
      .eq('id', id)
      .eq('user_id', user!.id)
      .single();

    if (!matchData) {
      navigate('/dashboard');
      return;
    }
    setMatch(matchData as Match);

    const { data: reportData } = await supabase
      .from('coaching_reports')
      .select('*')
      .eq('match_id', id)
      .single();

    if (reportData) setReport(reportData as CoachingReport);
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    );
  }

  if (!match) return null;

  const kda = ((match.kills + match.assists) / Math.max(match.deaths, 1)).toFixed(2);
  const durationMin = Math.floor(match.game_duration / 60);

  function SeverityBadge({ severity }: { severity: string }) {
    const colors: Record<string, string> = {
      high: 'bg-red-500/20 text-red-400',
      medium: 'bg-accent-500/20 text-accent-400',
      low: 'bg-yellow-500/20 text-yellow-400',
    };
    const labels: Record<string, string> = {
      high: 'Yüksek',
      medium: 'Orta',
      low: 'Düşük',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${colors[severity] || colors.medium}`}>
        {labels[severity] || severity}
      </span>
    );
  }

  function PriorityCard({ issue, index }: { issue: PriorityIssue; index: number }) {
    return (
      <div className="card animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
        <div className="flex items-start gap-3 mb-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-sm ${
            issue.severity === 'high' ? 'bg-red-500/20 text-red-400' :
            issue.severity === 'medium' ? 'bg-accent-500/20 text-accent-400' :
            'bg-yellow-500/20 text-yellow-400'
          }`}>
            {index + 1}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-display font-semibold text-white">{issue.title}</h3>
              <SeverityBadge severity={issue.severity} />
            </div>
          </div>
        </div>

        <div className="ml-11 space-y-2">
          <div className="bg-red-500/5 border border-red-500/10 rounded-lg px-4 py-3">
            <p className="text-sm">
              <span className="text-red-400 font-semibold">🔴 Sorun: </span>
              <span className="text-dark-200">{issue.explanation}</span>
            </p>
          </div>
          <div className="bg-primary-500/5 border border-primary-500/10 rounded-lg px-4 py-3">
            <p className="text-sm">
              <span className="text-primary-400 font-semibold">✅ Çözüm: </span>
              <span className="text-dark-200">{issue.solution}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  function TabContent() {
    if (!report) return <p className="text-dark-400 text-center py-8">Rapor henüz hazır değil</p>;

    switch (activeTab) {
      case 'cs': {
        const cs = report.cs_analysis as any;
        if (!cs) return <p className="text-dark-400 text-center py-8">CS verisi yok</p>;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatBox label="CS/dk" value={cs.cs_per_min} target={cs.benchmark} />
              <StatBox label="10. dk CS" value={cs.cs_at_10} />
              <StatBox label="15. dk CS" value={cs.cs_at_15} />
              <StatBox label="Fark" value={cs.deficit} isNeg={cs.deficit < 0} />
            </div>
            {cs.verdict && <VerdictBox text={cs.verdict} />}
          </div>
        );
      }
      case 'vision': {
        const v = report.vision_analysis as any;
        if (!v) return <p className="text-dark-400 text-center py-8">Vision verisi yok</p>;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatBox label="Vision Score" value={v.vision_score} />
              <StatBox label="Ward Yerleştirme" value={v.wards_placed} />
              <StatBox label="Control Ward" value={v.control_wards_bought} />
              <StatBox label="Wardsız Ölüm" value={v.deaths_without_vision} isNeg />
            </div>
            {v.verdict && <VerdictBox text={v.verdict} />}
          </div>
        );
      }
      case 'deaths': {
        const d = report.death_analysis as any;
        if (!d) return <p className="text-dark-400 text-center py-8">Ölüm verisi yok</p>;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatBox label="Toplam Ölüm" value={d.total_deaths} />
              <StatBox label="Önlenebilir" value={d.avoidable_deaths} isNeg />
              <StatBox label="Kaçınılmaz" value={d.unavoidable_deaths} />
              <StatBox label="Yalnız Ölüm" value={d.deaths_alone} isNeg />
            </div>
            {d.verdict && <VerdictBox text={d.verdict} />}
          </div>
        );
      }
      case 'objectives': {
        const o = report.objective_analysis as any;
        if (!o) return <p className="text-dark-400 text-center py-8">Objective verisi yok</p>;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <StatBox label="Dragon Katılım" value={`${o.dragon_participation}%`} />
              <StatBox label="Baron Katılım" value={`${o.baron_participation}%`} />
              <StatBox label="Geç Kalınan Obj." value={o.late_objectives} isNeg />
            </div>
            {o.verdict && <VerdictBox text={o.verdict} />}
          </div>
        );
      }
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back */}
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Dashboard'a Dön
      </Link>

      {/* Match header */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className={`w-2 h-16 rounded-full self-start ${match.win ? 'bg-primary-500' : 'bg-red-500'}`} />
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="font-display text-2xl font-bold text-white">{match.champion || 'Bilinmiyor'}</h1>
              <span className={match.win ? 'badge-win text-sm' : 'badge-loss text-sm'}>
                {match.win ? 'ZAFER' : 'MAĞLUBİYET'}
              </span>
              {match.role && (
                <span className="text-dark-400 text-sm bg-dark-800 px-2 py-0.5 rounded">{match.role}</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-dark-400 text-sm">
              <span className="font-display font-semibold text-white text-lg">
                {match.kills} / {match.deaths} / {match.assists}
              </span>
              <span>KDA: {kda}</span>
              <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {durationMin} dk</span>
              <span>CS/dk: {Number(match.cs_per_min).toFixed(1)}</span>
              <span>Vision: {match.vision_score}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Feedback */}
      {report?.ai_feedback && (
        <div className="card glow-border mb-6">
          <h2 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
            <Swords className="w-5 h-5 text-primary-400" />
            AI Koçluk Raporu
          </h2>
          <div className="whitespace-pre-line text-dark-200 text-sm leading-relaxed">
            {report.ai_feedback}
          </div>
        </div>
      )}

      {/* Priority issues */}
      {report?.priority_issues && report.priority_issues.length > 0 && (
        <div className="mb-8">
          <h2 className="font-display font-semibold text-white text-lg mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-accent-400" />
            Öncelikli Hatalar
          </h2>
          <div className="space-y-4">
            {report.priority_issues.map((issue, i) => (
              <PriorityCard key={i} issue={issue} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Analysis tabs */}
      <div>
        <div className="flex gap-1 bg-dark-900 rounded-xl p-1 mb-6 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-dark-800 text-white shadow-sm'
                  : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <TabContent />
      </div>
    </div>
  );
}

function StatBox({ label, value, target, isNeg }: { label: string; value: string | number; target?: number; isNeg?: boolean }) {
  const numVal = typeof value === 'string' ? parseFloat(value) : value;
  const isBelowTarget = target !== undefined && numVal < target;

  return (
    <div className="bg-dark-800/50 rounded-lg p-4">
      <p className="text-dark-500 text-xs uppercase tracking-wider mb-1">{label}</p>
      <p className={`font-display font-bold text-xl ${
        isNeg && numVal > 0 ? 'text-red-400' :
        isBelowTarget ? 'text-accent-400' :
        'text-white'
      }`}>
        {value}
      </p>
      {target !== undefined && (
        <p className="text-dark-500 text-xs mt-1">Hedef: {target}</p>
      )}
    </div>
  );
}

function VerdictBox({ text }: { text: string }) {
  return (
    <div className="bg-dark-800/50 border border-dark-700 rounded-lg px-4 py-3">
      <p className="text-dark-300 text-sm">{text}</p>
    </div>
  );
}
