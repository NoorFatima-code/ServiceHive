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
          <NavLink to="/services" onClick={() => setMenuOpen(false)}>Services</NavLink>
          <NavLink to="/workers" onClick={() => setMenuOpen(false)}>Find a professional</NavLink>
          <NavLink to="/marketplace" onClick={() => setMenuOpen(false)}>How it works</NavLink>
          {user?.role === 'worker'
            ? <NavLink to="/worker" onClick={() => setMenuOpen(false)}>My workspace</NavLink>
            : !user && <NavLink to="/register?role=worker" onClick={() => setMenuOpen(false)}>For professionals</NavLink>}
          <div className="mobile-nav-actions">
            {user
              ? <>
                <Button to={workspacePathForRole(user.role)}>{user.fullName || 'My workspace'}</Button>
                <Button onClick={handleLogout} variant="ghost">Log out <LogOut size={15} /></Button>
              </>
              : <>
                <Button to="/login" variant="ghost">Log in</Button>
                <Button to="/register">Join us <ArrowRight size={16} /></Button>
              </>}
          </div>
        </nav>
        <div className="nav-actions">
          {user
            ? <>
              <Button to={workspacePathForRole(user.role)} size="sm">My workspace</Button>
              <Button onClick={handleLogout} variant="ghost" size="sm">Log out</Button>
            </>
            : <>
              <Button to="/login" variant="ghost" size="sm">Log in</Button>
              <Button to="/register" size="sm">Join us <ArrowRight size={15} /></Button>
            </>}
        </div>
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-controls="main-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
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
        <p>Good help, close to home.<br />Find trusted professionals near you.</p>
        <div className="footer-location"><span className="pulse-dot" /> Currently serving Wah Cantt</div>
      </div>
      <div className="footer-links">
        <div>
          <b>Explore</b>
          <Link to="/services">Services</Link>
          <Link to="/packages">Monthly packages</Link>
          <Link to="/workers">Find a professional</Link>
          <Link to="/marketplace">How it works</Link>
        </div>
        {(!user || user.role === 'worker') && <div>
          <b>{user?.role === 'worker' ? 'Workspace' : 'For professionals'}</b>
          {user
            ? <Link to="/worker">My workspace</Link>
            : <Link to="/register?role=worker">Join as an employee</Link>}
        </div>}
        <div>
          <b>Company</b>
          <Link to="/marketplace">About Service Hive</Link>
        </div>
      </div>
    </div>
    <div className="container footer-bottom">
      <span>© 2026 Service Hive. Made for better homes.</span>
      <span>Privacy <span className="footer-separator">·</span> Terms</span>
    </div>
  </footer>
}
