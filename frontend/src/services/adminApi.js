import { apiRequest } from './api'

export const adminApi = {
  getOverview: () => apiRequest('/admin/overview'),
  listWorkers: () => apiRequest('/admin/workers'),
  updateWorkerApproval: (workerId, status) => apiRequest(`/admin/workers/${workerId}/approval`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  listComplaints: () => apiRequest('/admin/complaints'),
  resolveComplaint: (complaintId, resolution) => apiRequest(`/admin/complaints/${complaintId}/resolve`, { method: 'PATCH', body: JSON.stringify({ resolution }) }),
  listUsers: () => apiRequest('/admin/users'),
  updateUserStatus: (userId, isActive) => apiRequest(`/admin/users/${userId}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),
  listCategories: () => apiRequest('/admin/categories'),
  createCategory: (payload) => apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (categoryId, payload) => apiRequest(`/admin/categories/${categoryId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  listPackages: () => apiRequest('/admin/packages'),
  createPackage: (payload) => apiRequest('/admin/packages', { method: 'POST', body: JSON.stringify(payload) }),
  updatePackage: (packageId, payload) => apiRequest(`/admin/packages/${packageId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  listSubscriptions: () => apiRequest('/admin/subscriptions'),
  listBookings: () => apiRequest('/bookings'),
}
