
import api from './api'

const authService = {
  async login(email, password) {
    const data = await api.post('/auth/login', {
      email,
      password,
    })

    if (!data.token) {
      throw new Error('El servidor no devolvió un token de autenticación.')
    }

    localStorage.setItem('token', data.token)

    if (data.user) {
      localStorage.setItem('user', JSON.stringify(data.user))
    }

    return data
  },

  getCurrentUser() {
    const user = localStorage.getItem('user')

    if (!user) {
      return null
    }

    try {
      return JSON.parse(user)
    } catch {
      localStorage.removeItem('user')
      return null
    }
  },

  logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },

  async register(userData) {
    return api.post('/auth/register', userData)
  },

  async getMe() {
    return api.get('/auth/me')
  },

  async updateProfile(profileData) {
    return api.put('/auth/me', profileData)
  },

  async changePassword(passwordData) {
    return api.put('/auth/me/password', passwordData)
  },

  async getBlockedIps() {
    const data = await api.get('/auth/blocked-ips')

    return Array.isArray(data.blocked_ips) ? data.blocked_ips : []
  },

  async unlockIp(ipAddress) {
    return api.post('/auth/blocked-ips/unlock', {
      ip_address: ipAddress,
    })
  },
}

export default authService
