
import { useCallback, useEffect, useMemo, useState } from 'react'
import reportService from '../services/reportService'

function getToday() {
  const now = new Date()
  return formatDateInput(now)
}

function formatDateInput(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getPeriodRange(period, selectedPeriod) {
  if (!selectedPeriod) return { start_date: '', end_date: '' }

  let start
  let end

  if (period === 'DAY') {
    start = new Date(`${selectedPeriod}T12:00:00`)
    end = new Date(start)
  }

  if (period === 'WEEK') {
    start = new Date(`${selectedPeriod}T12:00:00`)

    const dayOfWeek = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - dayOfWeek)

    end = new Date(start)
    end.setDate(end.getDate() + 6)
  }

  if (period === 'MONTH') {
    const [year, month] = selectedPeriod.split('-').map(Number)

    start = new Date(year, month - 1, 1, 12)
    end = new Date(year, month, 0, 12)
  }

  if (period === 'YEAR') {
    const year = Number(selectedPeriod)

    start = new Date(year, 0, 1, 12)
    end = new Date(year, 11, 31, 12)
  }

  return {
    start_date: formatDateInput(start),
    end_date: formatDateInput(end),
  }
}

function formatDate(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatCurrency(value) {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function Reports() {
  const [activeTab, setActiveTab] = useState('INVENTORY')

  const [period, setPeriod] = useState('MONTH')
  const [selectedPeriod, setSelectedPeriod] = useState(
    getToday().slice(0, 7)
  )

  const [inventory, setInventory] = useState([])
  const [movements, setMovements] = useState([])

  const [inventoryLoading, setInventoryLoading] = useState(true)
  const [movementsLoading, setMovementsLoading] = useState(false)

  const [inventoryError, setInventoryError] = useState('')
  const [movementsError, setMovementsError] = useState('')

  const [search, setSearch] = useState('')

  const periodRange = useMemo(
    () => getPeriodRange(period, selectedPeriod),
    [period, selectedPeriod]
  )

  const loadInventory = useCallback(async () => {
    try {
      setInventoryLoading(true)
      setInventoryError('')

      const data = await reportService.getInventoryReport()

      setInventory(Array.isArray(data.products) ? data.products : [])
    } catch (error) {
      console.error('Error al cargar existencias:', error)
      setInventoryError(
        error.message || 'No fue posible cargar el reporte de existencias.'
      )
    } finally {
      setInventoryLoading(false)
    }
  }, [])

  const loadMovements = useCallback(async () => {
    try {
      setMovementsLoading(true)
      setMovementsError('')

      const data = await reportService.getMovementsReport(periodRange)

      setMovements(
        Array.isArray(data.movements)
          ? data.movements
          : Array.isArray(data.rows)
            ? data.rows
            : []
      )
    } catch (error) {
      console.error('Error al cargar movimientos del reporte:', error)
      setMovementsError(
        error.message || 'No fue posible cargar el reporte de movimientos.'
      )
    } finally {
      setMovementsLoading(false)
    }
  }, [periodRange])

  useEffect(() => {
    loadInventory()
  }, [loadInventory])

  useEffect(() => {
    loadMovements()
  }, [loadMovements])

  const filteredInventory = useMemo(() => {
    const searchText = search.trim().toLowerCase()

    return inventory.filter((product) => {
      return (
        !searchText ||
        String(product.name || '').toLowerCase().includes(searchText) ||
        String(product.sku || '').toLowerCase().includes(searchText) ||
        String(product.category || '').toLowerCase().includes(searchText)
      )
    })
  }, [inventory, search])

  const filteredMovements = useMemo(() => {
    const searchText = search.trim().toLowerCase()

    return movements.filter((movement) => {
      const matchesType =
        activeTab === 'ENTRIES'
          ? movement.type === 'IN'
          : movement.type === 'OUT'

      const matchesSearch =
        !searchText ||
        String(movement.product_name || '').toLowerCase().includes(searchText) ||
        String(movement.sku || '').toLowerCase().includes(searchText) ||
        String(movement.description || '').toLowerCase().includes(searchText)

      return matchesType && matchesSearch
    })
  }, [movements, activeTab, search])

  const inventoryValue = inventory.reduce(
    (total, product) => total + Number(product.total_value || 0),
    0
  )

  const lowStockCount = inventory.filter(
    (product) =>
      product.stock_status === 'LOW' ||
      Number(product.stock) <= Number(product.min_stock)
  ).length

  const entryMovements = movements.filter(
    (movement) => movement.type === 'IN'
  )

  const exitMovements = movements.filter(
    (movement) => movement.type === 'OUT'
  )

  const totalEntryQuantity = entryMovements.reduce(
    (total, movement) => total + Number(movement.quantity || 0),
    0
  )

  const totalExitQuantity = exitMovements.reduce(
    (total, movement) => total + Number(movement.quantity || 0),
    0
  )

  const resetPeriod = () => {
    const today = getToday()

    if (period === 'MONTH') {
      setSelectedPeriod(today.slice(0, 7))
    } else if (period === 'YEAR') {
      setSelectedPeriod(today.slice(0, 4))
    } else {
      setSelectedPeriod(today)
    }
  }

  const handlePeriodChange = (newPeriod) => {
    const today = getToday()

    setPeriod(newPeriod)

    if (newPeriod === 'MONTH') {
      setSelectedPeriod(today.slice(0, 7))
    } else if (newPeriod === 'YEAR') {
      setSelectedPeriod(today.slice(0, 4))
    } else {
      setSelectedPeriod(today)
    }
  }

  const refreshReports = () => {
    if (activeTab === 'INVENTORY') {
      loadInventory()
    } else {
      loadMovements()
    }
  }

  const periodDescription = () => {
    if (period === 'DAY') {
      return `Día ${selectedPeriod}`
    }

    if (period === 'WEEK') {
      return `Semana del ${periodRange.start_date} al ${periodRange.end_date}`
    }

    if (period === 'MONTH') {
      return `Mes ${selectedPeriod}`
    }

    return `Año ${selectedPeriod}`
  }

  return (
    <section className="reports-page">

      <header className="reports-header">
        <div>
          <span className="dashboard-eyebrow">
            ANÁLISIS Y CONTROL
          </span>

          <h1>Reportes</h1>

          <p>
            Consulta las existencias y analiza las entradas y salidas
            de tu inventario.
          </p>
        </div>

        <button
          type="button"
          className="reports-refresh-button"
          onClick={refreshReports}
          disabled={inventoryLoading || movementsLoading}
        >
          ↻ Actualizar
        </button>
      </header>

      <div className="reports-tabs">
        <button
          type="button"
          className={activeTab === 'INVENTORY' ? 'active' : ''}
          onClick={() => {
            setActiveTab('INVENTORY')
            setSearch('')
          }}
        >
          <span>▦</span>
          Existencias
        </button>

        <button
          type="button"
          className={activeTab === 'ENTRIES' ? 'active' : ''}
          onClick={() => {
            setActiveTab('ENTRIES')
            setSearch('')
          }}
        >
          <span>↓</span>
          Entradas
        </button>

        <button
          type="button"
          className={activeTab === 'EXITS' ? 'active' : ''}
          onClick={() => {
            setActiveTab('EXITS')
            setSearch('')
          }}
        >
          <span>↑</span>
          Salidas
        </button>
      </div>

      {activeTab === 'INVENTORY' ? (
        <>
          <div className="reports-stats">

            <article className="reports-stat-card">
              <span>Productos registrados</span>
              <strong>{inventory.length}</strong>
              <small>Productos en el inventario</small>
            </article>

            <article className="reports-stat-card">
              <span>Valor del inventario</span>
              <strong>{formatCurrency(inventoryValue)}</strong>
              <small>Valor calculado según stock actual</small>
            </article>

            <article className="reports-stat-card">
              <span>Alertas de stock bajo</span>
              <strong className={lowStockCount > 0 ? 'reports-warning' : ''}>
                {lowStockCount}
              </strong>
              <small>Productos en su mínimo o por debajo</small>
            </article>

          </div>

          <div className="reports-panel">

            <div className="reports-panel-heading">
              <div>
                <h2>Estado actual de existencias</h2>
                <p>
                  Consulta las cantidades disponibles y el valor por producto.
                </p>
              </div>

              <span className="reports-results-count">
                {filteredInventory.length} productos
              </span>
            </div>

            <div className="reports-toolbar">
              <input
                type="text"
                placeholder="Buscar producto, SKU o categoría..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            {inventoryLoading ? (
              <div className="reports-state">
                <div className="loading-spinner"></div>
                <p>Cargando existencias...</p>
              </div>
            ) : inventoryError ? (
              <div className="reports-state reports-error">
                <h3>No se pudo cargar el inventario</h3>
                <p>{inventoryError}</p>
                <button type="button" onClick={loadInventory}>
                  Reintentar
                </button>
              </div>
            ) : filteredInventory.length === 0 ? (
              <div className="reports-state">
                <h3>No hay productos para mostrar</h3>
                <p>No encontramos productos que coincidan con tu búsqueda.</p>
              </div>
            ) : (
              <div className="reports-table-wrapper">
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>SKU</th>
                      <th>Categoría</th>
                      <th>Stock actual</th>
                      <th>Stock mínimo</th>
                      <th>Valor inventario</th>
                      <th>Estado</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredInventory.map((product) => {
                      const isLowStock =
                        product.stock_status === 'LOW' ||
                        Number(product.stock) <= Number(product.min_stock)

                      return (
                        <tr key={product.id}>
                          <td>
                            <strong>{product.name}</strong>
                          </td>

                          <td>{product.sku || '—'}</td>

                          <td>{product.category || 'Sin categoría'}</td>

                          <td>
                            <strong>{product.stock}</strong>
                          </td>

                          <td>{product.min_stock}</td>

                          <td>
                            {formatCurrency(product.total_value)}
                          </td>

                          <td>
                            <span
                              className={`reports-status ${
                                isLowStock ? 'low' : 'normal'
                              }`}
                            >
                              {isLowStock ? 'Stock bajo' : 'Normal'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="reports-note">
              Las existencias corresponden al estado actual del inventario,
              no a una reconstrucción histórica.
            </div>

          </div>
        </>
      ) : (
        <>
          <div className="reports-stats">

            <article className="reports-stat-card">
              <span>Movimientos del período</span>
              <strong>{filteredMovements.length}</strong>
              <small>{periodDescription()}</small>
            </article>

            <article className="reports-stat-card">
              <span>
                {activeTab === 'ENTRIES' ? 'Unidades ingresadas' : 'Unidades retiradas'}
              </span>

              <strong>
                {activeTab === 'ENTRIES'
                  ? totalEntryQuantity.toLocaleString('es-CL')
                  : totalExitQuantity.toLocaleString('es-CL')}
              </strong>

              <small>
                Total de unidades del período
              </small>
            </article>

            <article className="reports-stat-card">
              <span>Productos diferentes</span>
              <strong>
                {new Set(filteredMovements.map((movement) => movement.product_id)).size}
              </strong>
              <small>Productos involucrados</small>
            </article>

          </div>

          <div className="reports-panel">

            <div className="reports-panel-heading">
              <div>
                <h2>
                  {activeTab === 'ENTRIES'
                    ? 'Reporte de entradas'
                    : 'Reporte de salidas'}
                </h2>

                <p>
                  Historial de movimientos según el período seleccionado.
                </p>
              </div>

              <span className="reports-results-count">
                {filteredMovements.length} resultados
              </span>
            </div>

            <div className="reports-period-toolbar">

              <div className="reports-period-options">
                <button
                  type="button"
                  className={period === 'DAY' ? 'active' : ''}
                  onClick={() => handlePeriodChange('DAY')}
                >
                  Día
                </button>

                <button
                  type="button"
                  className={period === 'WEEK' ? 'active' : ''}
                  onClick={() => handlePeriodChange('WEEK')}
                >
                  Semana
                </button>

                <button
                  type="button"
                  className={period === 'MONTH' ? 'active' : ''}
                  onClick={() => handlePeriodChange('MONTH')}
                >
                  Mes
                </button>

                <button
                  type="button"
                  className={period === 'YEAR' ? 'active' : ''}
                  onClick={() => handlePeriodChange('YEAR')}
                >
                  Año
                </button>
              </div>

              <div className="reports-period-selection">

                {period === 'MONTH' ? (
                  <input
                    type="month"
                    value={selectedPeriod}
                    onChange={(event) => setSelectedPeriod(event.target.value)}
                    aria-label="Seleccionar mes"
                  />
                ) : period === 'YEAR' ? (
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    value={selectedPeriod}
                    onChange={(event) => setSelectedPeriod(event.target.value)}
                    aria-label="Seleccionar año"
                  />
                ) : (
                  <input
                    type="date"
                    value={selectedPeriod}
                    onChange={(event) => setSelectedPeriod(event.target.value)}
                    aria-label="Seleccionar fecha"
                  />
                )}

                <button
                  type="button"
                  onClick={resetPeriod}
                >
                  Período actual
                </button>

              </div>

            </div>

            <div className="reports-toolbar">
              <input
                type="text"
                placeholder="Buscar producto, SKU o motivo..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            {movementsLoading ? (
              <div className="reports-state">
                <div className="loading-spinner"></div>
                <p>Cargando reporte de movimientos...</p>
              </div>
            ) : movementsError ? (
              <div className="reports-state reports-error">
                <h3>No se pudo cargar el reporte</h3>
                <p>{movementsError}</p>
                <button type="button" onClick={loadMovements}>
                  Reintentar
                </button>
              </div>
            ) : filteredMovements.length === 0 ? (
              <div className="reports-state">
                <h3>No hay movimientos para este período</h3>
                <p>
                  No encontramos registros que coincidan con el período
                  y la búsqueda seleccionados.
                </p>
              </div>
            ) : (
              <div className="reports-table-wrapper">
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>SKU</th>
                      <th>Cantidad</th>
                      <th>Descripción / Motivo</th>
                      <th>Fecha</th>
                      <th>Estado</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMovements.map((movement) => (
                      <tr key={movement.id}>
                        <td>
                          <strong>
                            {movement.product_name || 'Producto sin nombre'}
                          </strong>
                        </td>

                        <td>{movement.sku || '—'}</td>

                        <td>
                          <strong>{movement.quantity}</strong>
                        </td>

                        <td>
                          {movement.description || 'Sin descripción'}
                        </td>

                        <td>{formatDate(movement.created_at)}</td>

                        <td>
                          <span
                            className={`reports-status ${
                              movement.is_corrected ? 'corrected' : 'normal'
                            }`}
                          >
                            {movement.is_corrected ? 'Corregido' : 'Normal'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="reports-note">
              Período consultado: {periodRange.start_date} al {periodRange.end_date}.
              Los movimientos corregidos muestran su última versión.
            </div>

          </div>
        </>
      )}

    </section>
  )
}

export default Reports
