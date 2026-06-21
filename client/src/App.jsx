import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Explore from './pages/Explore';
import AdDetail from './pages/AdDetail';
import Packages from './pages/Packages';
import Login from './pages/Login';
import Register from './pages/Register';
import ClientDashboard from './pages/ClientDashboard';
import ModeratorPanel from './pages/ModeratorPanel';
import AdminPanel from './pages/AdminPanel';
import Analytics from './pages/Analytics';
import SystemHealth from './pages/SystemHealth';
import StaticPage from './pages/StaticPage';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/ads/:slug" element={<AdDetail />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/faq" element={<StaticPage title="FAQ" />} />
        <Route path="/contact" element={<StaticPage title="Contact" body="Email: support@adflow.test" />} />
        <Route path="/terms" element={<StaticPage title="Terms of Service" />} />
        <Route path="/privacy" element={<StaticPage title="Privacy Policy" />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={['client']}>
              <ClientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/moderator"
          element={
            <ProtectedRoute roles={['moderator', 'admin', 'super_admin']}>
              <ModeratorPanel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin', 'super_admin']}>
              <AdminPanel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute roles={['admin', 'super_admin']}>
              <Analytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/health"
          element={
            <ProtectedRoute roles={['admin', 'super_admin']}>
              <SystemHealth />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Layout>
  );
}
