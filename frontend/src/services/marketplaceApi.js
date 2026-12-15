import { apiRequest } from './api'

export const marketplaceApi = {
  categories: () => apiRequest('/categories'),
  services: () => apiRequest('/services'),
  servicesByCategory: (categoryId) => apiRequest(`/services/category/${categoryId}`),
  packages: () => apiRequest('/packages'),
  subscribe: (packageId) => apiRequest('/subscriptions', {
    method: 'POST',
    body: JSON.stringify({ packageId }),
  }),
}
