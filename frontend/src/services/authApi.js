
import { apiRequest } from './api'

const AUTH_CHANGE_EVENT = 'servicehive:auth-change'

export function getStoredUser() {
  if (!localStorage.getItem('token')) return null
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    return ['customer', 'worker', 'admin'].includes(user?.role) ? user : null
  } catch {
    return null
  }
}

export function workspacePathForRole(role) {
  return {
    customer: '/customer',
    worker: '/worker',
    admin: '/admin',
  }[role] || null
}

function saveSession(data) {
  localStorage.setItem('token', data.token)
  localStorage.setItem('user', JSON.stringify(data.user))
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export const authApi = {
  login: async (payload) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    saveSession(data)

    return data
  },

  register: async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    saveSession(data)

    return data
  },

  getProfile: async () => {
    const user = await apiRequest('/auth/me')
    localStorage.setItem('user', JSON.stringify(user))
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
    return user
  },

  updateProfile: async (payload) => {
    const user = await apiRequest('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
    localStorage.setItem('user', JSON.stringify(user))
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
    return user
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
  },
}

export const authChangeEvent = AUTH_CHANGE_EVENT
