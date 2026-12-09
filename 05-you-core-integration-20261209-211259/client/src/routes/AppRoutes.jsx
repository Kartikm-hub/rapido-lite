import { Routes, Route } from 'react-router-dom';
import Landing from '../pages/Landing';
import NotFound from '../pages/NotFound';
import RiderLayout from '../components/layout/RiderLayout';
import CaptainLayout from '../components/layout/CaptainLayout';
import AdminLayout from '../components/layout/AdminLayout';
import RiderHome from '../apps/rider/pages/RiderHome';
import CaptainHome from '../apps/captain/pages/CaptainHome';
import AdminDashboard from '../apps/admin/pages/AdminDashboard';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/rider" element={<RiderLayout />}><Route index element={<RiderHome />} /></Route>
      <Route path="/captain" element={<CaptainLayout />}><Route index element={<CaptainHome />} /></Route>
      <Route path="/admin" element={<AdminLayout />}><Route index element={<AdminDashboard />} /></Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
