import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import useAuth from './store/auth.js';
import RequireAuth from './components/RequireAuth.jsx';

import Login from './apps/auth/Login.jsx';
import Register from './apps/auth/Register.jsx';

import RiderHome from './apps/rider/Home.jsx';
import RiderEstimate from './apps/rider/Estimate.jsx';
import RiderActiveRide from './apps/rider/ActiveRide.jsx';
import RiderHistory from './apps/rider/History.jsx';
import RiderWallet from './apps/rider/Wallet.jsx';

import CaptainHome from './apps/captain/Home.jsx';
import CaptainOnboarding from './apps/captain/Onboarding.jsx';
import CaptainActiveRide from './apps/captain/ActiveRide.jsx';
import CaptainEarnings from './apps/captain/Earnings.jsx';

import AdminConsole from './apps/admin/Console.jsx';
import TrackPage from './apps/Track.jsx';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'RIDER') return <Navigate to="/rider" replace />;
  if (user.role === 'CAPTAIN') return <Navigate to="/captain" replace />;
  return <Navigate to="/admin" replace />;
}

export default function App() {
  const bootstrap = useAuth((s) => s.bootstrap);
  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/track/:token" element={<TrackPage />} />

      <Route element={<RequireAuth roles={['RIDER']} />}>
        <Route path="/rider" element={<RiderHome />} />
        <Route path="/rider/estimate" element={<RiderEstimate />} />
        <Route path="/rider/ride/:id?" element={<RiderActiveRide />} />
        <Route path="/rider/history" element={<RiderHistory />} />
        <Route path="/rider/wallet" element={<RiderWallet />} />
      </Route>

      <Route element={<RequireAuth roles={['CAPTAIN']} />}>
        <Route path="/captain" element={<CaptainHome />} />
        <Route path="/captain/onboarding" element={<CaptainOnboarding />} />
        <Route path="/captain/ride/:id?" element={<CaptainActiveRide />} />
        <Route path="/captain/earnings" element={<CaptainEarnings />} />
      </Route>

      <Route element={<RequireAuth roles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminConsole />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
