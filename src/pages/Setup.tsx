import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { REGION_LABELS } from '../lib/riot';
import type { RiotRegion } from '../lib/types';
import { User, Globe, Tag, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

const REGIONS = Object.entries(REGION_LABELS) as [RiotRegion, string][];

export default function Setup() {
  const { user, profile, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [summonerName, setSummonerName] = useState(profile?.summoner_name || '');
  const [tagLine, setTagLine] = useState(profile?.tag_line || '');
  const [region, setRegion] = useState<RiotRegion | ''>(profile?.region || '');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  if (!user) {
    navigate('/login');
    return null;
  }

  if (profile?.puuid) {
    navigate('/dashboard');
    return null;
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    if (!summonerName || !tagLine || !region) {
      setError('Tüm alanları doldurun');
      return;
    }

    setError('');
    setVerifying(true);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('verify-summoner', {
        body: { gameName: summonerName, tagLine, region },
      });

      if (fnError) throw new Error(fnError.message);
      if (data?.error) throw new Error(data.error);

      await updateProfile({
        summoner_name: summonerName,
        tag_line: tagLine,
        region: region as RiotRegion,
        puuid: data.puuid,
        rank_tier: data.rank_tier || null,
      });

      setVerified(true);
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err: any) {
      setError(err.message || 'Doğrulama başarısız. Riot ID ve server kontrol edin.');
    } finally {
      setVerifying(false);
    }
  }

  if (verified) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="text-center animate-fade-in">
          <div className="w-16 h-16 bg-primary-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-primary-400" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Summoner Doğrulandı!</h1>
          <p className="text-dark-400 mt-2">Dashboard'a yönlendiriliyorsun...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-primary-400" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Summoner Bağla</h1>
          <p className="text-dark-400 mt-2">Riot ID ve serverını gir, hesabını doğrula</p>
        </div>

        <form onSubmit={handleVerify} className="card space-y-5">
          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">Riot ID (Oyun Adı)</label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
              <input
                type="text"
                value={summonerName}
                onChange={(e) => setSummonerName(e.target.value)}
                className="input-field pl-11"
                placeholder="OyuncuAdı"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">Tag Line</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500 font-bold">#</span>
              <input
                type="text"
                value={tagLine}
                onChange={(e) => setTagLine(e.target.value)}
                className="input-field pl-9"
                placeholder="TR1"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">Server</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value as RiotRegion)}
                className="input-field pl-11 appearance-none cursor-pointer"
                required
              >
                <option value="" disabled>Server seçin</option>
                {REGIONS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2" disabled={verifying}>
            {verifying ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Doğrulanıyor...
              </>
            ) : (
              'Hesabı Doğrula'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
