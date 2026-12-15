import { Navigate, Route, Routes } from 'react-router-dom'
import { PublicLayout } from './components/PublicLayout'
import { DashboardLayout } from './components/DashboardLayout'
import { HomePage, PackagesPage, RoleSelectPage, ServicesPage, WorkerProfilePage, WorkersPage } from './pages/PublicPages'
import { AdminDashboardPage, CustomerDashboardPage, NotificationsPage, WorkerDashboardPage } from './pages/DashboardPages'
import { RoleLoginPage, RoleRegisterPage } from './pages/RoleAuthPages'

export default function App() {
  return <Routes>
    <Route path="/" element={<RoleSelectPage />} />
    <Route element={<PublicLayout />}>
      <Route path="/marketplace" element={<HomePage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/packages" element={<PackagesPage />} />
      <Route path="/workers" element={<WorkersPage />} />
      <Route path="/workers/:workerId" element={<WorkerProfilePage />} />
      <Route path="/login" element={<RoleLoginPage />} />
      <Route path="/register" element={<RoleRegisterPage />} />
    </Route>
    <Route path="/customer" element={<DashboardLayout role="customer"><CustomerDashboardPage /></DashboardLayout>} />
    <Route path="/customer/*" element={<DashboardLayout role="customer"><CustomerDashboardPage /></DashboardLayout>} />
    <Route path="/worker" element={<DashboardLayout role="worker"><WorkerDashboardPage /></DashboardLayout>} />
    <Route path="/worker/*" element={<DashboardLayout role="worker"><WorkerDashboardPage /></DashboardLayout>} />
    <Route path="/admin" element={<DashboardLayout role="admin"><AdminDashboardPage /></DashboardLayout>} />
    <Route path="/admin/*" element={<DashboardLayout role="admin"><AdminDashboardPage /></DashboardLayout>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
