import { t } from '../i18n'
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
  if (role === 'customer') return <>{t("Home help,")}<br /><em>{t("without the chase.")}</em></>
  if (role === 'worker') return <>{t("Your skills,")}<br /><em>{t("more visible.")}</em></>
  return <>{t("One place to")}<br /><em>{t("run the platform.")}</em></>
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
        throw new Error(t('This account is registered as {role}. Choose that workspace to continue.', { role: t(roleLabels[user.role] || user.role) }))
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
      <Link className="role-switch-link" to="/">{t("← Change selected role")}</Link>
      <Eyebrow>{t('{role} sign in', { role: t(roleLabels[role]) })}</Eyebrow>
      <h2>{t("Welcome back.")}</h2>
      <p>{t('Sign in to your {role} workspace.', { role: t(roleLabels[role].toLowerCase()) })}</p>
      <form className="auth-form" onSubmit={submit}>
        <Field label={t("Email address")} name="email" type="email" placeholder={t("you@example.com")} autoComplete="email" required />
        <Field label={t("Password")} name="password" type="password" placeholder={t("Your password")} autoComplete="current-password" required />
        {error && <small className="field-error"><CheckCircle2 size={13} /> {t(error)}</small>}
        <Button type="submit" className="form-submit" disabled={loading}>
          {loading ? t('Signing in…') : t('Sign in')} <ArrowRight size={15} />
        </Button>
      </form>
      {role === 'admin'
        ? <p className="form-note">{t("Admin accounts are created by the platform owner.")}</p>
        : <p className="form-note">{t("New here?")} <Link to={`/register?role=${role}`}>{t('Create a {role} account', { role: t(roleLabels[role].toLowerCase()) })}</Link></p>}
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
      <Link className="role-switch-link" to="/">{t("← Change selected role")}</Link>
      <Eyebrow>{t('Create {role} account', { role: t(roleLabels[role]) })}</Eyebrow>
      <h2>{role === 'worker' ? t('Start your professional application.') : t('Create your account.')}</h2>
      <p>{role === 'worker'
        ? t('Your profile stays private until an admin approves your application.')
        : t('Create a customer account to find and book local professionals.')}</p>
      <form className="auth-form" onSubmit={submit}>
        <Field label={t("Full name")} name="fullName" placeholder={t("Your name")} autoComplete="name" required />
        <Field label={t("Phone number")} name="phone" placeholder="0300 1234567" autoComplete="tel" required />
        <Field label={t("Email address")} name="email" type="email" placeholder={t("you@example.com")} autoComplete="email" required />
        {role === 'worker' && <>
          {!workerApplicationAvailable && <p className="field-error">{t("Worker applications are unavailable until the server’s CNIC encryption key is configured.")}</p>}
          <Field label={t("CNIC number")} name="cnic" placeholder={t("XXXXX-XXXXXXX-X")} required />
          <SelectField label={t("Primary service")} name="categoryId" required options={[
            { value: '', label: t('Choose a category') },
            ...categories.map((category) => ({ value: category._id, label: category.name })),
          ]} />
          <Field label={t("Service area")} name="serviceArea" placeholder={t("e.g. Wah Cantt")} required />
          <Field label={t("City")} name="city" placeholder={t("City")} required />
        </>}
        <Field label={t("Create a password")} name="password" type="password" placeholder={t("At least 6 characters")} autoComplete="new-password" minLength="6" required />
        {error && <small className="field-error"><CheckCircle2 size={13} /> {t(error)}</small>}
        <Button type="submit" className="form-submit" disabled={loading || (role === 'worker' && (!categories.length || !workerApplicationAvailable))}>
          {loading ? t('Creating account…') : t('Create account')} <ArrowRight size={15} />
        </Button>
      </form>
      <p className="form-note">{t("Already have an account?")} <Link to={`/login?role=${role}`}>{t('Sign in as {role}', { role: t(roleLabels[role]) })}</Link></p>
    </div>
  </AuthPage>
}
