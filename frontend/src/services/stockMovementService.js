
import api from './api'

const stockMovementService = {
  async getMovements() {
    const data = await api.get('/stock-movements')

    if (Array.isArray(data)) return data

    return data.movements || []
  },

  async createMovement(movementData) {
    return api.post('/stock-movements', movementData)
  },

  // Registrar salidas de varios productos
  async createBulkMovement(movementData) {
    return api.post('/stock-movements/bulk', movementData)
  },

  async getMovementsByProduct(productId) {
    const data = await api.get(`/stock-movements/product/${productId}`)

    return Array.isArray(data) ? data : []
  },

  async correctMovement(movementId, correctionData) {
    return api.put(
      `/stock-movements/${movementId}/correction`,
      correctionData
    )
  },

  async getCorrections(movementId) {
    const data = await api.get(
      `/stock-movements/${movementId}/corrections`
    )

    return Array.isArray(data.corrections) ? data.corrections : []
  },
}

export default stockMovementService
