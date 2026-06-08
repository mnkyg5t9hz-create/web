import { Link } from 'react-router-dom';
import { Swords, Eye, Target, TrendingUp, Zap, Shield, ChevronRight } from 'lucide-react';

const features = [
  {
    icon: Target,
    title: 'Kişisel Hata Analizi',
    desc: 'Genel istatistikler değil - senin hataların ve somut çözümler.',
  },
  {
    icon: Eye,
    title: 'Vision Analizi',
    desc: 'Wardsuz ölümler, control ward alım sıklığı - her detay.',
  },
  {
    icon: TrendingUp,
    title: 'CS & Objective Zamanlama',
    desc: 'CS/dk benchmark karşılaştırması ve objective katılım oranı.',
  },
  {
    icon: Zap,
    title: 'AI Koçluk (Türkçe)',
    desc: 'Ollama ile Türkçe, oyun jargonuyla kişisel koçluk feedback.',
  },
];

const steps = [
  { n: '1', title: 'Kayıt Ol', desc: 'E-posta ile hesap oluştur' },
  { n: '2', title: 'Summoner Bağla', desc: 'Riot ID ve serverını gir' },
  { n: '3', title: 'Analiz Et', desc: 'Son 10 maçını otomatik analiz et' },
  { n: '4', title: 'Koçluk Al', desc: 'Kişisel hata ve çözüm raporu' },
];

export default function Landing() {
  return (
    <div className="relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -left-40 w-96 h-96 bg-accent-500/5 rounded-full blur-3xl" />
      </div>

      {/* Hero */}
      <section className="relative pt-20 pb-28 sm:pt-28 sm:pb-36">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-primary-500/10 border border-primary-500/20 rounded-full px-4 py-1.5 mb-8">
            <Zap className="w-4 h-4 text-primary-400" />
            <span className="text-primary-300 text-sm font-medium">AI Destekli LoL Koçluğu</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl font-bold text-white leading-[1.1] mb-6">
            Mağlubiyetlerinin
            <br />
            <span className="text-primary-400">Sebebini Öğren</span>
          </h1>

          <p className="text-dark-300 text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Genel istatistikler değil. Rankup.gg, son maçlarını analiz edip
            tam olarak nerede hata yaptığını ve nasıl düzelteceğini söyler.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="btn-primary text-lg !px-8 !py-4 flex items-center gap-2">
              Ücretsiz Başla <ChevronRight className="w-5 h-5" />
            </Link>
            <Link to="/login" className="btn-secondary text-lg !px-8 !py-4">
              Giriş Yap
            </Link>
          </div>

          {/* Example coaching card */}
          <div className="mt-16 max-w-lg mx-auto">
            <div className="card glow-border text-left">
              <p className="text-dark-400 text-xs uppercase tracking-wider mb-3">Örnek Koçluk Feedback</p>
              <div className="space-y-3">
                <div className="flex gap-3">
                  <span className="text-red-400 font-bold text-sm">🔴</span>
                  <div>
                    <p className="text-white text-sm font-medium">Sorun: 7 ölümün 5'inde yakınında ward yok</p>
                    <p className="text-primary-300 text-sm mt-1">✅ Çözüm: Her recall'da 1 control ward al. Minimap'e daha sık bak.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-red-400 font-bold text-sm">🔴</span>
                  <div>
                    <p className="text-white text-sm font-medium">Sorun: CS/dk 5.2 - rank ortalaması 6.8</p>
                    <p className="text-primary-300 text-sm mt-1">✅ Çözüm: 10. dakikada 70 cs hedefle. Roam sonrası lane'e erken dön.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-dark-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Nasıl Çalışır?
            </h2>
            <p className="text-dark-400 mt-3 text-lg">4 analiz modülü, 1 AI koç, tamamen kişisel</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div key={f.title} className="card-hover group">
                <div className="w-12 h-12 bg-primary-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-500/20 transition-colors">
                  <f.icon className="w-6 h-6 text-primary-400" />
                </div>
                <h3 className="font-display font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-dark-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              4 Adımda Başla
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s) => (
              <div key={s.n} className="relative card text-center">
                <div className="w-12 h-12 bg-accent-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="font-display font-bold text-accent-400 text-lg">{s.n}</span>
                </div>
                <h3 className="font-display font-semibold text-white mb-1">{s.title}</h3>
                <p className="text-dark-400 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="py-20 bg-dark-900/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">Planlar</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            {/* Free */}
            <div className="card">
              <h3 className="font-display font-bold text-xl text-white mb-2">Free</h3>
              <p className="text-dark-400 text-sm mb-6">Temel analizler ile başla</p>
              <div className="text-3xl font-display font-bold text-white mb-6">
                ₺0<span className="text-dark-400 text-base font-normal">/ay</span>
              </div>
              <ul className="space-y-3 mb-8">
                {['Ayda 10 analiz', '4 analiz modülü', 'AI koçluk feedback', 'Match detay raporu'].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-dark-300 text-sm">
                    <Shield className="w-4 h-4 text-primary-400 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn-secondary w-full text-center block">
                Ücretsiz Başla
              </Link>
            </div>

            {/* Pro */}
            <div className="card glow-border relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                POPÜLER
              </div>
              <h3 className="font-display font-bold text-xl text-white mb-2">Pro</h3>
              <p className="text-dark-400 text-sm mb-6">Sınırsız analiz ve haftalık rapor</p>
              <div className="text-3xl font-display font-bold text-white mb-6">
                ₺49<span className="text-dark-400 text-base font-normal">/ay</span>
              </div>
              <ul className="space-y-3 mb-8">
                {['Sınırsız analiz', '4 analiz modülü', 'AI koçluk feedback', 'Match detay raporu', 'Haftalık özet e-posta', 'WhatsApp bildirimleri', 'Trend analizi'].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-dark-300 text-sm">
                    <Shield className="w-4 h-4 text-primary-400 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn-primary w-full text-center block">
                Pro'ya Geç
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-dark-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-primary-400" />
            <span className="font-display font-bold text-white">Rankup.gg</span>
          </div>
          <p className="text-dark-500 text-sm">Rankup.gg Riot Games ile bağlantılı değildir.</p>
        </div>
      </footer>
    </div>
  );
}
