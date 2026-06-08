import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { REGION_LABELS } from '../lib/riot';
import type { RiotRegion } from '../lib/types';
import { User, Globe, Tag, Shield, LogOut, Crown } from 'lucide-react';

const REGIONS = Object.entries(REGION_LABELS) as [RiotRegion, string][];

export default function Profile() {
  const { profile, updateProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [summonerName, setSummonerName] = useState(profile?.summoner_name || '');
  const [tagLine, setTagLine] = useState(profile?.tag_line || '');
  const [region, setRegion] = useState<RiotRegion | ''>(profile?.region || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (!summonerName || !tagLine || !region) return;
    setSaving(true);
    await updateProfile({
      summoner_name: summonerName,
      tag_line: tagLine,
      region: region as RiotRegion,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  const analysesRemaining = profile?.plan === 'free'
    ? Math.max(0, 10 - (profile?.monthly_analyses_used || 0))
    : Infinity;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-2xl font-bold text-white mb-8">Profil</h1>

      {/* Plan info */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              profile?.plan === 'pro' ? 'bg-accent-500/10' : 'bg-dark-800'
            }`}>
              <Crown className={`w-6 h-6 ${profile?.plan === 'pro' ? 'text-accent-400' : 'text-dark-500'}`} />
            </div>
            <div>
              <h2 className="font-display font-semibold text-white">
                {profile?.plan === 'pro' ? 'Pro Plan' : 'Free Plan'}
              </h2>
              <p className="text-dark-400 text-sm">
                {profile?.plan === 'pro'
                  ? 'Sınırsız analiz'
                  : `${analysesRemaining} analiz kaldı (aylık 10)`
                }
              </p>
            </div>
          </div>
          {profile?.plan === 'free' && (
            <button className="btn-accent text-sm !px-4 !py-2">
              Pro'ya Geç
            </button>
          )}
        </div>
      </div>

      {/* Account info */}
      <div className="card mb-6">
        <h2 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary-400" />
          Hesap Bilgileri
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-dark-400 mb-1">E-posta</label>
            <p className="text-white text-sm bg-dark-800/50 rounded-lg px-4 py-3">{profile?.email}</p>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1">Rank</label>
            <p className="text-white text-sm bg-dark-800/50 rounded-lg px-4 py-3">
              {profile?.rank_tier || 'Belirlenmedi'}
            </p>
          </div>
        </div>
      </div>

      {/* Summoner settings */}
      <div className="card mb-6">
        <h2 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-primary-400" />
          Summoner Bilgileri
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Riot ID</label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
              <input
                type="text"
                value={summonerName}
                onChange={(e) => setSummonerName(e.target.value)}
                className="input-field pl-11"
                placeholder="OyuncuAdı"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Tag Line</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500 font-bold">#</span>
              <input
                type="text"
                value={tagLine}
                onChange={(e) => setTagLine(e.target.value)}
                className="input-field pl-9"
                placeholder="TR1"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Server</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value as RiotRegion)}
                className="input-field pl-11 appearance-none cursor-pointer"
              >
                <option value="" disabled>Server seçin</option>
                {REGIONS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={handleSave}
            className="btn-primary"
            disabled={saving}
          >
            {saving ? 'Kaydediliyor...' : saved ? 'Kaydedildi!' : 'Kaydet'}
          </button>
        </div>
      </div>

      {/* Sign out */}
      <button
        onClick={handleSignOut}
        className="flex items-center gap-2 text-dark-400 hover:text-red-400 transition-colors text-sm"
      >
        <LogOut className="w-4 h-4" />
        Çıkış Yap
      </button>
    </div>
  );
}
