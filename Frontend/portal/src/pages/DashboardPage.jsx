import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { portalApi } from '../api/portalApi';

export default function DashboardPage({ user }) {
  const [dashboard, setDashboard] = useState(null);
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

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-600">
        Signed in to the internal employee directory.
      </p>

      {error && (
        <div className="mt-4 rounded border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          {error}
        </div>
      )}

      <div className="mt-6 rounded border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-medium text-slate-900">Account details</h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Display name</dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-900">
              {current?.display_name || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Username</dt>
            <dd className="mt-0.5 font-mono text-sm text-slate-900">
              {current?.username || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Role</dt>
            <dd className="mt-0.5 text-sm text-slate-900">{current?.role || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Email</dt>
            <dd className="mt-0.5 text-sm text-slate-900">{current?.email || '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to={`/profile/${current?.id || 1}`}
          className="rounded border border-slate-200 bg-white p-5 hover:border-slate-300"
        >
          <div className="text-sm font-medium text-slate-900">My Profile</div>
          <p className="mt-1 text-xs text-slate-600">View employee record and marker.</p>
        </Link>
        <Link
          to="/search"
          className="rounded border border-slate-200 bg-white p-5 hover:border-slate-300"
        >
          <div className="text-sm font-medium text-slate-900">Directory Search</div>
          <p className="mt-1 text-xs text-slate-600">Query internal employee records.</p>
        </Link>
        <Link
          to="/admin"
          className="rounded border border-slate-200 bg-white p-5 hover:border-slate-300"
        >
          <div className="text-sm font-medium text-slate-900">Admin Console</div>
          <p className="mt-1 text-xs text-slate-600">Restricted administrative controls.</p>
        </Link>
      </div>
    </main>
  );
}
