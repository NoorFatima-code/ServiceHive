import { apiRequest } from './api'

function currentUserId() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const id = user.id || user._id
  if (!id) throw new Error('Sign in to access your account data')
  return id
}

export const accountApi = {
  notifications: () => apiRequest(`/notifications/${currentUserId()}`),
  markNotificationRead: (notificationId) => apiRequest(`/notifications/${notificationId}/read`, {
    method: 'PATCH',
  }),
  markNotificationsRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
  complaints: () => apiRequest(`/complaints/user/${currentUserId()}`),
  createComplaint: (payload) => apiRequest('/complaints', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  subscriptions: () => apiRequest(`/subscriptions/user/${currentUserId()}`),
  cancelSubscription: (subscriptionId) => apiRequest(`/subscriptions/${subscriptionId}/cancel`, {
    method: 'PATCH',
  }),
  payments: () => apiRequest('/payments/mine'),
  recordCashReceived: (bookingId, amount) => apiRequest('/payments/cash-received', {
    method: 'POST',
    body: JSON.stringify({ bookingId, amount }),
  }),
}
