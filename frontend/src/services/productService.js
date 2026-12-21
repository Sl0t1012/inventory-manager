
import api from './api'

const productService = {
  async getProducts() {
    const data = await api.get('/products')

    if (Array.isArray(data)) {
      return data
    }

    return data.products || []
  },

  async getProductById(id) {
    return api.get(`/products/${id}`)
  },

  async createProduct(productData) {
    return api.post('/products', productData)
  },

  async updateProduct(id, productData) {
    return api.put(`/products/${id}`, productData)
  },

  async deleteProduct(id) {
    return api.delete(`/products/${id}`)
  },
}

export default productService
