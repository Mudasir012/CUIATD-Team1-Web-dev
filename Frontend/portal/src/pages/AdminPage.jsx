import { useEffect, useState } from 'react';
import { portalApi } from '../api/portalApi';

export default function AdminPage() {
  const [adminData, setAdminData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    portalApi
      .admin()
      .then((data) => {
        if (active) setAdminData(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Access denied');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-xl font-semibold text-slate-900">Admin Console</h1>
      <p className="mt-1 text-sm text-slate-600">
        Restricted to users with the administrator role.
      </p>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Checking authorization...</p>
      ) : error ? (
        <div className="mt-6 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="mt-6 rounded border border-slate-200 bg-white p-6">
          <div className="font-mono text-sm font-medium text-slate-900">
            {adminData?.marker || 'ADMIN_PANEL_ACCESS_GRANTED'}
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {adminData?.message || 'Administrative access verified.'}
          </p>
        </div>
      )}
    </main>
  );
}
