
import { apiRequest } from './api'

export const reviewsApi = {
  listForWorker: (workerId) =>
    apiRequest(`/reviews/worker/${workerId}`),

  create: (payload) =>
    apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listMine: () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const userId = user.id || user._id
    if (!userId) throw new Error('Sign in to view your reviews')
    return apiRequest(`/reviews/customer/${userId}`)
  },
}
