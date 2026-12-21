
const API_URL = 'http://localhost:3000/api'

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

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message || `Error del servidor: ${response.status}`
        )
      }

      return data
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error(
          'No se pudo conectar con el servidor. Comprueba que el backend esté funcionando.'
        )
      }

      throw error
    }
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
