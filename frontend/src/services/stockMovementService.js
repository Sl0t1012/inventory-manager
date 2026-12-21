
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
}

export default stockMovementService
