
import { apiRequest } from './api'

export const bookingsApi = {
  listMine: () => apiRequest('/bookings/mine'),

  listWorkerMine: () => apiRequest('/bookings/worker/mine'),

  create: (payload) =>
    apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStatus: (bookingId, status) =>
    apiRequest(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
}
