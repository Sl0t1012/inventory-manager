
import api from './api'

const dashboardService = {
  async getStatistics() {
    const data = await api.get('/dashboard')

    if (!data.statistics) {
      throw new Error(
        'El servidor no devolvió las estadísticas del Dashboard.'
      )
    }

    return data.statistics
  },

  async getLowStockProducts() {
    const data = await api.get('/products/low-stock')

    return data.products || []
  },

  async getRecentMovements() {
    const data = await api.get('/reports/movements')

    return data.movements || []
  },
}

export default dashboardService
