
import api from './api'

const reportService = {
  // REPORTE DE INVENTARIO ACTUAL
  async getInventoryReport() {
    return api.get('/reports/inventory')
  },

  // REPORTE DE PRODUCTOS CON STOCK BAJO
  async getLowStockReport() {
    return api.get('/reports/low-stock')
  },

  // REPORTE DE ENTRADAS Y SALIDAS POR FECHAS
  async getMovementsReport(filters = {}) {
    const params = new URLSearchParams()

    if (filters.start_date) {
      params.append('start_date', filters.start_date)
    }

    if (filters.end_date) {
      params.append('end_date', filters.end_date)
    }

    const queryString = params.toString()

    const endpoint = queryString
      ? `/reports/movements?${queryString}`
      : '/reports/movements'

    return api.get(endpoint)
  },
}

export default reportService
