export const categories = [
  { id: 'electrical', label: 'Electrician', icon: 'Zap', detail: 'Wiring, fans, lights and switchboards', jobs: '48 professionals', tone: 'orange' },
  { id: 'plumbing', label: 'Plumber', icon: 'Droplets', detail: 'Leaks, taps, pipes and fittings', jobs: '36 professionals', tone: 'blue' },
  { id: 'ac', label: 'AC Technician', icon: 'Snowflake', detail: 'Installation, service and repair', jobs: '29 professionals', tone: 'mint' },
]

export const packages = [
  { id: 'home-care-basic', name: 'Home Care Basic', price: 'PKR 2,499', cadence: 'per month', detail: 'For small homes that need reliable everyday support.', features: ['1 priority visit each month', 'Basic electrical or plumbing fixes', 'Transparent material estimates'], tone: 'sand', popular: false },
  { id: 'home-care-plus', name: 'Home Care Plus', price: 'PKR 4,999', cadence: 'per month', detail: 'A balanced plan for families who want fewer surprises.', features: ['2 priority visits each month', 'Electrical, plumbing or AC service', '10% off additional visits'], tone: 'orange', popular: true },
  { id: 'home-care-complete', name: 'Home Care Complete', price: 'PKR 8,499', cadence: 'per month', detail: 'Ongoing peace of mind for a busy household.', features: ['4 priority visits each month', 'All three service categories', 'Priority booking and support'], tone: 'navy', popular: false },
]

export const workers = [
  { id: 'ali-raza', name: 'Ali Raza', role: 'Master Electrician', category: 'Electrician', city: 'Wah Cantt', rating: 4.9, reviews: 27, experience: '8 years', price: 'PKR 1,000–3,500', hourly: 1000, location: 'Lala Rukh', distance: '1.8 km', availability: 'Available today', image: '/images/worker-electrician.jpg', verified: true, badge: 'Top rated', bio: 'Ali specialises in safe residential wiring, fault finding, ceiling fans, and energy-efficient lighting installations across Wah Cantt.' },
  { id: 'usman-khan', name: 'Usman Khan', role: 'Plumbing Specialist', category: 'Plumber', city: 'Wah Cantt', rating: 4.8, reviews: 19, experience: '6 years', price: 'PKR 800–2,800', hourly: 800, location: 'New City', distance: '2.4 km', availability: 'Available in 2 hrs', image: '/images/worker-plumber.jpg', verified: true, badge: 'Fast responder', bio: 'From leaking taps to bathroom fittings, Usman brings a tidy finish and clear estimates to every visit.' },
  { id: 'hamza-shah', name: 'Hamza Shah', role: 'AC Technician', category: 'AC Technician', city: 'Wah Cantt', rating: 4.7, reviews: 16, experience: '7 years', price: 'PKR 1,200–4,500', hourly: 1200, location: 'Cantt Bazaar', distance: '3.1 km', availability: 'Available today', image: '/images/worker-handyman.jpg', verified: true, badge: 'Most booked', bio: 'Hamza handles seasonal AC service, installation checks, gas refills, and practical repair advice for homes in Wah Cantt.' },
  { id: 'sana-iqbal', name: 'Sana Iqbal', role: 'Electrical Technician', category: 'Electrician', city: 'Wah Cantt', rating: 4.9, reviews: 22, experience: '5 years', price: 'PKR 900–2,900', hourly: 900, location: 'Wah Model Town', distance: '3.2 km', availability: 'Available today', image: '/images/worker-hero.jpg', verified: true, badge: 'Highly trusted', bio: 'Sana focuses on careful diagnostics, clear communication, and neat finishing for family homes.' },
  { id: 'bilal-ahmed', name: 'Bilal Ahmed', role: 'AC & Cooling Pro', category: 'AC Technician', city: 'Wah Cantt', rating: 4.6, reviews: 11, experience: '7 years', price: 'PKR 1,300–4,800', hourly: 1300, location: 'Taxila Road', distance: '5.6 km', availability: 'Available this week', image: '/images/worker-electrician.jpg', verified: true, badge: 'Verified pro', bio: 'Bilal diagnoses first, explains the fix, and keeps home cooling repair straightforward with itemised estimates.' },
  { id: 'maryam-noor', name: 'Maryam Noor', role: 'Plumbing Assistant', category: 'Plumber', city: 'Wah Cantt', rating: 4.8, reviews: 14, experience: '4 years', price: 'PKR 750–2,400', hourly: 750, location: 'Islamabad Road', distance: '6.2 km', availability: 'Available Friday', image: '/images/worker-handyman.jpg', verified: true, badge: 'Detail focused', bio: 'Maryam brings a calm, careful approach to plumbing repairs and small home maintenance jobs.' },
]

export const testimonials = [
  { quote: 'I booked an electrician in under five minutes and he arrived exactly when he said he would. That alone is a big deal.', name: 'Ayesha Malik', role: 'Client in Wah Cantt', initials: 'AM' },
  { quote: 'The upfront price range made it easy to decide. No awkward bargaining at the door and the work was beautifully finished.', name: 'Fahad Siddiqui', role: 'Client in Wah Cantt', initials: 'FS' },
  { quote: 'A clear platform helps me spend less time chasing leads and more time doing work I am proud of.', name: 'Naveed Iqbal', role: 'Verified professional in Wah Cantt', initials: 'NI' },
]

export const bookings = [
  { id: 'BK-2048', service: 'Ceiling fan installation', category: 'Electrician', worker: 'Ali Raza', date: '18 Dec 2026', time: '11:30 AM', status: 'Confirmed', amount: 'PKR 2,400', address: 'House 22, Lala Rukh, Wah Cantt', image: '/images/worker-electrician.jpg' },
  { id: 'BK-2039', service: 'Kitchen tap replacement', category: 'Plumber', worker: 'Usman Khan', date: '04 Dec 2026', time: '02:00 PM', status: 'Completed', amount: 'PKR 1,850', address: 'New City, Wah Cantt', image: '/images/worker-plumber.jpg' },
  { id: 'BK-2014', service: 'AC maintenance visit', category: 'AC Technician', worker: 'Hamza Shah', date: '22 Nov 2026', time: '04:30 PM', status: 'Completed', amount: 'PKR 2,100', address: 'Cantt Bazaar, Wah Cantt', image: '/images/worker-handyman.jpg' },
  { id: 'BK-1998', service: 'Monthly home care visit', category: 'Home package', worker: 'Sana Iqbal', date: '16 Nov 2026', time: '10:00 AM', status: 'Cancelled', amount: 'PKR 2,499', address: 'Wah Model Town, Wah Cantt', image: '/images/worker-hero.jpg' },
]

export const workerRequests = [
  { id: 'REQ-82', customer: 'Mariam Qureshi', service: 'Switchboard repair', date: 'Tomorrow, 10:00 AM', area: 'Lala Rukh', amount: 'PKR 1,800–2,500', avatar: 'MQ', urgent: true },
  { id: 'REQ-79', customer: 'Hassan Ali', service: 'AC service visit', date: '21 Dec, 03:30 PM', area: 'New City', amount: 'PKR 2,500–4,000', avatar: 'HA', urgent: false },
  { id: 'REQ-76', customer: 'Sara Shahid', service: 'Ceiling fan installation', date: '23 Dec, 11:00 AM', area: 'Wah Model Town', amount: 'PKR 1,500–2,200', avatar: 'SS', urgent: false },
]

export const adminStats = [
  { label: 'Total customers', value: '426', change: '+12.8%', trend: 'up', icon: 'Users' },
  { label: 'Verified professionals', value: '113', change: '+8.4%', trend: 'up', icon: 'BadgeCheck' },
  { label: 'Pending approvals', value: '08', change: 'Needs review', trend: 'neutral', icon: 'ClipboardCheck' },
  { label: 'Total bookings', value: '1,806', change: '+18.2%', trend: 'up', icon: 'CalendarCheck2' },
]

export const notifications = [
  { id: 1, title: 'Booking confirmed', copy: 'Ali Raza accepted your ceiling fan installation in Lala Rukh.', time: '12 min ago', kind: 'booking', unread: true },
  { id: 2, title: 'Your review is live', copy: 'Thanks for helping Wah Cantt choose trusted professionals.', time: 'Yesterday', kind: 'review', unread: true },
  { id: 3, title: 'Monthly packages are live', copy: 'Choose a simple home care plan for regular support.', time: '2 days ago', kind: 'spark', unread: false },
  { id: 4, title: 'Payment receipt ready', copy: 'Receipt for booking BK-2039 is ready to view.', time: '4 days ago', kind: 'payment', unread: false },
]

export const reviews = [
  { id: 1, worker: 'Ali Raza', service: 'Ceiling fan installation', rating: 5, date: '04 Dec 2026', copy: 'Very punctual, explained the issue clearly, and left the room spotless.' },
  { id: 2, worker: 'Usman Khan', service: 'Kitchen tap replacement', rating: 5, date: '22 Nov 2026', copy: 'Quick response and a clean finish. I appreciated the upfront estimate.' },
]

export const chartData = [18, 24, 20, 32, 28, 39, 36, 42, 38, 49, 45, 58]
export const monthlyLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
