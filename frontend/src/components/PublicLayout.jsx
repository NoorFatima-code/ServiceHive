import { LanguageSwitch, t } from '../i18n'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, ArrowRight, LogOut } from 'lucide-react'
import { Button, Logo } from './ui'
import { authApi, authChangeEvent, getStoredUser, workspacePathForRole } from '../services/authApi'

export function PublicLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [user, setUser] = useState(getStoredUser)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser())
    window.addEventListener(authChangeEvent, syncUser)
    window.addEventListener('storage', syncUser)
    return () => {
      window.removeEventListener(authChangeEvent, syncUser)
      window.removeEventListener('storage', syncUser)
    }
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  const handleLogout = () => {
    authApi.logout()
    setMenuOpen(false)
    navigate('/marketplace', { replace: true })
  }

  return <div className="site-shell">
    <header className="public-header">
      <div className="container nav-inner">
        <Logo />
        <nav id="main-navigation" className={`main-nav ${menuOpen ? 'nav-open' : ''}`}>
          <NavLink to="/services" onClick={() => setMenuOpen(false)}>{t("Services")}</NavLink>
          <NavLink to="/workers" onClick={() => setMenuOpen(false)}>{t("Find a professional")}</NavLink>
          <NavLink to="/marketplace" onClick={() => setMenuOpen(false)}>{t("How it works")}</NavLink>
          {user?.role === 'worker'
            ? <NavLink to="/worker" onClick={() => setMenuOpen(false)}>{t("My workspace")}</NavLink>
            : !user && <NavLink to="/register?role=worker" onClick={() => setMenuOpen(false)}>{t("For professionals")}</NavLink>}
          <div className="mobile-nav-actions">
            <LanguageSwitch />
            {user
              ? <>
                <Button to={workspacePathForRole(user.role)}>{user.fullName || t('My workspace')}</Button>
                <Button onClick={handleLogout} variant="ghost">{t("Log out")} <LogOut size={15} /></Button>
              </>
              : <>
                <Button to="/login" variant="ghost">{t("Log in")}</Button>
                <Button to="/register">{t("Join us")} <ArrowRight size={16} /></Button>
              </>}
          </div>
        </nav>
        <div className="nav-actions">
          <LanguageSwitch />
          {user
            ? <>
              <Button to={workspacePathForRole(user.role)} size="sm">{t("My workspace")}</Button>
              <Button onClick={handleLogout} variant="ghost" size="sm">{t("Log out")}</Button>
            </>
            : <>
              <Button to="/login" variant="ghost" size="sm">{t("Log in")}</Button>
              <Button to="/register" size="sm">{t("Join us")} <ArrowRight size={15} /></Button>
            </>}
        </div>
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-controls="main-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? t('Close navigation menu') : t('Open navigation menu')}
        >{menuOpen ? <X /> : <Menu />}</button>
      </div>
    </header>
    <main>{children || <Outlet />}</main>
    <Footer user={user} />
  </div>
}

function Footer({ user }) {
  return <footer className="site-footer">
    <div className="container footer-top">
      <div className="footer-brand">
        <Logo dark />
        <p>{t("Good help, close to home.")}<br />{t("Find trusted professionals near you.")}</p>
        <div className="footer-location"><span className="pulse-dot" /> {t("Currently serving Wah Cantt")}</div>
      </div>
      <div className="footer-links">
        <div>
          <b>{t("Explore")}</b>
          <Link to="/services">{t("Services")}</Link>
          <Link to="/packages">{t("Monthly packages")}</Link>
          <Link to="/workers">{t("Find a professional")}</Link>
          <Link to="/marketplace">{t("How it works")}</Link>
        </div>
        {(!user || user.role === 'worker') && <div>
          <b>{user?.role === 'worker' ? t('Workspace') : t('For professionals')}</b>
          {user
            ? <Link to="/worker">{t("My workspace")}</Link>
            : <Link to="/register?role=worker">{t("Join as an employee")}</Link>}
        </div>}
        <div>
          <b>{t("Company")}</b>
          <Link to="/marketplace">{t("About Service Hive")}</Link>
        </div>
      </div>
    </div>
    <div className="container footer-bottom">
      <span>{t("© 2026 Service Hive. Made for better homes.")}</span>
      <span>{t("Privacy")} <span className="footer-separator">·</span> {t("Terms")}</span>
    </div>
  </footer>
}
