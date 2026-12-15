import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Button, Eyebrow, Field, SelectField } from '../components/ui'
import { AuthPage } from './PublicPages'
import { authApi, getStoredUser, workspacePathForRole } from '../services/authApi'
import { marketplaceApi } from '../services/marketplaceApi'
import { workersApi } from '../services/workersApi'

const roleLabels = { customer: 'Client', worker: 'Employee', admin: 'Admin' }

function getRole(searchParams) {
  const requestedRole = searchParams.get('role')
  return requestedRole === 'worker' || requestedRole === 'admin' ? requestedRole : 'customer'
}

function roleTitle(role) {
  if (role === 'customer') return <>Home help,<br /><em>without the chase.</em></>
  if (role === 'worker') return <>Your skills,<br /><em>more visible.</em></>
  return <>One place to<br /><em>run the platform.</em></>
}

export function RoleLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const role = getRole(searchParams)
  const existingUser = getStoredUser()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setLoading(true)
    try {
      const { user } = await authApi.login({
        email: form.get('email'),
        password: form.get('password'),
      })
      if (user.role !== role) {
        authApi.logout()
        throw new Error(`This account is registered as ${roleLabels[user.role] || user.role}. Choose that workspace to continue.`)
      }
      const returnTo = location.state?.from
      const safeReturnTo = typeof returnTo === 'string' &&
        returnTo.startsWith('/') &&
        !returnTo.startsWith('//') &&
        !/^\/(login|register)(?:[/?#]|$)/.test(returnTo)
      navigate(safeReturnTo ? returnTo : workspacePathForRole(user.role), { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  if (existingUser) return <Navigate to={workspacePathForRole(existingUser.role)} replace />

  return <AuthPage asideTitle={roleTitle(role)}>
    <div className="form-card role-auth-card">
      <Link className="role-switch-link" to="/">← Change selected role</Link>
      <Eyebrow>{roleLabels[role]} sign in</Eyebrow>
      <h2>Welcome back.</h2>
      <p>Sign in to your {roleLabels[role].toLowerCase()} workspace.</p>
      <form className="auth-form" onSubmit={submit}>
        <Field label="Email address" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
        <Field label="Password" name="password" type="password" placeholder="Your password" autoComplete="current-password" required />
        {error && <small className="field-error"><CheckCircle2 size={13} /> {error}</small>}
        <Button type="submit" className="form-submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'} <ArrowRight size={15} />
        </Button>
      </form>
      {role === 'admin'
        ? <p className="form-note">Admin accounts are created by the platform owner.</p>
        : <p className="form-note">New here? <Link to={`/register?role=${role}`}>Create a {roleLabels[role].toLowerCase()} account</Link></p>}
    </div>
  </AuthPage>
}

export function RoleRegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const role = getRole(searchParams)
  const [categories, setCategories] = useState([])
  const [workerApplicationAvailable, setWorkerApplicationAvailable] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const existingUser = getStoredUser()

  useEffect(() => {
    if (role !== 'worker') return
    Promise.all([marketplaceApi.categories(), workersApi.applicationStatus()])
      .then(([categoryData, applicationStatus]) => {
        setCategories(categoryData)
        setWorkerApplicationAvailable(applicationStatus.available)
      })
      .catch((requestError) => setError(requestError.message))
  }, [role])

  if (existingUser) return <Navigate to={workspacePathForRole(existingUser.role)} replace />
  if (role === 'admin') return <Navigate to="/login?role=admin" replace />

  const submit = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setLoading(true)
    try {
      await authApi.register({
        fullName: form.get('fullName'),
        email: form.get('email'),
        phone: form.get('phone'),
        password: form.get('password'),
        role,
        city: form.get('city') || '',
        address: form.get('address') || '',
      })
      if (role === 'worker') {
        await workersApi.apply({
          categoryId: form.get('categoryId'),
          cnic: form.get('cnic'),
          serviceArea: form.get('serviceArea'),
        })
      }
      navigate(workspacePathForRole(role), { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return <AuthPage asideTitle={roleTitle(role)}>
    <div className="form-card role-auth-card">
      <Link className="role-switch-link" to="/">← Change selected role</Link>
      <Eyebrow>Create {roleLabels[role]} account</Eyebrow>
      <h2>{role === 'worker' ? 'Start your professional application.' : 'Create your account.'}</h2>
      <p>{role === 'worker'
        ? 'Your profile stays private until an admin approves your application.'
        : 'Create a customer account to find and book local professionals.'}</p>
      <form className="auth-form" onSubmit={submit}>
        <Field label="Full name" name="fullName" placeholder="Your name" autoComplete="name" required />
        <Field label="Phone number" name="phone" placeholder="0300 1234567" autoComplete="tel" required />
        <Field label="Email address" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
        {role === 'worker' && <>
          {!workerApplicationAvailable && <p className="field-error">Worker applications are unavailable until the server’s CNIC encryption key is configured.</p>}
          <Field label="CNIC number" name="cnic" placeholder="XXXXX-XXXXXXX-X" required />
          <SelectField label="Primary service" name="categoryId" required options={[
            { value: '', label: 'Choose a category' },
            ...categories.map((category) => ({ value: category._id, label: category.name })),
          ]} />
          <Field label="Service area" name="serviceArea" placeholder="e.g. Wah Cantt" required />
          <Field label="City" name="city" placeholder="City" required />
        </>}
        <Field label="Create a password" name="password" type="password" placeholder="At least 6 characters" autoComplete="new-password" minLength="6" required />
        {error && <small className="field-error"><CheckCircle2 size={13} /> {error}</small>}
        <Button type="submit" className="form-submit" disabled={loading || (role === 'worker' && (!categories.length || !workerApplicationAvailable))}>
          {loading ? 'Creating account…' : 'Create account'} <ArrowRight size={15} />
        </Button>
      </form>
      <p className="form-note">Already have an account? <Link to={`/login?role=${role}`}>Sign in as {roleLabels[role]}</Link></p>
    </div>
  </AuthPage>
}
