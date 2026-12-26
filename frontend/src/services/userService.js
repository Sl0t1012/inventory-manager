import api from './api'

const userService = {
  async getUsers() {
    const data = await api.get('/users')

    if (!Array.isArray(data)) {
      throw new Error('El servidor no devolvió una lista válida de usuarios.')
    }

    return data
  },

  async getUserById(id) {
    return api.get(`/users/${id}`)
  },

  async updateUserRole(id, role) {
    return api.put(`/users/${id}/role`, { role })
  },

  async deleteUser(id) {
    return api.delete(`/users/${id}`)
  },
}

export default userService
