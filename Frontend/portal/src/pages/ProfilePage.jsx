import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { portalApi } from '../api/portalApi';

export default function ProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    portalApi
      .profile(id || 1)
      .then((data) => {
        if (active) setProfile(data.profile || data);
      })
      .catch((err) => {
        if (active) {
          setProfile(null);
          setError(err.message || 'Unable to load profile');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Employee Profile</h1>
          <p className="mt-1 text-sm text-slate-600">Record ID: {id || 1}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Switch ID:</span>
          {[1, 2, 3].map((empId) => (
            <button
              key={empId}
              type="button"
              onClick={() => navigate(`/profile/${empId}`)}
              className={`rounded border px-2.5 py-1 text-xs font-medium ${
                String(id) === String(empId)
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              #{empId}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading profile...</p>
      ) : error ? (
        <div className="mt-6 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="mt-6 rounded border border-slate-200 bg-white p-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Employee ID</dt>
              <dd className="mt-0.5 font-mono text-sm text-slate-900">{profile?.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Username</dt>
              <dd className="mt-0.5 font-mono text-sm text-slate-900">{profile?.username}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Display name</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">{profile?.display_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="mt-0.5 text-sm text-slate-900">{profile?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Role</dt>
              <dd className="mt-0.5 text-sm text-slate-900">{profile?.role}</dd>
            </div>
            {profile?.marker && (
              <div>
                <dt className="text-xs text-slate-500">Profile marker</dt>
                <dd className="mt-0.5 font-mono text-sm text-slate-900">{profile.marker}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </main>
  );
}
