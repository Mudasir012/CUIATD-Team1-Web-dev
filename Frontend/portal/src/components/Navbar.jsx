import { Link, useLocation, useNavigate } from 'react-router-dom';
import { portalApi } from '../api/portalApi';

export default function Navbar({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await portalApi.logout();
    } catch {
      // Clear client state even if backend session already expired
    }
    onLogout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: `/profile/${user?.id || 1}`, label: 'Profile' },
    { to: '/search', label: 'Search' },
    { to: '/admin', label: 'Admin' },
  ];

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-8">
          <Link to="/dashboard" className="text-sm font-semibold tracking-tight text-slate-900">
            Employee Portal
          </Link>
          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.label === 'Profile' && location.pathname.startsWith('/profile'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded px-2.5 py-1.5 text-sm transition-colors ${
                    active
                      ? 'bg-slate-100 font-medium text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {user && (
            <span className="text-sm text-slate-600">
              {user.display_name || user.username}{' '}
              <span className="text-slate-400">({user.role})</span>
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
