import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  LogOut,
  Search,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { portalApi } from '../api/portalApi';

const DIRECTORY_PREVIEW = [
  { id: 1, name: 'Alice Morgan', role: 'user', username: 'alice' },
  { id: 2, name: 'Bob Carter', role: 'user', username: 'bob' },
  { id: 3, name: 'System Administrator', role: 'admin', username: 'admin' },
];

export default function AppShell({ user, onLogout, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [railFilter, setRailFilter] = useState('');

  const handleLogout = async () => {
    try {
      await portalApi.logout();
    } catch {
      // Ignore if session already expired
    }
    onLogout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Home', icon: LayoutGrid },
    { to: `/profile/${user?.id || 1}`, label: 'Profile', icon: User, matchPrefix: '/profile' },
    { to: '/search', label: 'Directory', icon: Search },
    { to: '/admin', label: 'Admin', icon: Shield },
  ];

  const filteredDirectory = DIRECTORY_PREVIEW.filter(
    (item) =>
      item.name.toLowerCase().includes(railFilter.toLowerCase()) ||
      item.username.toLowerCase().includes(railFilter.toLowerCase())
  );

  const initials = (user?.display_name || user?.username || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen w-full bg-[#F7F7F8]">
      {/* Left Sidebar */}
        <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-200/70 bg-[#F7F7F8] p-4 md:flex">
          <div>
            <Link to="/dashboard" className="flex items-center gap-2.5 px-2.5 py-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#111827] text-xs font-semibold text-white">
                EP
              </div>
              <span className="text-sm font-semibold tracking-tight text-slate-900">
                Employee Portal
              </span>
            </Link>

            <nav className="mt-5 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.matchPrefix
                  ? location.pathname.startsWith(item.matchPrefix)
                  : location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors ${
                      active
                        ? 'bg-white font-medium text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-slate-500" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-7 px-3">
              <p className="text-xs font-medium text-slate-400">Records</p>
              <div className="mt-2 space-y-1">
                {DIRECTORY_PREVIEW.map((emp) => (
                  <Link
                    key={emp.id}
                    to={`/profile/${emp.id}`}
                    className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs text-slate-600 hover:bg-white/70 hover:text-slate-900"
                  >
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{emp.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom User Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-medium text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-900">
                  {user?.display_name || user?.username}
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  @{user?.username} · {user?.role}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <LogOut className="h-3 w-3" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Center Main Canvas */}
        <div className="flex min-w-0 flex-1 flex-col bg-[#FAFAFB]">
          {/* Mobile top bar */}
          <div className="flex items-center justify-between border-b border-slate-200/70 bg-white px-4 py-3 md:hidden">
            <Link to="/dashboard" className="text-sm font-semibold text-slate-900">
              Employee Portal
            </Link>
            <div className="flex items-center gap-2 text-xs">
              <Link to="/dashboard" className="rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-100">
                Home
              </Link>
              <Link to={`/profile/${user?.id || 1}`} className="rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-100">
                Profile
              </Link>
              <Link to="/search" className="rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-100">
                Search
              </Link>
              <Link to="/admin" className="rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-100">
                Admin
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full bg-[#111827] px-2.5 py-1 text-white"
              >
                Out
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 sm:p-8">{children}</div>
        </div>

        {/* Right Rail */}
        <aside className="hidden w-72 shrink-0 flex-col justify-between border-l border-slate-200/70 bg-white p-4 lg:flex">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Directory</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {DIRECTORY_PREVIEW.length}
              </span>
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={railFilter}
                onChange={(e) => setRailFilter(e.target.value)}
                placeholder="Filter staff..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-300 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {filteredDirectory.map((emp) => (
                <Link
                  key={emp.id}
                  to={`/profile/${emp.id}`}
                  className="block py-3 transition-colors hover:bg-slate-50/70"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-900">{emp.name}</span>
                    <span className="text-[11px] text-slate-400">#{emp.id}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    @{emp.username} · {emp.role}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <Link
            to="/search"
            className="flex w-full items-center justify-center rounded-full bg-[#111827] px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Open directory search
          </Link>
        </aside>
    </div>
  );
}
