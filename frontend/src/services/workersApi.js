
import { apiRequest } from './api'

export const workersApi = {
  list: () => apiRequest('/workers'),

  nearby: ({ longitude, latitude, radiusKm = 15 }) =>
    apiRequest(`/workers/nearby?longitude=${encodeURIComponent(longitude)}&latitude=${encodeURIComponent(latitude)}&radiusKm=${encodeURIComponent(radiusKm)}`),

  getById: (workerId) => apiRequest(`/workers/${workerId}`),

  getMine: () => apiRequest('/workers/me'),

  applicationStatus: () => apiRequest('/workers/application/status'),

  apply: (payload) =>
    apiRequest('/workers/application', { method: 'POST', body: JSON.stringify(payload) }),

  updateMine: (payload) =>
    apiRequest('/workers/me', { method: 'PATCH', body: JSON.stringify(payload) }),

  addService: (payload) =>
    apiRequest('/workers/me/services', { method: 'POST', body: JSON.stringify(payload) }),

  updateService: (serviceId, payload) =>
    apiRequest(`/workers/me/services/${serviceId}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  removeService: (serviceId) =>
    apiRequest(`/workers/me/services/${serviceId}`, { method: 'DELETE' }),
}
