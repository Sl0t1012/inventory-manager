
import { useEffect, useMemo, useState } from 'react'
import stockMovementService from '../services/stockMovementService'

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

function getLocalDate(value) {
  if (!value) return ''

  const date = new Date(value)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function Movements() {
  const [movements, setMovements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const loadMovements = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await stockMovementService.getMovements()

      setMovements(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error al cargar movimientos:', err)
      setError(
        err.message || 'No fue posible cargar el historial de movimientos.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMovements()
  }, [])

  const filteredMovements = useMemo(() => {
    return movements.filter((movement) => {
      const searchText = search.trim().toLowerCase()

      const matchesSearch =
        !searchText ||
        String(movement.product_name || '').toLowerCase().includes(searchText) ||
        String(movement.sku || '').toLowerCase().includes(searchText) ||
        String(movement.description || '').toLowerCase().includes(searchText)

      const matchesType =
        typeFilter === 'ALL' || movement.type === typeFilter

      const movementDate = getLocalDate(movement.created_at)

      const matchesStartDate =
        !startDate || movementDate >= startDate

      const matchesEndDate =
        !endDate || movementDate <= endDate

      return (
        matchesSearch &&
        matchesType &&
        matchesStartDate &&
        matchesEndDate
      )
    })
  }, [movements, search, typeFilter, startDate, endDate])

  const totalEntries = movements.filter(
    (movement) => movement.type === 'IN'
  ).length

  const totalExits = movements.filter(
    (movement) => movement.type === 'OUT'
  ).length

  const clearFilters = () => {
    setSearch('')
    setTypeFilter('ALL')
    setStartDate('')
    setEndDate('')
  }

  return (
    <section className="movements-page">

      <header className="movements-header">
        <div>
          <span className="dashboard-eyebrow">
            CONTROL DE INVENTARIO
          </span>

          <h1>Movimientos</h1>

          <p>
            Consulta y revisa el historial de entradas y salidas de productos.
          </p>
        </div>

        <button
          type="button"
          className="movements-refresh-button"
          onClick={loadMovements}
          disabled={loading}
        >
          <span>↻</span>
          Actualizar
        </button>
      </header>

      <div className="movements-stats">

        <article className="movements-stat-card">
          <div className="movements-stat-icon blue">⇄</div>

          <div>
            <span>Total de movimientos</span>
            <strong>{movements.length}</strong>
          </div>
        </article>

        <article className="movements-stat-card">
          <div className="movements-stat-icon green">↓</div>

          <div>
            <span>Entradas registradas</span>
            <strong>{totalEntries}</strong>
          </div>
        </article>

        <article className="movements-stat-card">
          <div className="movements-stat-icon red">↑</div>

          <div>
            <span>Salidas registradas</span>
            <strong>{totalExits}</strong>
          </div>
        </article>

      </div>

      <div className="movements-panel">

        <div className="movements-panel-heading">
          <div>
            <h2>Historial de movimientos</h2>
            <p>
              Registro de las operaciones realizadas en el inventario.
            </p>
          </div>

          <span className="movements-results-count">
            {filteredMovements.length} resultados
          </span>
        </div>

        <div className="movements-toolbar">

          <div className="movements-search">
            <span>⌕</span>

            <input
              type="text"
              placeholder="Buscar producto, SKU o descripción..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="movements-filters">

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="ALL">Todos los movimientos</option>
              <option value="IN">Entradas</option>
              <option value="OUT">Salidas</option>
            </select>

            <input
              type="date"
              aria-label="Fecha desde"
              title="Fecha desde"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />

            <input
              type="date"
              aria-label="Fecha hasta"
              title="Fecha hasta"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
            />

            <button
              type="button"
              className="movements-clear-button"
              onClick={clearFilters}
            >
              Limpiar filtros
            </button>

          </div>

        </div>

        {loading ? (
          <div className="movements-state">
            <div className="loading-spinner"></div>
            <p>Cargando historial de movimientos...</p>
          </div>
        ) : error ? (
          <div className="movements-state movements-error">
            <h3>No se pudo cargar el historial</h3>
            <p>{error}</p>

            <button type="button" onClick={loadMovements}>
              Reintentar
            </button>
          </div>
        ) : filteredMovements.length === 0 ? (
          <div className="movements-state">
            <span className="movements-empty-icon">⇄</span>

            <h3>No hay movimientos para mostrar</h3>

            <p>
              No encontramos movimientos que coincidan con los filtros
              seleccionados.
            </p>

            {(search || typeFilter !== 'ALL' || startDate || endDate) && (
              <button
                type="button"
                className="movements-clear-button"
                onClick={clearFilters}
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="movements-table-wrapper">

            <table className="movements-table">

              <thead>
                <tr>
                  <th>Producto</th>
                  <th>SKU</th>
                  <th>Tipo</th>
                  <th>Cantidad</th>
                  <th>Descripción / Motivo</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {filteredMovements.map((movement) => (
                  <tr key={movement.id}>

                    <td className="movements-product-cell">
                      <strong title={movement.product_name}>
                        {movement.product_name || 'Producto sin nombre'}
                      </strong>
                    </td>

                    <td>
                      <span className="movements-sku">
                        {movement.sku || '—'}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`movement-type-badge ${
                          movement.type === 'IN' ? 'entry' : 'exit'
                        }`}
                      >
                        {movement.type === 'IN' ? '↓ Entrada' : '↑ Salida'}
                      </span>
                    </td>

                    <td>
                      <strong className="movements-quantity">
                        {movement.quantity}
                      </strong>
                    </td>

                    <td>
                      <span
                        className="movements-description"
                        title={movement.description || 'Sin descripción'}
                      >
                        {movement.description || 'Sin descripción'}
                      </span>
                    </td>

                    <td>
                      <span className="movements-date">
                        {formatDate(movement.created_at)}
                      </span>
                    </td>

                    <td>
                      {movement.is_corrected ? (
                        <span className="movement-corrected-badge">
                          Corregido
                        </span>
                      ) : (
                        <span className="movement-normal-badge">
                          Normal
                        </span>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

        {!loading && !error && filteredMovements.length > 0 && (
          <div className="movements-footer">
            Mostrando {filteredMovements.length} de {movements.length} movimientos.
          </div>
        )}

      </div>

    </section>
  )
}

export default Movements
