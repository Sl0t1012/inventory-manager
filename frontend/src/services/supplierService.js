
import api from './api'

const supplierService = {
  async getSuppliers() {
    const data = await api.get('/suppliers')

    if (!Array.isArray(data)) {
      throw new Error(
        'El servidor no devolvió una lista válida de proveedores.'
      )
    }

    return data
  },

  async getSupplierById(id) {
    return api.get(`/suppliers/${id}`)
  },

  async createSupplier(supplierData) {
    return api.post('/suppliers', supplierData)
  },

  async updateSupplier(id, supplierData) {
    return api.put(`/suppliers/${id}`, supplierData)
  },

  async deleteSupplier(id) {
    return api.delete(`/suppliers/${id}`)
  },
}

export default supplierService
