import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Bell, CalendarDays, Check, CheckCircle2, Clock3, Download, MapPin, Plus, ShieldCheck, WalletCards, X } from 'lucide-react'
import { Avatar, Badge, Button, EmptyState, Eyebrow, Field, Rating, SelectField, StatCard, Table } from '../components/ui'
import { Toast } from '../components/Toast'
import { accountApi } from '../services/accountApi'
import { adminApi } from '../services/adminApi'
import { authApi } from '../services/authApi'
import { bookingsApi } from '../services/bookingsApi'
import { marketplaceApi } from '../services/marketplaceApi'
import { reviewsApi } from '../services/reviewsApi'
import { workersApi } from '../services/workersApi'

const userFromStorage = () => JSON.parse(localStorage.getItem('user') || '{}')
const userId = () => {
  const user = userFromStorage()
  return user.id || user._id
}
const money = (amount, currency = 'PKR') => `${currency} ${Number(amount || 0).toLocaleString()}`
const dateText = (date) => date ? new Date(date).toLocaleString() : '—'
const shortId = (id) => id ? String(id).slice(-8).toUpperCase() : '—'
const statusLabel = (status) => String(status || '').split('_')
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join(' ')
const parseCoordinates = (value) => {
  const parts = String(value).split(/[,\s]+/).filter(Boolean)
  if (parts.length !== 2) return null
  const [latitude, longitude] = parts.map(Number)
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null
  return { latitude, longitude }
}
const notificationIcons = new Map([
  ['booking_request', CalendarDays],
  ['booking_accepted', CheckCircle2],
  ['booking_rejected', X],
  ['booking_in_progress', Clock3],
  ['booking_completed', CheckCircle2],
  ['booking_cancelled', X],
  ['payment_successful', WalletCards],
])

function useResource(load, dependencies = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.resolve().then(load).then((result) => { if (active) setData(result) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [...dependencies, refresh])
  return { data, loading, error, reload: () => setRefresh((value) => value + 1), setData }
}

function PageHeading({ eyebrow, title, copy, action }) {
  return <div className="page-heading"><div><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{copy}</p></div>{action && <div className="page-heading-actions">{action}</div>}</div>
}

function PanelHeading({ title, action, to }) {
  return <div className="panel-heading"><div><h2>{title}</h2></div>{action && (to ? <Link className="text-link" to={to}>{action} <ArrowRight size={13} /></Link> : <span className="text-link">{action}</span>)}</div>
}

function LoadState({ loading, error, children }) {
  if (loading) return <p>Loading…</p>
  if (error) return <p className="field-error" role="alert">{error}</p>
  return children
}

function BookingTable({ bookings, worker = false }) {
  const rows = (bookings || []).map((booking) => ({
    id: booking._id,
    cells: [
      <strong>#{shortId(booking._id)}</strong>,
      booking.serviceSnapshot?.serviceName || 'Service',
      worker ? `Customer #${shortId(booking.customerId)}` : `Professional #${shortId(booking.workerId)}`,
      dateText(booking.bookingDate),
      money(booking.serviceSnapshot?.agreedPrice),
      <Badge tone={booking.status === 'completed' ? 'success' : booking.status === 'cancelled' || booking.status === 'rejected' ? 'danger' : 'warning'} dot>{statusLabel(booking.status)}</Badge>,
    ],
  }))
  return <Table headers={['Booking', 'Service', worker ? 'Customer' : 'Professional', 'Date', 'Estimate', 'Status']} rows={rows} />
}

export function CustomerDashboardPage() {
  const path = useLocation().pathname
  if (path === '/customer/find-workers') return <CustomerFindWorkers />
  if (path === '/customer/bookings') return <CustomerBookings />
  if (path.startsWith('/customer/bookings/')) return <CustomerBookingDetail />
  if (path === '/customer/payments') return <CustomerPayments />
  if (path === '/customer/reviews') return <CustomerReviews />
  if (path === '/customer/complaints') return <CustomerComplaints />
  if (path === '/customer/notifications') return <NotificationsPage role="customer" />
  if (path === '/customer/settings') return <SettingsPage />
  if (path === '/customer/subscriptions') return <CustomerSubscriptions />
  return <CustomerOverview />
}

function CustomerOverview() {
  const bookings = useResource(bookingsApi.listMine, [])
  const notifications = useResource(accountApi.notifications, [])
  const name = userFromStorage().fullName?.split(' ')[0] || 'there'
  const records = bookings.data || []
  const upcoming = records.filter((booking) => !['completed', 'cancelled', 'rejected'].includes(booking.status))
  const completed = records.filter((booking) => booking.status === 'completed')
  return <><PageHeading eyebrow="Your home, in motion" title={`Welcome, ${name}.`} copy="Here is the latest activity from your account." action={<Button to="/customer/find-workers">Find a professional <ArrowRight size={15} /></Button>} />
    <LoadState loading={bookings.loading || notifications.loading} error={bookings.error || notifications.error}>
      <div className="dashboard-grid dashboard-grid-4"><StatCard label="Upcoming bookings" value={upcoming.length} change="From your booking history" icon="CalendarDays" /><StatCard label="Completed jobs" value={completed.length} change="Verified in your account" icon="CheckCircle2" tone="green" /><StatCard label="Total bookings" value={records.length} change="All booking statuses" icon="ClipboardList" tone="orange" /><StatCard label="Unread notifications" value={(notifications.data || []).filter((item) => !item.isRead).length} change="Account updates" icon="Bell" /></div>
      <div className="dashboard-grid dashboard-grid-2" style={{ marginTop: 16 }}><div className="dashboard-panel"><PanelHeading title="Your next booking" action="View bookings" to="/customer/bookings" />{upcoming[0] ? <BookingTable bookings={[upcoming[0]]} /> : <EmptyState icon="CalendarX2" title="No upcoming bookings" copy="Choose a professional when you need home service." action={{ to: '/workers', label: 'Find professionals' }} />}</div><div className="dashboard-callout"><Eyebrow light>Need something else?</Eyebrow><h3>Book your next service.</h3><p>Browse active professional profiles and their listed services.</p><Button to="/workers" size="sm">Browse professionals <ArrowRight size={14} /></Button></div></div>
    </LoadState>
  </>
}

function CustomerFindWorkers() {
  const [nearby, setNearby] = useState(null)
  const [locationInput, setLocationInput] = useState('')
  const [radiusKm, setRadiusKm] = useState('15')
  const [locationError, setLocationError] = useState('')
  const resource = useResource(() => nearby ? workersApi.nearby(nearby) : workersApi.list(), [nearby])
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
  return <><PageHeading eyebrow="Find a professional" title="Who can help today?" copy="Find approved professionals near a location, or browse all available professionals." action={<Button to="/workers" variant="outline">Open full search <ArrowRight size={15} /></Button>} />
    <div className="dashboard-panel" style={{ marginBottom: 16 }}>
      <PanelHeading title="Search nearby" />
      <form onSubmit={searchNearby}>
        <div className="dashboard-grid dashboard-grid-2">
          <Field label="Location (latitude, longitude)" value={locationInput} onChange={(event) => setLocationInput(event.target.value)} placeholder="33.72, 73.06" />
          <SelectField label="Within" value={radiusKm} onChange={(event) => setRadiusKm(event.target.value)} options={[5, 10, 15, 25, 50, 100].map((distance) => ({ value: String(distance), label: `${distance} km` }))} />
        </div>
        <Button type="button" variant="outline" onClick={useCurrentLocation}><MapPin size={14} /> Use my current location</Button>{' '}
        <Button type="submit">Find nearby workers <ArrowRight size={14} /></Button>{' '}
        {nearby && <Button type="button" variant="outline" onClick={clearNearby}>Show all workers</Button>}
      </form>
      {locationError && <p className="field-error" role="alert">{locationError}</p>}
    </div>
    <div className="dashboard-panel"><PanelHeading title={nearby ? `Professionals within ${nearby.radiusKm} km` : 'Available professionals'} /><LoadState loading={resource.loading} error={resource.error}>{resource.data?.length ? <div className="worker-grid">{resource.data.map((worker) => <div className="worker-card" key={worker._id}><div className="worker-card-image"><img src={worker.userDetails?.profileImage || '/images/worker-hero.jpg'} alt={worker.userDetails?.fullName || worker.profession} /></div><div className="worker-card-body"><div className="worker-card-title"><div><h3><Link to={`/workers/${worker._id}`}>{worker.userDetails?.fullName || 'Professional'}</Link></h3><p className="worker-card-role">{worker.profession}</p></div><ShieldCheck size={15} /></div><div className="worker-card-meta"><Rating value={worker.ratingSummary?.average || 0} reviews={worker.ratingSummary?.count || 0} />{Number.isFinite(worker.distanceKm) && <span>{worker.distanceKm.toFixed(1)} km away</span>}</div><div className="worker-card-footer"><span className="worker-price">{worker.services?.length ? money(Math.min(...worker.services.map((service) => Number(service.minPrice) || 0))) : 'Contact for price'}</span><Button to={`/workers/${worker._id}`} size="sm">View</Button></div></div></div>)}</div> : <EmptyState icon="SearchX" title={nearby ? 'No nearby professionals found' : 'No approved professionals yet'} copy={nearby ? 'Try a larger radius or a different location.' : 'Please check again later.'} />}</LoadState></div>
  </>
}

function CustomerBookings() {
  const resource = useResource(bookingsApi.listMine, [])
  const [filter, setFilter] = useState('all')
  const bookings = resource.data || []
  const filtered = filter === 'all' ? bookings : bookings.filter((booking) => booking.status === filter)
  const statuses = ['all', 'pending', 'accepted', 'in_progress', 'completed', 'cancelled']
  return <><PageHeading eyebrow="Your home, in motion" title="My bookings" copy="Track the bookings created from your account." action={<Button to="/workers"><Plus size={15} /> New booking</Button>} /><div className="filter-bar" style={{ marginBottom: 16 }}><div className="filter-pills">{statuses.map((status) => <button key={status} className={`filter-pill ${filter === status ? 'active' : ''}`} onClick={() => setFilter(status)}>{status === 'all' ? 'All' : statusLabel(status)}</button>)}</div><span className="results-count">{filtered.length} bookings</span></div><div className="dashboard-panel"><LoadState loading={resource.loading} error={resource.error}>{filtered.length ? <BookingTable bookings={filtered} /> : <EmptyState icon="CalendarX2" title="No bookings in this view" copy="Book a professional to get started." action={{ to: '/workers', label: 'Find professionals' }} />}</LoadState></div></>
}

function CustomerBookingDetail() {
  const bookingId = useLocation().pathname.split('/').pop()
  const resource = useResource(bookingsApi.listMine, [])
  const booking = resource.data?.find((item) => item._id === bookingId)
  const [statusError, setStatusError] = useState('')
  const [busy, setBusy] = useState(false)
  const cancel = async () => {
    setBusy(true)
    setStatusError('')
    try { await bookingsApi.updateStatus(bookingId, 'cancelled'); resource.reload() }
    catch (error) { setStatusError(error.message) }
    finally { setBusy(false) }
  }
  return <><PageHeading eyebrow={`Booking #${shortId(bookingId)}`} title={booking?.serviceSnapshot?.serviceName || 'Booking details'} copy={booking ? dateText(booking.bookingDate) : 'Review your booking details.'} />
    <div className="dashboard-panel"><LoadState loading={resource.loading} error={resource.error}>{booking ? <><div className="detail-list"><div className="detail-row"><span>Professional</span><strong>#{shortId(booking.workerId)}</strong></div><div className="detail-row"><span>Address</span><strong>{booking.address?.street}, {booking.address?.city}</strong></div><div className="detail-row"><span>Estimated price</span><strong>{money(booking.serviceSnapshot?.agreedPrice)}</strong></div><div className="detail-row"><span>Status</span><Badge tone="warning" dot>{booking.status}</Badge></div><div className="detail-row"><span>Details</span><strong>{booking.problemDescription || 'No details provided'}</strong></div></div>{!['completed', 'cancelled', 'rejected'].includes(booking.status) && <Button onClick={cancel} disabled={busy} variant="outline">{busy ? 'Cancelling…' : 'Cancel booking'}</Button>}{statusError && <p className="field-error">{statusError}</p>}</> : <EmptyState icon="SearchX" title="Booking not found" copy="This booking is not in your account." action={{ to: '/customer/bookings', label: 'Back to bookings' }} />}</LoadState></div>
  </>
}

function CustomerPayments() {
  const resource = useResource(accountApi.payments, [])
  const payments = resource.data || []
  const rows = payments.map((payment) => ({ id: payment._id, cells: [shortId(payment.bookingId), dateText(payment.paidAt || payment.createdAt), money(payment.amount, payment.currency), payment.method || '—', <Badge tone={payment.status === 'paid' ? 'success' : 'warning'} dot>{payment.status}</Badge>] }))
  return <><PageHeading eyebrow="Your payment history" title="Payments" copy="Cash payments appear after your professional records receiving the money. Online payments are unavailable." /><div className="dashboard-panel"><PanelHeading title="Payment records" /><LoadState loading={resource.loading} error={resource.error}><Table headers={['Booking', 'Date', 'Amount', 'Method', 'Status']} rows={rows} empty="No cash receipt has been recorded for your account yet." /></LoadState></div></>
}

function CustomerReviews() {
  const reviews = useResource(reviewsApi.listMine, [])
  const bookings = useResource(bookingsApi.listMine, [])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const reviewedIds = new Set((reviews.data || []).map((review) => String(review.bookingId)))
  const reviewable = (bookings.data || []).filter((booking) => booking.status === 'completed' && !reviewedIds.has(String(booking._id)))
  const submit = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await reviewsApi.create({ bookingId: form.get('bookingId'), rating: Number(form.get('rating')), comment: form.get('comment') })
      setMessage('Review submitted.')
      formElement.reset()
      reviews.reload()
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }
  return <><PageHeading eyebrow="Close the loop" title="Reviews" copy="Once your professional marks a booking completed, select it below to leave a rating and review." /><div className="dashboard-grid dashboard-grid-2"><div className="dashboard-panel"><PanelHeading title="Review a completed booking" /><LoadState loading={bookings.loading || reviews.loading} error={bookings.error || reviews.error}>{reviewable.length ? <form className="auth-form" onSubmit={submit}><SelectField label="Booking" name="bookingId" required options={reviewable.map((booking) => ({ value: booking._id, label: `${booking.serviceSnapshot?.serviceName || 'Service'} · ${shortId(booking._id)}` }))} /><SelectField label="Rating" name="rating" required options={[5, 4, 3, 2, 1].map((rating) => ({ value: rating, label: `${rating} stars` }))} /><label className="field"><span>Your review</span><textarea name="comment" rows="4" required /></label>{error && <p className="field-error">{error}</p>}{message && <p>{message}</p>}<Button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</Button></form> : <EmptyState icon="Star" title="No bookings ready for review" copy="Reviews are available after a booking is completed." />}</LoadState></div><div className="dashboard-panel"><PanelHeading title="Your reviews" /><LoadState loading={reviews.loading} error={reviews.error}>{reviews.data?.length ? reviews.data.map((review) => <div className="review-row" key={review._id}><div className="review-head"><b>Professional #{shortId(review.workerId)}</b><Rating value={review.rating} compact /></div><p>{review.comment}</p><small>{dateText(review.createdAt)}</small></div>) : <EmptyState icon="Star" title="No reviews yet" copy="Your submitted reviews will appear here." />}</LoadState></div></div></>
}

function CustomerComplaints() {
  const complaints = useResource(accountApi.complaints, [])
  const bookings = useResource(bookingsApi.listMine, [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await accountApi.createComplaint({ bookingId: form.get('bookingId'), category: form.get('category'), description: form.get('description') })
      setMessage('Complaint submitted to support.')
      formElement.reset()
      complaints.reload()
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }
  return <><PageHeading eyebrow="We are listening" title="Complaints & help" copy="Submit an issue related to one of your bookings and track its status." /><div className="dashboard-grid dashboard-grid-2"><div className="dashboard-panel"><PanelHeading title="Start a conversation" /><LoadState loading={bookings.loading} error={bookings.error}>{bookings.data?.length ? <form onSubmit={submit}><SelectField label="Booking" name="bookingId" required options={bookings.data.map((booking) => ({ value: booking._id, label: `${booking.serviceSnapshot?.serviceName || 'Service'} · ${shortId(booking._id)}` }))} /><Field label="Issue category" name="category" placeholder="e.g. service quality" required /><label className="field"><span>More details</span><textarea name="description" rows="5" required /></label>{error && <p className="field-error">{error}</p>}{message && <p>{message}</p>}<Button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit complaint'} <ArrowRight size={14} /></Button></form> : <EmptyState icon="MessageSquareWarning" title="A booking is required" copy="You can submit a complaint about a booking in your account." />}</LoadState></div><div className="dashboard-panel"><PanelHeading title="Your complaints" /><LoadState loading={complaints.loading} error={complaints.error}>{complaints.data?.length ? complaints.data.map((complaint) => <div className="review-row" key={complaint._id}><div className="review-head"><b>{complaint.category}</b><Badge tone={complaint.status === 'resolved' ? 'success' : 'warning'} dot>{complaint.status}</Badge></div><p>{complaint.description}</p><small>Booking #{shortId(complaint.bookingId)} · {dateText(complaint.createdAt)}</small>{complaint.resolution && <p>Resolution: {complaint.resolution}</p>}</div>) : <EmptyState icon="MessageSquareWarning" title="No complaints" copy="Submitted complaints will be listed here." />}</LoadState></div></div></>
}

function CustomerSubscriptions() {
  const subscriptions = useResource(accountApi.subscriptions, [])
  const [error, setError] = useState('')
  const cancel = async (subscription) => {
    setError('')
    try { await accountApi.cancelSubscription(subscription._id); subscriptions.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  return <><PageHeading eyebrow="Membership" title="Subscriptions" copy="View and cancel subscriptions associated with your account." /><div className="dashboard-panel"><LoadState loading={subscriptions.loading} error={subscriptions.error}>{error && <p className="field-error">{error}</p>}{subscriptions.data?.length ? subscriptions.data.map((item) => <div className="review-row" key={item._id}><div className="review-head"><b>{item.packageSnapshot?.name}</b><Badge tone={item.status === 'active' ? 'success' : 'warning'} dot>{item.status} · payment {item.paymentStatus}</Badge></div><p>{money(item.packageSnapshot?.price, item.packageSnapshot?.currency)} · {item.packageSnapshot?.durationDays} days</p><small>{dateText(item.startDate)} – {dateText(item.endDate)}</small>{['active', 'pending'].includes(item.status) && <Button size="sm" variant="outline" onClick={() => cancel(item)}>Cancel subscription</Button>}</div>) : <EmptyState icon="PackageOpen" title="No subscriptions" copy="Active package selections will appear here." action={{ to: '/packages', label: 'Browse packages' }} />}</LoadState></div></>
}

function SettingsPage() {
  const [user, setUser] = useState(userFromStorage())
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const updated = await authApi.updateProfile({ fullName: form.get('fullName'), phone: form.get('phone'), city: form.get('city'), address: form.get('address') })
      setUser(updated)
      setMessage('Profile saved.')
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }
  return <><PageHeading eyebrow="Your account" title="Profile settings" copy="Update the profile details used for your account and bookings." /><div className="dashboard-panel" style={{ maxWidth: 700 }}><PanelHeading title="Personal details" /><form onSubmit={submit}><div className="dashboard-grid dashboard-grid-2"><Field label="Full name" name="fullName" defaultValue={user.fullName || ''} required /><Field label="Phone number" name="phone" defaultValue={user.phone || ''} required /><Field label="Email address" name="email" defaultValue={user.email || ''} disabled /><Field label="City" name="city" defaultValue={user.city || ''} /></div><Field label="Address" name="address" defaultValue={user.address || ''} /><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'} <Check size={14} /></Button>{error && <p className="field-error">{error}</p>}{message && <p>{message}</p>}</form></div></>
}

export function WorkerDashboardPage() {
  const path = useLocation().pathname
  if (path === '/worker/profile') return <WorkerProfileDashboard />
  if (path === '/worker/services') return <WorkerServices />
  if (path === '/worker/requests') return <WorkerRequests />
  if (path === '/worker/history') return <WorkerHistory />
  if (path === '/worker/reviews') return <WorkerReviews />
  if (path === '/worker/payments') return <WorkerPayments />
  if (path === '/worker/notifications') return <NotificationsPage role="worker" />
  return <WorkerOverview />
}

function WorkerOverview() {
  const profile = useResource(workersApi.getMine, [])
  const bookings = useResource(bookingsApi.listWorkerMine, [])
  const reviews = useResource(async () => {
    const worker = await workersApi.getMine()
    return reviewsApi.listForWorker(worker._id)
  }, [])
  const payments = useResource(accountApi.payments, [])
  const name = userFromStorage().fullName?.split(' ')[0] || 'there'
  const pending = (bookings.data || []).filter((booking) => booking.status === 'pending')
  const completed = (bookings.data || []).filter((booking) => booking.status === 'completed')
  const totalReviews = reviews.data || []
  const average = totalReviews.length ? (totalReviews.reduce((sum, review) => sum + Number(review.rating), 0) / totalReviews.length).toFixed(1) : '—'
  if (profile.data?.approvalStatus === 'pending') return <WorkerPendingApproval />
  return <><PageHeading eyebrow="Worker workspace" title={`Welcome, ${name}.`} copy="Your requests, services, and earnings from the marketplace." action={<Button to="/worker/requests">Review requests <ArrowRight size={15} /></Button>} /><LoadState loading={profile.loading || bookings.loading || reviews.loading || payments.loading} error={profile.error || bookings.error || reviews.error || payments.error}><div className="dashboard-grid dashboard-grid-4"><StatCard label="Open requests" value={pending.length} change="Awaiting your response" icon="Inbox" /><StatCard label="Completed jobs" value={completed.length} change="From your booking history" icon="CheckCircle2" tone="green" /><StatCard label="Reviews" value={totalReviews.length} change={`Average rating ${average}`} icon="Star" tone="orange" /><StatCard label="Payment records" value={(payments.data || []).length} change="From payment collection" icon="WalletCards" /></div><div className="dashboard-grid dashboard-grid-2" style={{ marginTop: 16 }}><div className="dashboard-panel"><PanelHeading title="Recent booking requests" action="See all" to="/worker/requests" /><BookingTable bookings={pending.slice(0, 3)} worker /></div><div className="dashboard-panel"><PanelHeading title="Latest review" action="See all reviews" to="/worker/reviews" />{totalReviews[0] ? <div className="review-row"><Rating value={totalReviews[0].rating} compact /><p>{totalReviews[0].comment}</p></div> : <EmptyState icon="Star" title="No reviews yet" copy="Customer reviews will appear here." />}</div></div></LoadState></>
}

function WorkerPendingApproval() {
  return <><PageHeading eyebrow="Employee application" title="Your profile is under review." copy="Customers can find your profile after admin approval." /><div className="dashboard-panel" style={{ maxWidth: 720 }}><PanelHeading title="Application status" /><Badge tone="warning" dot>Pending admin approval</Badge><p>Your worker profile and service area have been saved. Your encrypted identity details are not shown here.</p></div></>
}

function WorkerProfileDashboard() {
  const profile = useResource(workersApi.getMine, [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [workerLocation, setWorkerLocation] = useState({ latitude: '', longitude: '' })
  useEffect(() => {
    const [longitude = '', latitude = ''] = profile.data?.location?.coordinates || []
    setWorkerLocation({ latitude: String(latitude), longitude: String(longitude) })
  }, [profile.data])
  const useCurrentLocation = () => {
    setError('')
    if (!navigator.geolocation) {
      setError('Location access is not supported by this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setWorkerLocation({ latitude: String(coords.latitude), longitude: String(coords.longitude) }),
      () => setError('Could not access your location. Allow location permission or enter coordinates manually.')
    )
  }
  const save = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const latitude = workerLocation.latitude === '' ? null : Number(workerLocation.latitude)
    const longitude = workerLocation.longitude === '' ? null : Number(workerLocation.longitude)
    if ((latitude === null) !== (longitude === null)) {
      setError('Enter both latitude and longitude, or use your current location.')
      return
    }
    if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
      setError('Enter a valid latitude and longitude.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const updates = {
        bio: form.get('bio'),
        experienceYears: Number(form.get('experienceYears')),
        serviceAreas: String(form.get('serviceAreas')).split(',').map((area) => area.trim()).filter(Boolean),
      }
      if (latitude !== null) updates.location = { type: 'Point', coordinates: [longitude, latitude] }
      await workersApi.updateMine(updates)
      profile.reload()
      setMessage('Worker profile saved.')
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }
  const worker = profile.data
  return <><PageHeading eyebrow="Your public profile" title="My profile" copy="Edit your profile and set the service location customers use for nearby search." /><div className="dashboard-grid dashboard-grid-2"><div className="dashboard-panel"><LoadState loading={profile.loading} error={profile.error}>{worker && <form onSubmit={save}><div className="booking-detail-head"><Avatar name={worker.userDetails?.fullName || worker.profession} image={worker.userDetails?.profileImage} size="lg" /><div><Badge tone={worker.approvalStatus === 'approved' ? 'success' : 'warning'} dot>{worker.approvalStatus}</Badge><h2>{worker.userDetails?.fullName || worker.profession}</h2><p>{worker.profession}</p></div></div><Field label="Years of experience" name="experienceYears" type="number" min="0" defaultValue={worker.experienceYears || 0} required /><Field label="Service areas (comma-separated)" name="serviceAreas" defaultValue={(worker.serviceAreas || []).join(', ')} /><div className="dashboard-grid dashboard-grid-2"><Field label="Latitude" type="number" step="any" value={workerLocation.latitude} onChange={(event) => setWorkerLocation((current) => ({ ...current, latitude: event.target.value }))} /><Field label="Longitude" type="number" step="any" value={workerLocation.longitude} onChange={(event) => setWorkerLocation((current) => ({ ...current, longitude: event.target.value }))} /></div><Button type="button" variant="outline" onClick={useCurrentLocation}><MapPin size={14} /> Use current location</Button><p>Set your work base so nearby customers can find you. Your precise coordinates are used for matching, not shown on your public profile.</p><label className="field"><span>About your work</span><textarea name="bio" rows="5" defaultValue={worker.bio || ''} /></label>{error && <p className="field-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}<Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'} <Check size={14} /></Button></form>}</LoadState></div><div className="dashboard-panel"><PanelHeading title="Profile status" /><LoadState loading={profile.loading} error={profile.error}>{worker && <div className="detail-list"><div className="detail-row"><span>Approval</span><Badge tone={worker.approvalStatus === 'approved' ? 'success' : 'warning'} dot>{worker.approvalStatus}</Badge></div><div className="detail-row"><span>Rating</span><strong>{worker.ratingSummary?.average || '—'} ({worker.ratingSummary?.count || 0})</strong></div><div className="detail-row"><span>Listed services</span><strong>{worker.services?.length || 0}</strong></div><div className="detail-row"><span>Nearby search</span><strong>{worker.location?.coordinates?.length === 2 ? 'Location set' : 'Set your location'}</strong></div></div>}</LoadState></div></div></>
}

function WorkerServices() {
  const profile = useResource(workersApi.getMine, [])
  const categories = useResource(marketplaceApi.categories, [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await workersApi.addService({ categoryId: form.get('categoryId'), serviceName: form.get('serviceName'), description: form.get('description'), minPrice: Number(form.get('minPrice')), maxPrice: Number(form.get('maxPrice')), estimatedDuration: Number(form.get('estimatedDuration')) })
      formElement.reset()
      profile.reload()
      setMessage('Service added.')
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }
  const remove = async (serviceId) => {
    setError('')
    try { await workersApi.removeService(serviceId); profile.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  return <><PageHeading eyebrow="What you offer" title="Manage services" copy="Add, update, or deactivate your listed services." /><div className="dashboard-grid dashboard-grid-2"><div className="dashboard-panel"><PanelHeading title="Add a service" /><LoadState loading={categories.loading} error={categories.error}><form onSubmit={submit}><SelectField label="Category" name="categoryId" required options={(categories.data || []).map((item) => ({ value: item._id, label: item.name }))} /><Field label="Service name" name="serviceName" required /><Field label="Description" name="description" /><div className="dashboard-grid dashboard-grid-2"><Field label="Minimum price" name="minPrice" type="number" min="0" required /><Field label="Maximum price" name="maxPrice" type="number" min="0" required /></div><Field label="Estimated duration (minutes)" name="estimatedDuration" type="number" min="0" /><Button type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add service'} <Plus size={14} /></Button>{error && <p className="field-error">{error}</p>}{message && <p>{message}</p>}</form></LoadState></div><div className="dashboard-panel"><PanelHeading title="Your service menu" /><LoadState loading={profile.loading} error={profile.error}>{profile.data?.services?.length ? profile.data.services.map((service) => <div className="service-offering" key={service._id}><div><strong>{service.serviceName}</strong><small>{service.description}</small></div><div><b>{money(service.minPrice)} – {money(service.maxPrice)}</b><button className="icon-button" onClick={() => remove(service._id)} aria-label={`Deactivate ${service.serviceName}`}><X size={16} /></button></div></div>) : <EmptyState icon="BriefcaseBusiness" title="No services listed" copy="Add your first service to your profile." />}</LoadState></div></div></>
}

function WorkerRequests() {
  const resource = useResource(bookingsApi.listWorkerMine, [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyBookingId, setBusyBookingId] = useState('')
  const update = async (booking, status) => {
    setError('')
    setMessage('')
    setBusyBookingId(String(booking._id))
    try {
      await bookingsApi.updateStatus(booking._id, status)
      setMessage({
        accepted: 'Booking accepted.',
        rejected: 'Booking rejected.',
        in_progress: 'Work started.',
        completed: 'Booking marked completed.',
      }[status])
      resource.reload()
    }
    catch (requestError) { setError(requestError.message) }
    finally { setBusyBookingId('') }
  }
  const activeBookings = (resource.data || []).filter((booking) =>
    ['pending', 'accepted', 'in_progress'].includes(booking.status)
  )
  return <><PageHeading eyebrow="Your pipeline" title="Booking requests" copy="Accept new requests, start accepted jobs, then mark the work completed." /><div className="dashboard-panel"><PanelHeading title={`${activeBookings.length} active bookings`} /><LoadState loading={resource.loading} error={resource.error}>{error && <p className="field-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}{activeBookings.length ? activeBookings.map((booking) => {
    const busy = busyBookingId === String(booking._id)
    return <div className="approval-card request-card" key={booking._id}>
      <Avatar name="Customer" tone="navy" />
      <div className="approval-card-main">
        <b>{booking.serviceSnapshot?.serviceName || 'Service request'}</b>
        <small>Booking #{shortId(booking._id)} · {dateText(booking.bookingDate)}</small>
        <small>{booking.problemDescription}</small>
        <Badge tone={booking.status === 'in_progress' ? 'success' : 'warning'} dot>{statusLabel(booking.status)}</Badge>
      </div>
      <div className="approval-actions">
        {booking.status === 'pending' && <>
          <Button size="sm" disabled={Boolean(busyBookingId)} onClick={() => update(booking, 'accepted')}>{busy ? 'Updating…' : 'Accept'}</Button>
          <Button size="sm" variant="outline" disabled={Boolean(busyBookingId)} onClick={() => update(booking, 'rejected')}>Reject</Button>
        </>}
        {booking.status === 'accepted' && <Button size="sm" disabled={Boolean(busyBookingId)} onClick={() => update(booking, 'in_progress')}>{busy ? 'Updating…' : 'Start work'}</Button>}
        {booking.status === 'in_progress' && <Button size="sm" disabled={Boolean(busyBookingId)} onClick={() => update(booking, 'completed')}>{busy ? 'Updating…' : 'Mark completed'}</Button>}
      </div>
    </div>
  }) : <EmptyState icon="Inbox" title="No active bookings" copy="New customer requests and accepted jobs will appear here." />}</LoadState></div></>
}

function WorkerHistory() {
  const resource = useResource(bookingsApi.listWorkerMine, [])
  return <><PageHeading eyebrow="Completed work" title="Booking history" copy="Review every booking assigned to your profile; manage active jobs under Booking requests." /><div className="dashboard-panel"><PanelHeading title="Your bookings" /><LoadState loading={resource.loading} error={resource.error}><BookingTable bookings={resource.data || []} worker /></LoadState></div></>
}

function WorkerReviews() {
  const resource = useResource(async () => {
    const worker = await workersApi.getMine()
    return reviewsApi.listForWorker(worker._id)
  }, [])
  const reviews = resource.data || []
  const average = reviews.length ? (reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length).toFixed(1) : '—'
  return <><PageHeading eyebrow="Your reputation" title="Reviews" copy="Customer feedback linked to your professional profile." /><LoadState loading={resource.loading} error={resource.error}><div className="dashboard-grid dashboard-grid-3"><StatCard label="Average rating" value={average} change={`${reviews.length} reviews`} icon="Star" tone="orange" /><StatCard label="5-star reviews" value={reviews.filter((review) => Number(review.rating) === 5).length} change="From completed jobs" icon="Sparkles" tone="green" /><StatCard label="Total reviews" value={reviews.length} change="Verified marketplace records" icon="MessageCircle" /></div><div className="dashboard-panel" style={{ marginTop: 16 }}><PanelHeading title="Customer reviews" />{reviews.length ? reviews.map((review) => <div className="review-row" key={review._id}><div className="review-head"><b>Verified customer</b><Rating value={review.rating} compact /></div><p>{review.comment}</p><small>{dateText(review.createdAt)}</small></div>) : <EmptyState icon="Star" title="No reviews yet" copy="Reviews will appear after customers submit them." />}</div></LoadState></>
}

function WorkerPayments() {
  const resource = useResource(async () => {
    const [payments, bookings] = await Promise.all([
      accountApi.payments(),
      bookingsApi.listWorkerMine(),
    ])
    return { payments, bookings }
  }, [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyBookingId, setBusyBookingId] = useState('')
  const payments = resource.data?.payments || []
  const bookings = resource.data?.bookings || []
  const paymentsByBooking = new Map()
  payments.forEach((payment) => {
    const key = String(payment.bookingId)
    paymentsByBooking.set(key, [...(paymentsByBooking.get(key) || []), payment])
  })
  const recordCash = async (bookingId, defaultAmount) => {
    const amountInput = window.prompt('Enter the actual cash amount received in PKR:', String(defaultAmount || ''))
    if (amountInput === null) return
    const amount = Number(amountInput)
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError('Enter the actual amount received as a positive whole number of PKR.')
      return
    }
    if (!window.confirm(`Confirm that you received PKR ${amount.toLocaleString()} in cash for booking #${shortId(bookingId)}?`)) return
    setError('')
    setMessage('')
    setBusyBookingId(String(bookingId))
    try {
      await accountApi.recordCashReceived(bookingId, amount)
      setMessage('Cash receipt recorded. The customer can now see it in payment history.')
      resource.reload()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyBookingId('')
    }
  }
  const actionShown = new Set()
  const paymentRows = payments.map((payment) => {
    const bookingId = String(payment.bookingId)
    const group = paymentsByBooking.get(bookingId) || []
    const canRecord = !group.some((item) => item.status === 'paid') &&
      !group.some((item) => item.status === 'pending' && item.method !== 'cash') &&
      group.some((item) => (item.method === 'cash' && ['pending', 'failed'].includes(item.status)) || item.status === 'failed')
    const showAction = canRecord && !actionShown.has(bookingId)
    if (showAction) actionShown.add(bookingId)
    const busy = busyBookingId === bookingId
    return {
      id: payment._id,
      cells: [
        shortId(payment.bookingId),
        dateText(payment.paidAt || payment.createdAt),
        money(payment.amount, payment.currency),
        payment.method || '—',
        <Badge tone={payment.status === 'paid' ? 'success' : 'warning'} dot>{statusLabel(payment.status)}</Badge>,
        showAction ? <Button size="sm" disabled={Boolean(busyBookingId)} onClick={() => recordCash(payment.bookingId, payment.amount)}>{busy ? 'Recording…' : 'Confirm cash received'}</Button> : '—',
      ],
    }
  })
  const unrecordedBookings = bookings.filter((booking) =>
    booking.status === 'completed' && !paymentsByBooking.has(String(booking._id))
  )
  const bookingRows = unrecordedBookings.map((booking) => {
    const busy = busyBookingId === String(booking._id)
    return {
      id: booking._id,
      cells: [
        shortId(booking._id),
        dateText(booking.updatedAt || booking.bookingDate),
        money(booking.serviceSnapshot?.agreedPrice),
        'Cash',
        <Badge tone="warning" dot>Not recorded</Badge>,
        <Button size="sm" disabled={Boolean(busyBookingId)} onClick={() => recordCash(booking._id, booking.serviceSnapshot?.agreedPrice)}>{busy ? 'Recording…' : 'Record cash received'}</Button>,
      ],
    }
  })
  return <><PageHeading eyebrow="Your earnings" title="Payment records" copy="Record cash only after collecting it in person. This logs the payment; it does not charge the customer." /><div className="dashboard-panel"><PanelHeading title="Payment activity" />{error && <p className="field-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}<LoadState loading={resource.loading} error={resource.error}><Table headers={['Booking', 'Date', 'Amount', 'Method', 'Status', 'Action']} rows={[...paymentRows, ...bookingRows]} empty="No payment records or completed bookings are available." /></LoadState></div></>
}

export function AdminDashboardPage() {
  const path = useLocation().pathname
  if (path === '/admin/customers') return <AdminCustomers />
  if (path === '/admin/workers') return <AdminWorkers />
  if (path === '/admin/approvals') return <AdminApprovals />
  if (path === '/admin/categories') return <AdminCategories />
  if (path === '/admin/packages') return <AdminPackages />
  if (path === '/admin/subscriptions') return <AdminSubscriptions />
  if (path === '/admin/bookings') return <AdminBookings />
  if (path === '/admin/complaints') return <AdminComplaints />
  if (path === '/admin/reports') return <AdminReports />
  return <AdminOverview />
}

function AdminOverview() {
  const resource = useResource(adminApi.getOverview, [])
  const workers = useResource(adminApi.listWorkers, [])
  const overview = resource.data || {}
  const pending = (workers.data || []).filter((worker) => worker.approvalStatus === 'pending')
  return <><PageHeading eyebrow="Administration" title="Marketplace overview" copy="Current totals from the platform collections." /><LoadState loading={resource.loading || workers.loading} error={resource.error || workers.error}><div className="dashboard-grid dashboard-grid-4"><StatCard label="Customers" value={overview.customers} change="Registered customer accounts" icon="Users" /><StatCard label="Workers" value={overview.workers} change={`${overview.pendingWorkers} pending approval`} icon="HardHat" tone="green" /><StatCard label="Bookings" value={overview.bookings} change="All booking records" icon="CalendarDays" tone="orange" /><StatCard label="Open complaints" value={overview.openComplaints} change="Requires review" icon="MessageSquareWarning" /></div><div className="dashboard-grid dashboard-grid-2" style={{ marginTop: 16 }}><div className="dashboard-panel"><PanelHeading title="Pending worker approvals" action="Review queue" to="/admin/approvals" />{pending.length ? pending.map((worker) => <div className="approval-card" key={worker._id}><Avatar name={worker.userDetails?.fullName || worker.profession} /><div className="approval-card-main"><b>{worker.userDetails?.fullName || worker.profession}</b><small>{worker.profession} · {worker.serviceAreas?.join(', ')}</small></div><Badge tone="warning">Pending</Badge></div>) : <EmptyState icon="BadgeCheck" title="No pending approvals" copy="New applications will appear here." />}</div><div className="dashboard-panel"><PanelHeading title="Payment records" /><p>{overview.payments} payment documents in the database. Payment processing itself is not configured.</p></div></div></LoadState></>
}

function AdminCustomers() {
  const resource = useResource(adminApi.listUsers, [])
  const [error, setError] = useState('')
  const customers = (resource.data || []).filter((user) => user.role === 'customer')
  const toggle = async (customer) => {
    setError('')
    try { await adminApi.updateUserStatus(customer._id, !customer.isActive); resource.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  const rows = customers.map((customer) => ({ id: customer._id, cells: [<span className="table-user"><Avatar name={customer.fullName} size="sm" /><span><b>{customer.fullName}</b><small>{customer.email}</small></span></span>, customer.phone, customer.city || '—', <Badge tone={customer.isActive ? 'success' : 'danger'} dot>{customer.isActive ? 'Active' : 'Inactive'}</Badge>, <Button size="sm" variant="outline" onClick={() => toggle(customer)}>{customer.isActive ? 'Deactivate' : 'Activate'}</Button>, dateText(customer.createdAt)] }))
  return <><PageHeading eyebrow="People on the platform" title="Customers" copy="Customer accounts loaded from MongoDB." /><div className="dashboard-panel"><PanelHeading title={`${customers.length} customers`} />{error && <p className="field-error">{error}</p>}<LoadState loading={resource.loading} error={resource.error}><Table headers={['Customer', 'Phone', 'City', 'Status', 'Manage', 'Joined']} rows={rows} /></LoadState></div></>
}

function AdminWorkers() {
  const resource = useResource(adminApi.listWorkers, [])
  const rows = (resource.data || []).map((worker) => ({ id: worker._id, cells: [<span className="table-user"><Avatar name={worker.userDetails?.fullName || worker.profession} size="sm" /><span><b>{worker.userDetails?.fullName || worker.profession}</b><small>{worker.profession}</small></span></span>, worker.serviceAreas?.join(', ') || '—', <Rating value={worker.ratingSummary?.average || 0} reviews={worker.ratingSummary?.count || 0} compact />, <Badge tone={worker.approvalStatus === 'approved' ? 'success' : worker.approvalStatus === 'rejected' ? 'danger' : 'warning'} dot>{worker.approvalStatus}</Badge>] }))
  return <><PageHeading eyebrow="The people behind the work" title="Workers" copy="Manage worker profiles using their current approval status." /><div className="dashboard-panel"><PanelHeading title="Worker profiles" /><LoadState loading={resource.loading} error={resource.error}><Table headers={['Professional', 'Service areas', 'Rating', 'Approval']} rows={rows} /></LoadState></div></>
}

function AdminApprovals() {
  const resource = useResource(adminApi.listWorkers, [])
  const [error, setError] = useState('')
  const update = async (worker, status) => {
    setError('')
    try { await adminApi.updateWorkerApproval(worker._id, status); resource.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  const pending = (resource.data || []).filter((worker) => worker.approvalStatus === 'pending')
  return <><PageHeading eyebrow="Quality control" title="Worker approvals" copy="Review submitted worker profiles and set their approval status." /><div className="dashboard-panel"><PanelHeading title={`${pending.length} pending applications`} /><LoadState loading={resource.loading} error={resource.error}>{error && <p className="field-error">{error}</p>}{pending.length ? pending.map((worker) => <div className="approval-card" key={worker._id}><Avatar name={worker.userDetails?.fullName || worker.profession} /><div className="approval-card-main"><b>{worker.userDetails?.fullName || worker.profession}</b><small>{worker.profession} · {worker.serviceAreas?.join(', ')}</small></div><div className="approval-actions"><Button size="sm" onClick={() => update(worker, 'approved')}>Approve</Button><Button size="sm" variant="outline" onClick={() => update(worker, 'rejected')}>Reject</Button></div></div>) : <EmptyState icon="BadgeCheck" title="Approval queue is clear" copy="New applications will appear here." />}</LoadState></div></>
}

function AdminCategories() {
  const resource = useResource(adminApi.listCategories, [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const create = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(event.currentTarget)
    setError('')
    setMessage('')
    try {
      await adminApi.createCategory({ name: form.get('name'), slug: form.get('slug'), description: form.get('description'), icon: form.get('icon') })
      formElement.reset()
      resource.reload()
      setMessage('Category created.')
    } catch (requestError) { setError(requestError.message) }
  }
  const toggle = async (category) => {
    setError('')
    try { await adminApi.updateCategory(category._id, { isActive: !category.isActive }); resource.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  return <><PageHeading eyebrow="Marketplace taxonomy" title="Categories" copy="Create or deactivate categories used in the marketplace." /><div className="dashboard-grid dashboard-grid-2"><div className="dashboard-panel"><PanelHeading title="Add category" /><form onSubmit={create}><Field label="Name" name="name" required /><Field label="Slug" name="slug" required /><Field label="Description" name="description" /><Field label="Icon name" name="icon" /><Button type="submit">Add category <Plus size={14} /></Button></form>{error && <p className="field-error">{error}</p>}{message && <p>{message}</p>}</div><div className="dashboard-panel"><PanelHeading title="Categories" /><LoadState loading={resource.loading} error={resource.error}>{(resource.data || []).map((category) => <div className="service-offering" key={category._id}><div><strong>{category.name}</strong><small>{category.slug} · {category.description}</small></div><div><Badge tone={category.isActive ? 'success' : 'warning'} dot>{category.isActive ? 'Active' : 'Inactive'}</Badge><Button size="sm" variant="outline" onClick={() => toggle(category)}>{category.isActive ? 'Deactivate' : 'Activate'}</Button></div></div>)}</LoadState></div></div></>
}

function AdminPackages() {
  const resource = useResource(adminApi.listPackages, [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const create = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setError('')
    setMessage('')
    try {
      await adminApi.createPackage({
        name: form.get('name'),
        slug: form.get('slug'),
        description: form.get('description'),
        price: Number(form.get('price')),
        currency: form.get('currency'),
        durationDays: Number(form.get('durationDays')),
        benefits: {
          discountPercentage: Number(form.get('discountPercentage')),
          priorityBooking: form.get('priorityBooking') === 'on',
          freeServiceVisits: Number(form.get('freeServiceVisits')),
        },
        features: String(form.get('features')).split('\n').map((feature) => feature.trim()).filter(Boolean),
      })
      formElement.reset()
      resource.reload()
      setMessage('Package created.')
    } catch (requestError) { setError(requestError.message) }
  }
  const toggle = async (pkg) => {
    setError('')
    try { await adminApi.updatePackage(pkg._id, { isActive: !pkg.isActive }); resource.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  return <><PageHeading eyebrow="Marketplace plans" title="Packages" copy="Manage packages using the stored package document fields." /><div className="dashboard-grid dashboard-grid-2"><div className="dashboard-panel"><PanelHeading title="Create package" /><form onSubmit={create}><Field label="Name" name="name" required /><Field label="Slug" name="slug" required /><Field label="Description" name="description" /><div className="dashboard-grid dashboard-grid-2"><Field label="Price" name="price" type="number" min="0" required /><Field label="Currency" name="currency" defaultValue="PKR" required /><Field label="Duration (days)" name="durationDays" type="number" min="1" required /><Field label="Discount percentage" name="discountPercentage" type="number" min="0" defaultValue="0" /><Field label="Free service visits" name="freeServiceVisits" type="number" min="0" defaultValue="0" /></div><label className="field"><span><input type="checkbox" name="priorityBooking" /> Priority booking</span></label><label className="field"><span>Features (one per line)</span><textarea name="features" rows="4" /></label><Button type="submit">Create package <Plus size={14} /></Button>{error && <p className="field-error">{error}</p>}{message && <p>{message}</p>}</form></div><div className="dashboard-panel"><PanelHeading title="Existing packages" /><LoadState loading={resource.loading} error={resource.error}>{(resource.data || []).length ? resource.data.map((pkg) => <div className="service-offering" key={pkg._id}><div><strong>{pkg.name}</strong><small>{money(pkg.price, pkg.currency)} · {pkg.durationDays} days</small></div><div><Badge tone={pkg.isActive ? 'success' : 'warning'} dot>{pkg.isActive ? 'Active' : 'Inactive'}</Badge><Button size="sm" variant="outline" onClick={() => toggle(pkg)}>{pkg.isActive ? 'Deactivate' : 'Activate'}</Button></div></div>) : <EmptyState icon="PackageOpen" title="No packages" copy="Create a package to display it in the marketplace." />}</LoadState></div></div></>
}

function AdminSubscriptions() {
  const resource = useResource(adminApi.listSubscriptions, [])
  const rows = (resource.data || []).map((item) => ({ id: item._id, cells: [shortId(item._id), item.packageSnapshot?.name, shortId(item.userId), money(item.packageSnapshot?.price, item.packageSnapshot?.currency), <Badge tone={item.status === 'active' ? 'success' : 'warning'} dot>{item.status}</Badge>, <Badge tone={item.paymentStatus === 'paid' ? 'success' : 'warning'} dot>{item.paymentStatus}</Badge>, dateText(item.startDate)] }))
  return <><PageHeading eyebrow="Membership" title="Subscriptions" copy="Review subscription and payment states stored for customers." /><div className="dashboard-panel"><PanelHeading title="Subscription records" /><LoadState loading={resource.loading} error={resource.error}><Table headers={['Reference', 'Package', 'Customer', 'Price', 'Status', 'Payment', 'Start date']} rows={rows} /></LoadState></div></>
}

function AdminBookings() {
  const resource = useResource(adminApi.listBookings, [])
  const rows = (resource.data || []).map((booking) => ({ id: booking._id, cells: [shortId(booking._id), booking.serviceSnapshot?.serviceName || 'Service', shortId(booking.customerId), shortId(booking.workerId), dateText(booking.bookingDate), <Badge tone={booking.status === 'completed' ? 'success' : 'warning'} dot>{booking.status}</Badge>] }))
  return <><PageHeading eyebrow="Every booking in one place" title="Bookings" copy="Monitor actual platform bookings." /><div className="dashboard-panel"><PanelHeading title="Booking records" /><LoadState loading={resource.loading} error={resource.error}><Table headers={['Reference', 'Service', 'Customer', 'Worker', 'Date', 'Status']} rows={rows} /></LoadState></div></>
}

function AdminComplaints() {
  const resource = useResource(adminApi.listComplaints, [])
  const [error, setError] = useState('')
  const resolve = async (complaint) => {
    const resolution = window.prompt('Enter the resolution to save:')
    if (!resolution?.trim()) return
    setError('')
    try { await adminApi.resolveComplaint(complaint._id, resolution); resource.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  return <><PageHeading eyebrow="Keep trust strong" title="Complaints" copy="Review customer issues and record a resolution." /><div className="dashboard-panel"><PanelHeading title="Complaint records" /><LoadState loading={resource.loading} error={resource.error}>{error && <p className="field-error">{error}</p>}{resource.data?.length ? resource.data.map((complaint) => <div className="approval-card" key={complaint._id}><div className="approval-card-main"><b>{complaint.category} · Booking #{shortId(complaint.bookingId)}</b><small>Customer #{shortId(complaint.customerId)} · {dateText(complaint.createdAt)}</small><p>{complaint.description}</p>{complaint.resolution && <small>Resolution: {complaint.resolution}</small>}</div><div className="approval-actions"><Badge tone={complaint.status === 'resolved' ? 'success' : 'warning'} dot>{complaint.status}</Badge>{complaint.status !== 'resolved' && <Button size="sm" onClick={() => resolve(complaint)}>Resolve</Button>}</div></div>) : <EmptyState icon="MessageSquareWarning" title="No complaints" copy="Customer complaints will appear here." />}</LoadState></div></>
}

function AdminReports() {
  const resource = useResource(adminApi.getOverview, [])
  const data = resource.data || {}
  return <><PageHeading eyebrow="Platform data" title="Reports & analytics" copy="Counts are calculated from the current database collections." /><LoadState loading={resource.loading} error={resource.error}><div className="dashboard-grid dashboard-grid-3"><StatCard label="Customers" value={data.customers} change="Registered customer accounts" icon="Users" /><StatCard label="Workers" value={data.workers} change={`${data.pendingWorkers} pending approval`} icon="HardHat" tone="green" /><StatCard label="Bookings" value={data.bookings} change="All recorded booking documents" icon="CalendarDays" tone="orange" /><StatCard label="Payments" value={data.payments} change="Payment records, not processed totals" icon="WalletCards" /><StatCard label="Complaints" value={data.complaints} change={`${data.openComplaints} open`} icon="MessageSquareWarning" /></div></LoadState></>
}

export function NotificationsPage({ role }) {
  const resource = useResource(accountApi.notifications, [])
  const [error, setError] = useState('')
  const markAll = async () => {
    setError('')
    try { await accountApi.markNotificationsRead(); resource.reload() }
    catch (requestError) { setError(requestError.message) }
  }
  return <><PageHeading eyebrow="Stay in the loop" title="Notifications" copy={role === 'worker' ? 'Updates for your worker account.' : 'Account updates and booking activity.'} action={<Button variant="outline" onClick={markAll}>Mark all as read</Button>} />{error && <p className="field-error">{error}</p>}<LoadState loading={resource.loading} error={resource.error}><div className="notification-list">{resource.data?.length ? resource.data.map((item) => <div className={`notification-item ${!item.isRead ? 'unread' : ''}`} key={item._id}><span className="notification-icon"><IconForNotification type={item.type} /></span><div><h3>{item.title}</h3><p>{item.message}</p><time>{dateText(item.createdAt)}</time></div></div>) : <EmptyState icon="Bell" title="No notifications" copy="New notifications for your account will appear here." />}</div></LoadState></>
}

function IconForNotification({ type }) {
  const NotificationIcon = notificationIcons.get(type) || Bell
  return <NotificationIcon size={17} aria-hidden="true" />
}
