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
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Employee Profile</h1>
          <p className="mt-1 text-sm text-slate-500">Record ID #{id || 1}</p>
        </div>

        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((empId) => (
            <button
              key={empId}
              type="button"
              onClick={() => navigate(`/profile/${empId}`)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                String(id) === String(empId)
                  ? 'bg-[#111827] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6">
          <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-400">Employee ID</dt>
              <dd className="mt-1 font-mono text-sm text-slate-900">{profile?.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Username</dt>
              <dd className="mt-1 font-mono text-sm text-slate-900">{profile?.username}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Display name</dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">{profile?.display_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Email</dt>
              <dd className="mt-1 text-sm text-slate-900">{profile?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Role</dt>
              <dd className="mt-1 text-sm text-slate-900">{profile?.role}</dd>
            </div>
            {profile?.marker && (
              <div>
                <dt className="text-xs text-slate-400">Profile marker</dt>
                <dd className="mt-1 font-mono text-sm text-slate-900">{profile.marker}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
