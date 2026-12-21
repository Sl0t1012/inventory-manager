
import api from './api'

const categoryService = {
  async getCategories() {
    const data = await api.get('/categories')

    if (!Array.isArray(data)) {
      throw new Error(
        'El servidor no devolvió una lista válida de categorías.'
      )
    }

    return data
  },

  async getCategoryById(id) {
    return api.get(`/categories/${id}`)
  },

  async createCategory(categoryData) {
    return api.post('/categories', categoryData)
  },

  async updateCategory(id, categoryData) {
    return api.put(`/categories/${id}`, categoryData)
  },

  async deleteCategory(id) {
    return api.delete(`/categories/${id}`)
  },
}

export default categoryService
