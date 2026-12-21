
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
}

export default authService
