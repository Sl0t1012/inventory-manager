
export const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
).replace(/\/$/, '')

export const AUTH_UNAUTHORIZED_EVENT = 'auth:unauthorized'

function getErrorMessage(data, response) {
  const baseMessage =
    data.message || `Error del servidor: ${response.status}`

  if (Array.isArray(data.errors) && data.errors.length > 0) {
    const details = data.errors
      .map((item) =>
        typeof item === 'string' ? item : item.msg || item.message
      )
      .filter(Boolean)

    if (details.length > 0) {
      return `${baseMessage}: ${details.join('. ')}`
    }
  }

  return baseMessage
}

const api = {
  async request(endpoint, options = {}) {
    const token = localStorage.getItem('token')

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    let response

    try {
      response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      })
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error(
          'No se pudo conectar con el servidor. Comprueba que el backend esté funcionando.',
          { cause: error }
        )
      }

      throw error
    }

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      const isExpiredSession =
        response.status === 401 && Boolean(token) && endpoint !== '/auth/login'

      if (isExpiredSession) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT))
      }

      const error = new Error(getErrorMessage(data, response))
      error.status = response.status
      error.errors = data.errors || null

      if (data.remaining_attempts !== undefined) {
        error.remainingAttempts = data.remaining_attempts
      }

      throw error
    }

    return data
  },

  get(endpoint) {
    return this.request(endpoint)
  },

  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  delete(endpoint) {
    return this.request(endpoint, {
      method: 'DELETE',
    })
  },
}

export default api
