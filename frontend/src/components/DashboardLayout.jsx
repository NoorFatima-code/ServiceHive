import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Menu, Search, X } from 'lucide-react'
import { Avatar, Icon, Logo } from './ui'
import { authApi } from '../services/authApi'

const navGroups = {
  customer: [
    { label: 'Overview', to: '/customer', icon: 'LayoutDashboard', end: true },
    { label: 'Find workers', to: '/customer/find-workers', icon: 'Search' },
    { label: 'My bookings', to: '/customer/bookings', icon: 'CalendarDays' },
    { label: 'Payments', to: '/customer/payments', icon: 'WalletCards' },
    { label: 'Subscriptions', to: '/customer/subscriptions', icon: 'Package' },
    { label: 'Reviews', to: '/customer/reviews', icon: 'Star' },
    { label: 'Complaints', to: '/customer/complaints', icon: 'MessageSquareWarning' },
    { label: 'Notifications', to: '/customer/notifications', icon: 'Bell' },
  ],
  worker: [
    { label: 'Overview', to: '/worker', icon: 'LayoutDashboard', end: true },
    { label: 'My profile', to: '/worker/profile', icon: 'UserRound' },
    { label: 'Manage services', to: '/worker/services', icon: 'BriefcaseBusiness' },
    { label: 'Booking requests', to: '/worker/requests', icon: 'Inbox' },
    { label: 'Booking history', to: '/worker/history', icon: 'CalendarDays' },
    { label: 'Reviews', to: '/worker/reviews', icon: 'Star' },
    { label: 'Payment records', to: '/worker/payments', icon: 'WalletCards' },
    { label: 'Notifications', to: '/worker/notifications', icon: 'Bell' },
  ],
  admin: [
    { label: 'Overview', to: '/admin', icon: 'LayoutDashboard', end: true },
    { label: 'Clients', to: '/admin/customers', icon: 'Users' },
    { label: 'Workers', to: '/admin/workers', icon: 'HardHat' },
    { label: 'Approvals', to: '/admin/approvals', icon: 'BadgeCheck' },
    { label: 'Categories', to: '/admin/categories', icon: 'Layers3' },
    { label: 'Packages', to: '/admin/packages', icon: 'Package' },
    { label: 'Subscriptions', to: '/admin/subscriptions', icon: 'CreditCard' },
    { label: 'Bookings', to: '/admin/bookings', icon: 'CalendarDays' },
    { label: 'Complaints', to: '/admin/complaints', icon: 'MessageSquareWarning' },
    { label: 'Reports', to: '/admin/reports', icon: 'ChartNoAxesCombined' },
  ],
}

const workspaceNames = { customer: 'Client workspace', worker: 'Employee workspace', admin: 'Admin console' }

export function DashboardLayout({ role, children }) {
  const [open, setOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    if (!localStorage.getItem('token')) {
      setLoading(false)
      return () => { active = false }
    }
    setLoading(true)
    authApi.getProfile()
      .then((profile) => { if (active) setUser(profile) })
      .catch(() => {
        if (active) {
          authApi.logout()
          setUser(null)
        }
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [role, location.pathname])

  if (loading) return <div className="dashboard-content"><p>Loading your workspace…</p></div>
  if (!user) return <Navigate to={`/login?role=${role}`} replace state={{ from: location.pathname }} />
  if (user.role !== role) {
    const destination = user.role === 'admin' ? '/admin' : user.role === 'worker' ? '/worker' : '/customer'
    return <Navigate to={destination} replace />
  }

  const displayName = user.fullName || user.email || 'Account'
  const handleLogout = () => {
    authApi.logout()
    navigate('/marketplace', { replace: true })
  }

  return <div className={`dashboard-shell dashboard-${role}`}>
    <aside className={`dashboard-sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-head"><Logo dark /><button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button></div>
      <div className="workspace-switch"><span className="workspace-kicker">Workspace</span><div><span>{workspaceNames[role]}</span><ChevronDown size={14} /></div></div>
      <nav className="dashboard-nav">{navGroups[role].map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `dashboard-link ${isActive ? 'dashboard-link-active' : ''}`} onClick={() => setOpen(false)}><Icon name={item.icon} size={18} /><span>{item.label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom">
        <Link to={role === 'customer' ? '/customer/settings' : `/${role}`} className="dashboard-link"><Icon name="Settings2" size={18} /><span>Settings</span></Link>
        <Link to="/marketplace" className="dashboard-link"><Icon name="ArrowLeft" size={18} /><span>Back to marketplace</span></Link>
        <div className="sidebar-tip"><span className="tip-icon">✦</span><div><b>{role === 'worker' ? 'Keep your profile fresh' : 'Need a hand?'}</b><p>{role === 'worker' ? 'Complete profiles get more bookings.' : 'Our team is here if something feels off.'}</p></div></div>
      </div>
    </aside>
    <div className="dashboard-main">
      <header className="dashboard-topbar">
        <button className="dashboard-menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
        <div className="topbar-search"><Search size={17} /><input placeholder={role === 'admin' ? 'Search users, bookings or IDs' : 'Search your workspace'} /></div>
        <div className="topbar-actions"><Link className="icon-button" to={`/${role}/notifications`} aria-label="Notifications"><Bell size={19} /></Link><span className="topbar-divider" /><div className="profile-chip"><Avatar name={displayName} image={user.profileImage} size="sm" tone={role === 'admin' ? 'orange' : 'navy'} /><span><b>{displayName}</b><small>{user.email}</small></span></div><button className="icon-button" onClick={handleLogout} aria-label="Log out" title="Log out"><LogOut size={17} /></button></div>
      </header>
      <div className="dashboard-content">{children}</div>
    </div>
  </div>
}
