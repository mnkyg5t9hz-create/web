import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Swords, LogOut, BarChart3, User } from 'lucide-react';

export default function Layout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-dark-950">
      <header className="sticky top-0 z-50 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center group-hover:bg-primary-400 transition-colors">
                <Swords className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-lg text-white">
                Rank<span className="text-primary-400">up</span>.gg
              </span>
            </Link>

            {user ? (
              <div className="flex items-center gap-4">
                {profile?.summoner_name && (
                  <span className="text-dark-300 text-sm hidden sm:block">
                    {profile.summoner_name}#{profile.tag_line}
                    {profile.rank_tier && (
                      <span className="ml-2 text-primary-400">{profile.rank_tier}</span>
                    )}
                  </span>
                )}
                <Link to="/dashboard" className="text-dark-300 hover:text-white transition-colors p-2">
                  <BarChart3 className="w-5 h-5" />
                </Link>
                <Link to="/profile" className="text-dark-300 hover:text-white transition-colors p-2">
                  <User className="w-5 h-5" />
                </Link>
                <button onClick={handleSignOut} className="text-dark-400 hover:text-red-400 transition-colors p-2">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-dark-300 hover:text-white transition-colors text-sm font-medium">
                  Giriş Yap
                </Link>
                <Link to="/register" className="btn-primary text-sm !px-4 !py-2">
                  Kayıt Ol
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
