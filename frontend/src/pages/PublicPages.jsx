import { LanguageSwitch, locale, t } from '../i18n'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarDays, CheckCircle2, ChevronRight, MapPin, Search, ShieldCheck, UserRound, Wrench } from 'lucide-react'
import { Avatar, Badge, Button, CheckLine, EmptyState, Eyebrow, Field, Icon, Logo, Rating, SectionHeading, SelectField } from '../components/ui'
import { Toast } from '../components/Toast'
import { marketplaceApi } from '../services/marketplaceApi'
import { workersApi } from '../services/workersApi'
import { bookingsApi } from '../services/bookingsApi'
import { reviewsApi } from '../services/reviewsApi'
import { getStoredUser } from '../services/authApi'
import '../role-entry.css'

const roleOptions = [
  { id: 'customer', title: 'Client', icon: UserRound, summary: 'Find trusted local professionals and manage your home-service bookings.' },
  { id: 'worker', title: 'Employee', icon: Wrench, summary: 'Set up your professional profile, manage job requests, and track your work.' },
  { id: 'admin', title: 'Admin', icon: BriefcaseBusiness, summary: 'Review worker applications and oversee marketplace activity.' },
]
const parseCoordinates = (value) => {
  const parts = String(value).split(/[,\s]+/).filter(Boolean)
  if (parts.length !== 2) return null
  const [latitude, longitude] = parts.map(Number)
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null
  return { latitude, longitude }
}

export function RoleSelectPage() {
  const user = getStoredUser()
  if (user) return <Navigate to="/marketplace" replace />

  return <main className="role-entry">
    <header className="role-entry-header"><Logo /><div className="role-entry-header-actions"><LanguageSwitch /><span><ShieldCheck size={15} /> {t("Service Hive")}</span></div></header>
    <section className="role-entry-content">
      <div className="role-entry-intro"><span className="role-entry-step">{t("STEP 1 OF 2")} <i /></span><Eyebrow>{t("Welcome to Service Hive")}</Eyebrow><h1>{t("Choose how you’ll")}<br /><em>{t("use the platform.")}</em></h1><p>{t("Your role decides which workspace, tools, and next steps you’ll see.")}</p></div>
      <div className="role-entry-grid">{roleOptions.map(({ id, title, icon: RoleIcon, summary }) => <article className={`role-entry-card role-entry-${id}`} key={id}>
        <div className="role-entry-card-top"><span className="role-entry-icon"><RoleIcon size={21} /></span><span className="role-entry-number">{id === 'customer' ? '01' : id === 'worker' ? '02' : '03'}</span></div>
        <h2>{t(title)}</h2><p>{t(summary)}</p>
        <Link className="role-entry-continue" to={`/login?role=${id}`}>{t('Continue as {role}', { role: t(title) })}<ArrowRight size={16} /></Link>
        {id !== 'admin' ? <Link className="role-entry-register" to={`/register?role=${id}`}>{t("New here? Create an account")}</Link> : <span className="role-entry-register">{t("Admin access is provided by the platform owner.")}</span>}
      </article>)}</div>
      <div className="role-entry-note"><ShieldCheck size={16} /><span><b>{t("What happens next?")}</b> {t("Sign in or create an account. Employee profiles require admin approval.")}</span></div>
      <Link className="role-entry-marketplace" to="/marketplace">{t("Just browsing? Explore the marketplace")} <ArrowUpRight size={14} /></Link>
    </section>
  </main>
}

export function HomePage() {
  const [categories, setCategories] = useState([])
  const [workers, setWorkers] = useState([])
  const [packages, setPackages] = useState([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([marketplaceApi.categories(), workersApi.list(), marketplaceApi.packages()])
      .then(([categoryData, workerData, packageData]) => {
        setCategories(categoryData)
        setWorkers(workerData.slice(0, 3))
        setPackages(packageData)
      })
      .catch((requestError) => setError(requestError.message))
  }, [])

  const search = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    navigate(`/workers?${params.toString()}`)
  }

  return <>
    <section className="hero"><div className="container hero-grid"><div><Eyebrow>{t("Local help, made simple")}</Eyebrow><h1>{t("Good help,")}<br /><em>{t("close to home.")}</em></h1><p className="hero-copy">{t("Find trusted professionals for the jobs that keep your home running.")}</p><div className="hero-actions"><Button to="/workers" size="lg">{t("Find a professional")} <ArrowRight size={17} /></Button><span className="hero-note"><span /> {t("Browse approved professionals")}</span></div></div><div className="hero-visual"><div className="hero-route-line" /><div className="hero-visual-tag"><span className="tag-icon"><MapPin size={15} /></span><span><b>{t("Home services, made simple")}</b><small>{t("Find professionals near you")}</small></span></div><div className="hero-photo"><img src="/images/worker-hero.jpg" alt={t("Professional working on a home repair")} /></div><div className="hero-quote"><p>{t("“The right person for the job, without the guesswork.”")}</p><span>{t("Service Hive")}</span></div></div></div></section>
    <div className="container search-card"><form className="search-card-inner" onSubmit={search}><label className="search-field"><Search size={18} /><span><span>{t("What do you need?")}</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("e.g. fix a leaking tap")} /></span></label><label className="search-field"><MapPin size={18} /><span><span>{t("Where?")}</span><b>{t("Choose from professional service areas")}</b></span></label><label className="search-field"><CalendarDays size={18} /><span><span>{t("When?")}</span><b>{t("Choose a date after selecting a worker")}</b></span></label><Button type="submit">{t("Search")} <ArrowRight size={15} /></Button></form></div>
    <section className="section"><div className="container"><SectionHeading eyebrow={t("Start here")} title={t("A better way to get things done at home.")} copy={t("Browse service categories and choose a professional based on real profile information.")} action={{ label: t('See all services'), to: '/services' }} />{error && <p className="field-error">{t(error)}</p>}{categories.length ? <div className="category-grid">{categories.map((category) => <Link to={`/services?category=${category._id}`} className="category-card" key={category._id}><span className="category-icon tone-orange"><Icon name={category.icon || 'Wrench'} size={20} /></span><div><h3>{category.name}</h3><p>{t(category.description)}</p></div><div className="category-meta"><ArrowUpRight size={14} /></div></Link>)}</div> : !error && <p>{t("Loading categories…")}</p>}</div></section>
    <section className="section section-soft"><div className="container split-section"><div className="split-copy"><Eyebrow>{t("Built for real homes")}</Eyebrow><h2>{t("Good work should feel this easy.")}</h2><p>{t("Compare available services and professional profiles before you book.")}</p><ul className="feature-list"><CheckLine>{t("Approved professionals")}</CheckLine><CheckLine>{t("Service descriptions and price ranges")}</CheckLine><CheckLine>{t("Reviews from completed bookings")}</CheckLine></ul><Button to="/services" variant="secondary">{t("Explore services")} <ArrowRight size={16} /></Button></div><div className="editorial-visual"><div className="editorial-photo"><img src="/images/worker-plumber.jpg" alt={t("Professional plumber at work")} /></div><div className="editorial-card"><span className="mini-overline">{t("Book with confidence")}</span><strong>{t("Real profiles")}</strong><p>{t("Explore approved professionals and their listed services.")}</p><div className="bar"><span /></div></div></div></div></section>
    <section className="section"><div className="container"><SectionHeading eyebrow={t("Professionals")} title={t("Find someone for the job.")} copy={t("Profiles and services are loaded from the ServiceHive marketplace.")} action={{ label: t('Browse all'), to: '/workers' }} />{workers.length ? <div className="worker-grid">{workers.map((worker) => <WorkerCard worker={worker} key={worker._id} />)}</div> : !error && <p>{t("Loading professionals…")}</p>}</div></section>
    <section className="section section-soft package-highlight"><div className="container"><div className="split-section"><div className="split-copy"><Eyebrow>{t("Monthly home care")}</Eyebrow><h2>{t("Explore available packages.")}</h2><p>{t("Review package prices, duration, and included benefits.")}</p><Button to="/packages" variant="secondary">{t("Compare packages")} <ArrowRight size={16} /></Button></div><div className="dashboard-callout"><Eyebrow light>{t("Available plans")}</Eyebrow><h3>{packages.length ? t('{count} packages', { count: packages.length }) : t('Plans for your home')}</h3><p>{t("Package details are loaded from the marketplace.")}</p><Button to="/packages" variant="primary" size="sm">{t("View packages")} <ArrowRight size={14} /></Button></div></div></div></section>
  </>
}

export function WorkerCard({ worker }) {
  const user = worker.userDetails || {}
  const services = worker.services || []
  const minPrice = services.length ? Math.min(...services.map((service) => Number(service.minPrice) || 0)) : null
  const rating = worker.ratingSummary?.average || 0
  const reviewCount = worker.ratingSummary?.count || 0
  return <article className="worker-card"><div className="worker-card-image"><img src={user.profileImage || '/images/worker-hero.jpg'} alt={user.fullName || worker.profession} /><div className="image-badge"><Badge tone="success" dot>{t("Approved")}</Badge></div></div><div className="worker-card-body"><div className="worker-card-title"><div><h3><Link to={`/workers/${worker._id}`}>{user.fullName || t('Professional')}</Link></h3><p className="worker-card-role">{t(worker.profession)}</p></div><span className="verified-mark"><ShieldCheck size={13} /></span></div><div className="worker-card-meta"><Rating value={rating} reviews={reviewCount} /><span>{worker.experienceYears || 0} {t("years experience")}</span>{Number.isFinite(worker.distanceKm) && <span>{worker.distanceKm.toFixed(1)} {t("km away")}</span>}</div><div className="worker-card-footer"><span className="worker-price">{minPrice === null ? t('Contact for price') : `${t('PKR')} ${minPrice.toLocaleString()}`}<small>{t("starting price")}</small></span><Link className="text-link" to={`/workers/${worker._id}`}>{t("View profile")} <ArrowUpRight size={14} /></Link></div></div></article>
}

export function ServicesPage() {
  const [searchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [services, setServices] = useState([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([marketplaceApi.categories(), marketplaceApi.services()])
      .then(([categoryData, serviceData]) => {
        setCategories(categoryData)
        setServices(serviceData)
      })
      .catch((requestError) => setError(requestError.message))
  }, [])

  const categoryId = searchParams.get('category')
  const filteredCategories = categories.filter((category) =>
    (!categoryId || category._id === categoryId) &&
    `${category.name} ${category.description || ''}`.toLowerCase().includes(query.toLowerCase())
  )

  return <><section className="services-hero"><div className="container"><div className="breadcrumb"><Link to="/marketplace">{t("Home")}</Link><ChevronRight size={13} /><span>{t("Services")}</span></div><Eyebrow light>{t("Find your starting point")}</Eyebrow><h1>{t("Services for the")}<br />{t("life you actually live.")}</h1><p>{t("Browse active categories and services listed by professionals.")}</p></div></section><section className="section section-tight"><div className="container"><div className="filter-bar"><div className="filter-pills"><span className="filter-pill active">{services.length} {t("active services")}</span></div><label className="inline-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("Search categories")} /></label></div>{error ? <p className="field-error">{t(error)}</p> : filteredCategories.length ? <div className="category-grid">{filteredCategories.map((category) => <Link to={`/workers?category=${encodeURIComponent(category.name)}`} className="category-card" key={category._id}><span className="category-icon tone-orange"><Icon name={category.icon || 'Wrench'} size={20} /></span><div><h3>{category.name}</h3><p>{t(category.description)}</p></div><div className="category-meta"><span>{services.filter((service) => String(service.categoryId) === category._id).length} {t("listed services")}</span><ArrowUpRight size={14} /></div></Link>)}</div> : <EmptyState icon="SearchX" title={t("No services found")} copy={t("Try a different search or browse the full service list.")} />}</div></section></>
}

export function PackagesPage() {
  const navigate = useNavigate()
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [subscribing, setSubscribing] = useState('')

  useEffect(() => {
    marketplaceApi.packages().then(setPackages).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false))
  }, [])

  const subscribe = async (pkg) => {
    const user = getStoredUser()
    if (!user) {
      navigate('/login?role=customer', { state: { from: '/packages' } })
      return
    }
    if (user.role !== 'customer') {
      setError('Only customer accounts can subscribe to packages.')
      return
    }

    setSubscribing(pkg._id)
    setError('')
    try {
      await marketplaceApi.subscribe(pkg._id)
      setToast(t('{name} subscription created and is pending payment.', { name: pkg.name }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubscribing('')
    }
  }

  return <><section className="services-hero"><div className="container"><div className="breadcrumb"><Link to="/marketplace">{t("Home")}</Link><ChevronRight size={13} /><span>{t("Packages")}</span></div><Eyebrow light>{t("Simple monthly support")}</Eyebrow><h1>{t("Keep your home")}<br />{t("running smoothly.")}</h1><p>{t("Review packages and their saved benefits before subscribing.")}</p></div></section><section className="section section-tight"><div className="container"><SectionHeading eyebrow={t("Choose your cover")} title={t("Available packages.")} copy={t("Package details and benefits are loaded from the database.")} />{error && <p className="field-error">{t(error)}</p>}{loading ? <p>{t("Loading packages…")}</p> : packages.length ? <div className="category-grid">{packages.map((pkg) => <article className="category-card package-card" key={pkg._id}><div><span className="category-icon tone-orange"><ShieldCheck size={20} /></span><h3>{pkg.name}</h3><p>{t(pkg.description)}</p></div><div><strong className="package-price">{t(pkg.currency)} {Number(pkg.price).toLocaleString()} <small>{t("per")} {t(pkg.durationDays)} {t("days")}</small></strong><ul className="package-features">{(pkg.features || []).map((feature) => <li key={feature}><CheckCircle2 size={13} />{t(feature)}</li>)}</ul><Button disabled={subscribing === pkg._id} onClick={() => subscribe(pkg)} size="sm">{subscribing === pkg._id ? t('Submitting…') : t('Choose plan')} <ArrowRight size={14} /></Button></div></article>)}</div> : <EmptyState icon="PackageOpen" title={t("No packages available")} copy={t("There are no active packages right now.")} />}</div></section><Toast message={t(toast)} onClose={() => setToast('')} /></>
}

export function WorkersPage() {
  const [searchParams] = useSearchParams()
  const [workers, setWorkers] = useState([])
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [category, setCategory] = useState(searchParams.get('category') || 'All')
  const [minRating, setMinRating] = useState('all')
  const [nearby, setNearby] = useState(null)
  const [locationInput, setLocationInput] = useState('')
  const [radiusKm, setRadiusKm] = useState('15')
  const [locationError, setLocationError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const request = nearby ? workersApi.nearby(nearby) : workersApi.list()
    request.then((results) => { if (active) setWorkers(results) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [nearby])

  const useCurrentLocation = () => {
    setLocationError('')
    if (!navigator.geolocation) {
      setLocationError('Location access is not supported by this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setLocationInput(`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`),
      () => setLocationError('Could not access your location. Allow location permission or enter coordinates manually.')
    )
  }
  const searchNearby = (event) => {
    event.preventDefault()
    const coordinates = parseCoordinates(locationInput)
    if (!coordinates) {
      setLocationError('Enter latitude, longitude (for example: 33.72, 73.06), or use your current location.')
      return
    }
    setLocationError('')
    setNearby({ ...coordinates, radiusKm: Number(radiusKm) })
  }
  const clearNearby = () => {
    setNearby(null)
    setLocationError('')
  }

  const categories = useMemo(() => ['All', ...new Set(workers.map((worker) => worker.profession).filter(Boolean))], [workers])
  const filtered = workers.filter((worker) => {
    const name = worker.userDetails?.fullName || ''
    const searchable = `${name} ${worker.profession || ''} ${(worker.services || []).map((service) => service.serviceName).join(' ')}`.toLowerCase()
    return (category === 'All' || worker.profession === category) &&
      searchable.includes(query.toLowerCase()) &&
      (minRating === 'all' || Number(worker.ratingSummary?.average || 0) >= Number(minRating))
  })

  return <><section className="services-hero workers-hero"><div className="container"><div className="breadcrumb"><Link to="/marketplace">{t("Home")}</Link><ChevronRight size={13} /><span>{t("Find a professional")}</span></div><Eyebrow light>{t("Approved professionals")}</Eyebrow><h1>{t("Meet the right")}<br />{t("person for the job.")}</h1><p>{t("Compare professional experience, listed services, prices, and customer reviews.")}</p></div></section><section className="section section-tight"><div className="container"><div className="filter-bar"><div className="filter-pills">{categories.map((item) => <button key={item} className={`filter-pill ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{t(item)}</button>)}</div><span className="results-count">{filtered.length} {t("professionals")}</span></div><div className="worker-search-layout"><aside className="filter-panel"><h3>{t("Refine results")}</h3><div className="filter-panel-section"><label htmlFor="nearby-location">{t("Location (latitude, longitude)")}</label><input id="nearby-location" className="filter-select" value={locationInput} onChange={(event) => setLocationInput(event.target.value)} placeholder="33.72, 73.06" /><button className="btn btn-outline btn-sm" type="button" onClick={useCurrentLocation}><MapPin size={14} /> {t("Use my location")}</button><label htmlFor="nearby-radius">{t("Search radius")}</label><select id="nearby-radius" className="filter-select" value={radiusKm} onChange={(event) => setRadiusKm(event.target.value)}>{[5, 10, 15, 25, 50, 100].map((distance) => <option key={distance} value={distance}>{t(distance)} {t("km")}</option>)}</select><button className="btn btn-primary btn-sm" type="button" onClick={searchNearby}>{t("Find nearby workers")}</button>{nearby && <button className="btn btn-outline btn-sm" type="button" onClick={clearNearby}>{t("Show all workers")}</button>}{locationError && <p className="field-error" role="alert">{t(locationError)}</p>}</div><div className="filter-panel-section"><label htmlFor="min-rating">{t("Minimum rating")}</label><select id="min-rating" className="filter-select" value={minRating} onChange={(event) => setMinRating(event.target.value)}><option value="all">{t("Any rating")}</option><option value="4.8">{t("4.8 and above")}</option><option value="4.5">{t("4.5 and above")}</option></select></div><div className="filter-panel-section"><label htmlFor="worker-query">{t("Search name or service")}</label><input id="worker-query" className="filter-select" value={query} onChange={(event) => setQuery(event.target.value)} /></div></aside><div>{nearby && <p>{t('Showing professionals within {km} km, sorted nearest first.', { km: nearby.radiusKm })}</p>}{loading ? <p>{t("Loading professionals…")}</p> : error ? <p className="field-error">{t(error)}</p> : filtered.length ? <div className="workers-list">{filtered.map((worker) => <WorkerCard worker={worker} key={worker._id} />)}</div> : <EmptyState icon="SearchX" title={nearby ? t('No nearby professionals found') : t('No professionals found')} copy={nearby ? t('Try a larger radius or a different location.') : t('Try changing your search or category.')} />}</div></div></div></section></>
}

export function WorkerProfilePage() {
  const { workerId } = useParams()
  const [worker, setWorker] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [form, setForm] = useState({ serviceId: '', bookingDate: '', city: '', street: '', problemDescription: '' })
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    Promise.all([workersApi.getById(workerId), reviewsApi.listForWorker(workerId)])
      .then(([profile, profileReviews]) => {
        if (!active) return
        setWorker(profile)
        setReviews(profileReviews)
        setForm((current) => ({ ...current, serviceId: profile.services?.[0]?._id || '' }))
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [workerId])

  const submitBooking = async (event) => {
    event.preventDefault()
    setBookingError('')
    try {
      const currentUser = getStoredUser()
      if (!currentUser) {
        navigate('/login?role=customer', { state: { from: `/workers/${workerId}` } })
        return
      }
      if (currentUser.role !== 'customer') {
        setBookingError('Only customer accounts can request bookings.')
        return
      }
      await bookingsApi.create({
        workerId,
        serviceId: form.serviceId,
        bookingDate: new Date(form.bookingDate).toISOString(),
        address: { city: form.city, street: form.street },
        problemDescription: form.problemDescription,
      })
      setToast('Your booking request was submitted.')
    } catch (requestError) {
      setBookingError(requestError.message)
    }
  }

  if (loading) return <div className="section"><div className="container">{t("Loading professional profile…")}</div></div>
  if (error || !worker) return <div className="section"><div className="container"><EmptyState icon="UserX" title={t("We couldn't find that professional")} copy={error || t('The profile may no longer be available.')} action={{ to: '/workers', label: t('Browse professionals') }} /></div></div>

  const user = worker.userDetails || {}
  const services = worker.services || []
  const rating = worker.ratingSummary?.average || 0
  const reviewCount = worker.ratingSummary?.count || 0
  return <><div className="profile-cover" /><div className="container profile-main"><div className="profile-header-card"><div className="profile-header-left"><Avatar name={user.fullName || worker.profession} image={user.profileImage || '/images/worker-hero.jpg'} size="lg" /><div><div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 7 }}><Badge tone="success" dot>{t("Approved professional")}</Badge><span className="verified-mark"><ShieldCheck size={13} /></span></div><h1>{user.fullName || worker.profession}</h1><p>{t(worker.profession)} · {(worker.serviceAreas || []).join(', ') || user.city}</p><Rating value={rating} reviews={reviewCount} /></div></div></div><div className="profile-layout"><div className="profile-panel"><h2>{t('About {name}', { name: user.fullName || t('this professional') })}</h2><p className="profile-copy">{worker.bio || t('This professional has not added a profile description yet.')}</p><h3>{t("Skills & expertise")}</h3><div className="skill-list">{(worker.skills || []).length ? worker.skills.map((skill) => <span key={skill}>{t(skill)}</span>) : <span>{t("Profile skills not listed")}</span>}</div><h2>{t("Services & pricing")}</h2>{services.length ? services.map((service) => <div className="service-offering" key={service._id}><div><strong>{t(service.serviceName)}</strong><small>{t(service.description)}</small></div><b>{t("PKR")} {Number(service.minPrice).toLocaleString()} – {Number(service.maxPrice).toLocaleString()}</b></div>) : <p>{t("No active services listed.")}</p>}<h2 style={{ marginTop: 34 }}>{t("Recent reviews")}</h2>{reviews.length ? reviews.map((review) => <Review key={review._id} review={review} />) : <p>{t("No reviews have been submitted yet.")}</p>}  </div><div><div className="booking-box"><Eyebrow light>{t("Book a visit")}</Eyebrow><h2>{t("Let’s get this sorted.")}</h2><p>{t("Choose an available service and tell the professional what you need.")}</p><form onSubmit={submitBooking}><SelectField label={t("Service")} value={form.serviceId} onChange={(event) => setForm({ ...form, serviceId: event.target.value })} required options={[{ value: '', label: t('Choose a service') }, ...services.map((service) => ({ value: service._id, label: `${service.serviceName} · ${t('PKR')} ${service.minPrice}` }))]} /><Field label={t("Preferred date and time")} type="datetime-local" value={form.bookingDate} onChange={(event) => setForm({ ...form, bookingDate: event.target.value })} required /><Field label={t("City")} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required /><Field label={t("Street address")} value={form.street} onChange={(event) => setForm({ ...form, street: event.target.value })} required /><label className="field"><span>{t("What needs doing?")}</span><textarea rows="3" value={form.problemDescription} onChange={(event) => setForm({ ...form, problemDescription: event.target.value })} /></label>{bookingError && <p className="field-error">{t(bookingError)}</p>}<Button type="submit" className="form-submit" disabled={!services.length}>{t("Request booking")} <ArrowRight size={15} /></Button></form><span className="booking-trust"><ShieldCheck size={14} /> {t("Pay in cash after service; the worker records receipt here. Online payments are unavailable.")}</span></div><div className="profile-panel" style={{ marginTop: 18 }}><h3>{t("Professional details")}</h3><ul className="feature-list" style={{ margin: 0 }}><CheckLine>{worker.experienceYears || 0} {t("years of experience")}</CheckLine><CheckLine>{rating ? t('{rating} average rating', { rating }) : t('No ratings yet')}</CheckLine><CheckLine>{services.length} {t("active listed services")}</CheckLine></ul></div></div></div></div><Toast message={t(toast)} onClose={() => setToast('')} /></>
}

function Review({ review }) {
  return <div className="review-row"><div className="review-head"><div><Avatar name="Customer" size="sm" tone="orange" /><b>{t("Verified customer")}</b></div><Rating value={review.rating} compact /></div><p>{t(review.comment)}</p><small style={{ color: '#829AB1', fontSize: 9 }}>{new Date(review.createdAt).toLocaleDateString(locale())}</small></div>
}

export function AuthPage({ asideTitle, children }) {
  return <div className="form-page"><div className="form-aside"><Logo dark /><div><h1>{t(asideTitle)}</h1><p>{t("Trusted people, clear prices, and a little more calm in the middle of a busy week.")}</p><div className="form-aside-photo"><img src="/images/worker-hero.jpg" alt={t("Professional at work")} /></div></div><span className="footer-location"><span className="pulse-dot" /> {t("Service Hive home services")}</span></div><div className="form-main">{children}</div></div>
}
