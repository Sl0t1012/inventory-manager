
import { useEffect, useState } from 'react'
import dashboardService from '../services/dashboardService'

function Dashboard() {
  const [statistics, setStatistics] = useState(null)
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [recentMovements, setRecentMovements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true)
        setError('')

        const [stats, products, movements] = await Promise.all([
          dashboardService.getStatistics(),
          dashboardService.getLowStockProducts(),
          dashboardService.getRecentMovements(),
        ])

        setStatistics(stats)
        setLowStockProducts(products)
        setRecentMovements(movements.slice(0, 5))
      } catch (error) {
        setError(error.message)
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  const formatNumber = (value) => {
    return new Intl.NumberFormat('es-CL').format(value || 0)
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(value || 0)
  }

  const formatDate = (date) => {
    if (!date) return 'Fecha no disponible'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Fecha no disponible'
    }

    return new Intl.DateTimeFormat('es-CL', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(parsedDate)
  }

  if (loading) {
    return (
      <section className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Cargando información del inventario...</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="dashboard-error">
        <h2>No se pudo cargar el Dashboard</h2>
        <p>{error}</p>

        <button
          type="button"
          onClick={() => window.location.reload()}
        >
          Intentar nuevamente
        </button>
      </section>
    )
  }

  const cards = [
    {
      title: 'Productos registrados',
      value: formatNumber(statistics.total_products),
      description: 'Productos en el inventario',
      icon: '▦',
      color: 'blue',
    },
    {
      title: 'Categorías',
      value: formatNumber(statistics.total_categories),
      description: 'Categorías registradas',
      icon: '▣',
      color: 'purple',
    },
    {
      title: 'Proveedores',
      value: formatNumber(statistics.total_suppliers),
      description: 'Proveedores registrados',
      icon: '♧',
      color: 'cyan',
    },
    {
      title: 'Stock bajo',
      value: formatNumber(statistics.low_stock_products),
      description: 'Productos que requieren atención',
      icon: '⚠',
      color: 'amber',
    },
  ]

  return (
    <section className="dashboard">

      {/* ENCABEZADO */}

      <div className="dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">
            RESUMEN GENERAL
          </span>

          <h1>Dashboard</h1>

          <p>
            Bienvenido a Inventory Manager. Aquí puedes consultar
            el estado general de tu inventario.
          </p>
        </div>
      </div>

      {/* ESTADÍSTICAS PRINCIPALES */}

      <div className="dashboard-stats-grid">
        {cards.map((card) => (
          <article
            className="dashboard-stat-card"
            key={card.title}
          >
            <div className={`stat-icon ${card.color}`}>
              {card.icon}
            </div>

            <div className="stat-information">
              <span>{card.title}</span>
              <strong>{card.value}</strong>
              <small>{card.description}</small>
            </div>
          </article>
        ))}
      </div>

      {/* VALOR Y MOVIMIENTOS */}

      <div className="dashboard-secondary-grid">

        <article className="dashboard-panel inventory-value-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">
                VALORIZACIÓN
              </span>

              <h2>Valor del inventario</h2>
            </div>

            <span className="panel-icon">◈</span>
          </div>

          <strong className="inventory-total">
            {formatCurrency(statistics.total_inventory_value)}
          </strong>

          <p>
            Valor total registrado de los productos en inventario.
          </p>
        </article>

        <article className="dashboard-panel movements-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">
                ACTIVIDAD
              </span>

              <h2>Movimientos registrados</h2>
            </div>

            <span className="panel-icon">⇄</span>
          </div>

          <div className="movement-summary">
            <div className="movement-item">
              <div className="movement-label">
                <span className="movement-dot entry"></span>
                Entradas
              </div>

              <strong>
                {formatNumber(statistics.total_entries)}
              </strong>
            </div>

            <div className="movement-item">
              <div className="movement-label">
                <span className="movement-dot exit"></span>
                Salidas
              </div>

              <strong>
                {formatNumber(statistics.total_exits)}
              </strong>
            </div>
          </div>

          <div className="movement-total">
            <span>Total de movimientos</span>

            <strong>
              {formatNumber(
                statistics.total_entries + statistics.total_exits
              )}
            </strong>
          </div>
        </article>
      </div>

      {/* ALERTAS DE STOCK */}

      <article className="dashboard-panel dashboard-section-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-eyebrow">
              CONTROL DE INVENTARIO
            </span>

            <h2>Productos que requieren atención</h2>
          </div>

          <span className="section-count">
            {lowStockProducts.length}
          </span>
        </div>

        {lowStockProducts.length === 0 ? (
          <div className="empty-dashboard-state">
            <span className="empty-state-icon">✓</span>

            <div>
              <strong>Inventario en buen estado</strong>
              <p>
                No hay productos que requieran atención por stock bajo.
              </p>
            </div>
          </div>
        ) : (
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>SKU</th>
                  <th>Stock actual</th>
                  <th>Stock mínimo</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {lowStockProducts.map((product) => (
                  <tr key={product.id}>
                    <td>{product.name || product.product_name}</td>
                    <td>{product.sku || '—'}</td>

                    <td>
                      {formatNumber(
                        product.stock ?? product.current_stock
                      )}
                    </td>

                    <td>
                      {formatNumber(product.min_stock)}
                    </td>

                    <td>
                      <span className="stock-warning-badge">
                        Stock bajo
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {/* MOVIMIENTOS RECIENTES */}

      <article className="dashboard-panel dashboard-section-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-eyebrow">
              HISTORIAL
            </span>

            <h2>Movimientos recientes</h2>
          </div>

          <span className="panel-icon">⇄</span>
        </div>

        {recentMovements.length === 0 ? (
          <div className="empty-dashboard-state">
            <span className="empty-state-icon">i</span>

            <div>
              <strong>Sin movimientos registrados</strong>
              <p>
                Cuando registres entradas o salidas aparecerán aquí.
              </p>
            </div>
          </div>
        ) : (
          <div className="dashboard-table-wrapper recent-movements-wrapper">
            <table className="dashboard-table recent-movements-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>SKU</th>
                  <th>Tipo</th>
                  <th>Cantidad</th>
                  <th>Fecha</th>
                </tr>
              </thead>

              <tbody>
                {recentMovements.map((movement) => (
                  <tr key={movement.id}>
                    <td>
                      <span
                        className="movement-product-text"
                        title={movement.product_name || 'Producto sin nombre'}
                      >
                        {movement.product_name || 'Producto sin nombre'}
                      </span>
                    </td>

                    <td>
                      <span
                        className="movement-sku-text"
                        title={movement.sku || 'SKU no disponible'}
                      >
                        {movement.sku || '—'}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`movement-type-badge ${
                          movement.type === 'IN' ? 'entry' : 'exit'
                        }`}
                      >
                        {movement.type === 'IN' ? 'Entrada' : 'Salida'}
                      </span>
                    </td>

                    <td>
                      {formatNumber(movement.quantity)}
                    </td>

                    <td>
                      <span
                        className="movement-date-text"
                        title={formatDate(movement.created_at)}
                      >
                        {formatDate(movement.created_at)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {/* ESTADO DE CONEXIÓN */}

      <div className="dashboard-footer-note">
        <span>✓</span>

        <p>
          Información obtenida correctamente desde el servidor.
        </p>
      </div>

    </section>
  )
}

export default Dashboard
