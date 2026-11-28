import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { portalApi } from './api/portalApi';
import AppShell from './components/AppShell';
import AdminPage from './pages/AdminPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    portalApi
      .me()
      .then((data) => setUser(data.user || data))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E9ECEF] text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  const withShell = (node) =>
    user ? (
      <AppShell user={user} onLogout={() => setUser(null)}>
        {node}
      </AppShell>
    ) : (
      <Navigate to="/login" replace />
    );

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={setUser} />}
        />
        <Route path="/dashboard" element={withShell(<DashboardPage user={user} />)} />
        <Route path="/profile/:id" element={withShell(<ProfilePage />)} />
        <Route path="/search" element={withShell(<SearchPage />)} />
        <Route path="/admin" element={withShell(<AdminPage />)} />
        <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
