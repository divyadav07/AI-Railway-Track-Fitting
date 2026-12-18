import { Routes, Route } from "react-router-dom";
import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import AdminDashboard from "./pages/dashboard/AdminDashboard.jsx";
import InspectorDashboard from "./pages/dashboard/InspectorDashboard.jsx";
import UsersPage from "./pages/dashboard/UsersPage.jsx";
import SettingsPage from "./pages/dashboard/SettingsPage.jsx";
import MaintenancePage from "./pages/dashboard/MaintenancePage.jsx";
import AlertsPage from "./pages/dashboard/AlertsPage.jsx";
import ReportsPage from "./pages/dashboard/ReportsPage.jsx";
import AssetsPage from "./pages/assets/AssetsPage.jsx";
import AssetDetailPage from "./pages/assets/AssetDetailPage.jsx";
import InspectionsPage from "./pages/inspections/InspectionsPage.jsx";
import InspectionDetailPage from "./pages/inspections/InspectionDetailPage.jsx";
import NewInspectionPage from "./pages/inspections/NewInspectionPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Admin Routes */}
      <Route path="/dashboard/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/admin/assets" element={<ProtectedRoute role="admin"><AssetsPage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/assets/:id" element={<ProtectedRoute role="admin"><AssetDetailPage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/inspections" element={<ProtectedRoute role="admin"><InspectionsPage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/inspections/new" element={<ProtectedRoute role="admin"><NewInspectionPage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/inspections/:id" element={<ProtectedRoute role="admin"><InspectionDetailPage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/maintenance" element={<ProtectedRoute role="admin"><MaintenancePage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/alerts" element={<ProtectedRoute role="admin"><AlertsPage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/users" element={<ProtectedRoute role="admin"><UsersPage /></ProtectedRoute>} />
      <Route path="/dashboard/admin/reports" element={<ProtectedRoute role="admin"><ReportsPage role="admin" /></ProtectedRoute>} />
      <Route path="/dashboard/admin/settings" element={<ProtectedRoute role="admin"><SettingsPage role="admin" /></ProtectedRoute>} />

      {/* Inspector Routes */}
      <Route path="/dashboard/inspector" element={<ProtectedRoute role="inspector"><InspectorDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/assets" element={<ProtectedRoute role="inspector"><AssetsPage role="inspector" /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/assets/:id" element={<ProtectedRoute role="inspector"><AssetDetailPage role="inspector" /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/inspections" element={<ProtectedRoute role="inspector"><InspectionsPage role="inspector" /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/inspections/new" element={<ProtectedRoute role="inspector"><NewInspectionPage /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/inspections/:id" element={<ProtectedRoute role="inspector"><InspectionDetailPage role="inspector" /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/alerts" element={<ProtectedRoute role="inspector"><AlertsPage role="inspector" /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/maintenance" element={<ProtectedRoute role="inspector"><MaintenancePage role="inspector" /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/reports" element={<ProtectedRoute role="inspector"><ReportsPage role="inspector" /></ProtectedRoute>} />
      <Route path="/dashboard/inspector/settings" element={<ProtectedRoute role="inspector"><SettingsPage role="inspector" /></ProtectedRoute>} />
    </Routes>
  );
}
