import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUp, Search, Shield, User } from 'lucide-react';
import { portalApi } from '../api/portalApi';

export default function DashboardPage({ user }) {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [quickQuery, setQuickQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    portalApi
      .dashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load dashboard');
      });
    return () => {
      active = false;
    };
  }, []);

  const current = dashboard?.user || user;
  const firstName = (current?.display_name || current?.username || 'Employee').split(' ')[0];

  const handleQuickSearch = (e) => {
    e.preventDefault();
    navigate(`/search${quickQuery ? `?q=${encodeURIComponent(quickQuery)}` : ''}`);
  };

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col justify-between py-4">
      <div className="my-auto">
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Welcome, {firstName}!
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Signed in as {current?.display_name} ({current?.role})
          </p>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            {error}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link
            to={`/profile/${current?.id || 1}`}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-slate-300"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <User className="h-4 w-4" />
            </div>
            <div className="mt-4 text-sm font-semibold text-slate-900">My Profile</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              View your employee record and marker.
            </p>
          </Link>

          <Link
            to="/search"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-slate-300"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Search className="h-4 w-4" />
            </div>
            <div className="mt-4 text-sm font-semibold text-slate-900">Directory Search</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Find staff members by name or username.
            </p>
          </Link>

          <Link
            to="/admin"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-slate-300"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Shield className="h-4 w-4" />
            </div>
            <div className="mt-4 text-sm font-semibold text-slate-900">Admin Console</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Restricted administrative controls.
            </p>
          </Link>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-5">
          <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-slate-400">Username</dt>
              <dd className="mt-1 font-mono font-medium text-slate-800">{current?.username || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Role</dt>
              <dd className="mt-1 font-medium text-slate-800">{current?.role || '—'}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-400">Email</dt>
              <dd className="mt-1 text-slate-800">{current?.email || '—'}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Bottom command/search bar */}
      <form
        onSubmit={handleQuickSearch}
        className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-3"
      >
        <input
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder="Search employee directory by name or username..."
          className="w-full px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              to={`/profile/${current?.id || 1}`}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Profile
            </Link>
            <Link
              to="/admin"
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Admin
            </Link>
          </div>
          <button
            type="submit"
            aria-label="Search directory"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111827] text-white hover:bg-slate-800"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
