import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/useAuth'
import productService from '../services/productService'
import stockMovementService from '../services/stockMovementService'

const emptyMovementForm = {
  product_id: '',
  type: 'IN',
  quantity: '1',
  description: '',
}

const emptyCorrectionForm = {
  type: 'IN',
  quantity: '1',
  description: '',
  reason: '',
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

function getLocalDate(value) {
  if (!value) return ''

  const date = new Date(value)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function movementTypeLabel(type) {
  return type === 'IN' ? 'Entrada' : 'Salida'
}

function Movements() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  const [movements, setMovements] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Registrar movimiento
  const [movementDialogOpen, setMovementDialogOpen] = useState(false)
  const [movementForm, setMovementForm] = useState(emptyMovementForm)
  const [movementFormError, setMovementFormError] = useState('')
  const [movementSaving, setMovementSaving] = useState(false)

  // Corregir movimiento (solo ADMIN)
  const [correctingMovement, setCorrectingMovement] = useState(null)
  const [correctionForm, setCorrectionForm] = useState(emptyCorrectionForm)
  const [correctionError, setCorrectionError] = useState('')
  const [correctionSaving, setCorrectionSaving] = useState(false)

  // Historial de correcciones
  const [historyMovement, setHistoryMovement] = useState(null)
  const [historyItems, setHistoryItems] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')

  const loadMovements = useCallback(async () => {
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
  }, [])

  const loadProducts = useCallback(async () => {
    try {
      const data = await productService.getProducts()

      setProducts(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error al cargar productos:', err)
      setProducts([])
    }
  }, [])

  useEffect(() => {
    loadMovements()
    loadProducts()
  }, [loadMovements, loadProducts])

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(() => {
      setToast(null)
    }, 3500)

    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
  }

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

  const selectedProduct = useMemo(() => {
    return products.find(
      (product) => String(product.id) === String(movementForm.product_id)
    )
  }, [products, movementForm.product_id])

  const openMovementDialog = () => {
    setMovementForm({
      ...emptyMovementForm,
      product_id: products[0]?.id ? String(products[0].id) : '',
    })
    setMovementFormError('')
    setMovementDialogOpen(true)
  }

  const closeMovementDialog = () => {
    if (movementSaving) return

    setMovementDialogOpen(false)
    setMovementFormError('')
  }

  const handleMovementChange = (event) => {
    const { name, value } = event.target

    setMovementForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleCreateMovement = async (event) => {
    event.preventDefault()

    const productId = Number(movementForm.product_id)
    const quantity = Number(movementForm.quantity)
    const description = movementForm.description.trim()

    if (!Number.isInteger(productId) || productId <= 0) {
      setMovementFormError('Debes seleccionar un producto.')
      return
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setMovementFormError(
        'La cantidad debe ser un número entero mayor que cero.'
      )
      return
    }

    if (description.length > 500) {
      setMovementFormError(
        'La descripción no puede superar los 500 caracteres.'
      )
      return
    }

    if (movementForm.type === 'OUT') {
      const product = products.find(
        (item) => Number(item.id) === productId
      )

      if (product && quantity > Number(product.stock)) {
        setMovementFormError(
          `Stock insuficiente. ${product.name} tiene ${product.stock} unidades disponibles.`
        )
        return
      }
    }

    try {
      setMovementSaving(true)
      setMovementFormError('')

      const data = await stockMovementService.createMovement({
        product_id: productId,
        type: movementForm.type,
        quantity,
        description: description || null,
      })

      setMovementDialogOpen(false)
      setMovementForm(emptyMovementForm)

      const stockMessage = data.product
        ? ` El stock de ${data.product.name} quedó en ${data.product.new_stock} unidades.`
        : ''

      showToast(
        `${data.message || 'Movimiento registrado correctamente.'}${stockMessage}`
      )

      await Promise.all([loadMovements(), loadProducts()])
    } catch (err) {
      setMovementFormError(
        err.message || 'No fue posible registrar el movimiento.'
      )
    } finally {
      setMovementSaving(false)
    }
  }

  const openCorrectionDialog = (movement) => {
    if (!isAdmin) return

    setCorrectingMovement(movement)
    setCorrectionForm({
      type: movement.type,
      quantity: String(movement.quantity),
      description: movement.description || '',
      reason: '',
    })
    setCorrectionError('')
  }

  const closeCorrectionDialog = () => {
    if (correctionSaving) return

    setCorrectingMovement(null)
    setCorrectionError('')
  }

  const handleCorrectionChange = (event) => {
    const { name, value } = event.target

    setCorrectionForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleCorrectionSubmit = async (event) => {
    event.preventDefault()

    if (!correctingMovement) return

    const quantity = Number(correctionForm.quantity)
    const reason = correctionForm.reason.trim()
    const description = correctionForm.description.trim()

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setCorrectionError(
        'La cantidad debe ser un número entero mayor que cero.'
      )
      return
    }

    if (!reason) {
      setCorrectionError(
        'Debes indicar el motivo de la corrección.'
      )
      return
    }

    try {
      setCorrectionSaving(true)
      setCorrectionError('')

      const data = await stockMovementService.correctMovement(
        correctingMovement.id,
        {
          type: correctionForm.type,
          quantity,
          description: description || null,
          reason,
        }
      )

      setCorrectingMovement(null)

      const stockMessage = data.product
        ? ` El stock de ${data.product.name} quedó en ${data.product.new_stock} unidades.`
        : ''

      showToast(
        `${data.message || 'Movimiento corregido correctamente.'}${stockMessage}`
      )

      await Promise.all([loadMovements(), loadProducts()])
    } catch (err) {
      setCorrectionError(
        err.message || 'No fue posible corregir el movimiento.'
      )
    } finally {
      setCorrectionSaving(false)
    }
  }

  const openHistoryDialog = async (movement) => {
    setHistoryMovement(movement)
    setHistoryItems([])
    setHistoryError('')
    setHistoryLoading(true)

    try {
      const corrections = await stockMovementService.getCorrections(
        movement.id
      )

      setHistoryItems(corrections)
    } catch (err) {
      setHistoryError(
        err.message || 'No fue posible cargar el historial de correcciones.'
      )
    } finally {
      setHistoryLoading(false)
    }
  }

  const closeHistoryDialog = () => {
    setHistoryMovement(null)
    setHistoryItems([])
    setHistoryError('')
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
            Consulta el historial, registra entradas y salidas y corrige
            los movimientos cuando sea necesario.
          </p>
        </div>

        <div className="movements-header-actions">
          <button
            type="button"
            className="movements-new-button"
            onClick={openMovementDialog}
            disabled={loading || products.length === 0}
            title={
              products.length === 0
                ? 'Primero debes registrar al menos un producto'
                : 'Registrar una entrada o salida'
            }
          >
            <span>+</span>
            Registrar movimiento
          </button>

          <button
            type="button"
            className="movements-refresh-button"
            onClick={loadMovements}
            disabled={loading}
          >
            <span>↻</span>
            Actualizar
          </button>
        </div>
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
              aria-label="Buscar movimientos"
            />
          </div>

          <div className="movements-filters">

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label="Filtrar por tipo de movimiento"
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
              {movements.length === 0
                ? 'Registra la primera entrada o salida para comenzar el historial.'
                : 'No encontramos movimientos que coincidan con los filtros seleccionados.'}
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
                  <th>Acciones</th>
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

                    <td>
                      <div className="movement-actions">
                        {isAdmin && (
                          <button
                            type="button"
                            className="movement-action-button"
                            onClick={() => openCorrectionDialog(movement)}
                          >
                            Corregir
                          </button>
                        )}

                        {movement.is_corrected && (
                          <button
                            type="button"
                            className="movement-action-button movement-history-button"
                            onClick={() => openHistoryDialog(movement)}
                          >
                            Historial
                          </button>
                        )}
                      </div>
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

      {movementDialogOpen && (
        <div
          className="movements-modal-overlay"
          onMouseDown={closeMovementDialog}
        >
          <section
            className="movements-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="movement-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="movements-modal-header">
              <div>
                <span className="panel-eyebrow">NUEVO MOVIMIENTO</span>
                <h2 id="movement-dialog-title">Registrar movimiento</h2>
                <p>
                  Las entradas suman stock y las salidas lo descuentan
                  automáticamente.
                </p>
              </div>

              <button
                type="button"
                className="movements-modal-close"
                onClick={closeMovementDialog}
                disabled={movementSaving}
                aria-label="Cerrar"
              >
                ×
              </button>
            </header>

            <form
              className="movements-form"
              onSubmit={handleCreateMovement}
            >
              <div className="movements-field">
                <label htmlFor="movement-product">Producto *</label>
                <select
                  id="movement-product"
                  name="product_id"
                  value={movementForm.product_id}
                  onChange={handleMovementChange}
                  required
                  disabled={movementSaving}
                >
                  <option value="">Selecciona un producto</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                      {product.sku ? ` (${product.sku})` : ''} · Stock:{' '}
                      {product.stock}
                    </option>
                  ))}
                </select>

                {selectedProduct && (
                  <small>
                    Stock actual: {selectedProduct.stock} unidades · Mínimo:{' '}
                    {selectedProduct.min_stock}
                  </small>
                )}
              </div>

              <div className="movements-form-row">
                <div className="movements-field">
                  <label htmlFor="movement-type">Tipo de movimiento *</label>
                  <select
                    id="movement-type"
                    name="type"
                    value={movementForm.type}
                    onChange={handleMovementChange}
                    disabled={movementSaving}
                  >
                    <option value="IN">Entrada (suma stock)</option>
                    <option value="OUT">Salida (descuenta stock)</option>
                  </select>
                </div>

                <div className="movements-field">
                  <label htmlFor="movement-quantity">Cantidad *</label>
                  <input
                    id="movement-quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    step="1"
                    value={movementForm.quantity}
                    onChange={handleMovementChange}
                    required
                    disabled={movementSaving}
                  />
                </div>
              </div>

              <div className="movements-field">
                <label htmlFor="movement-description">
                  Descripción / motivo
                </label>
                <textarea
                  id="movement-description"
                  name="description"
                  rows={3}
                  maxLength={500}
                  value={movementForm.description}
                  onChange={handleMovementChange}
                  placeholder={
                    movementForm.type === 'IN'
                      ? 'Ej. Compra de mercadería, reposición de proveedor...'
                      : 'Ej. Venta, consumo interno, producto dañado...'
                  }
                  disabled={movementSaving}
                />
                <small>
                  {movementForm.description.length}/500 caracteres
                </small>
              </div>

              {movementFormError && (
                <p className="movements-form-error" role="alert">
                  {movementFormError}
                </p>
              )}

              <footer className="movements-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeMovementDialog}
                  disabled={movementSaving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={movementSaving}
                >
                  {movementSaving
                    ? 'Registrando...'
                    : movementForm.type === 'IN'
                      ? 'Registrar entrada'
                      : 'Registrar salida'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {correctingMovement && (
        <div
          className="movements-modal-overlay"
          onMouseDown={closeCorrectionDialog}
        >
          <section
            className="movements-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="correction-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="movements-modal-header">
              <div>
                <span className="panel-eyebrow">CORRECCIÓN · SOLO ADMIN</span>
                <h2 id="correction-dialog-title">
                  Corregir movimiento #{correctingMovement.id}
                </h2>
                <p>
                  {correctingMovement.product_name} · Registrado el{' '}
                  {formatDate(correctingMovement.created_at)}
                </p>
              </div>

              <button
                type="button"
                className="movements-modal-close"
                onClick={closeCorrectionDialog}
                disabled={correctionSaving}
                aria-label="Cerrar"
              >
                ×
              </button>
            </header>

            <form
              className="movements-form"
              onSubmit={handleCorrectionSubmit}
            >
              <div className="movements-correction-current">
                <span>Valor actual</span>
                <strong>
                  {movementTypeLabel(correctingMovement.type)} de{' '}
                  {correctingMovement.quantity} unidades
                </strong>
                <small>
                  {correctingMovement.description || 'Sin descripción'}
                </small>
              </div>

              <div className="movements-form-row">
                <div className="movements-field">
                  <label htmlFor="correction-type">Tipo corregido *</label>
                  <select
                    id="correction-type"
                    name="type"
                    value={correctionForm.type}
                    onChange={handleCorrectionChange}
                    disabled={correctionSaving}
                  >
                    <option value="IN">Entrada (suma stock)</option>
                    <option value="OUT">Salida (descuenta stock)</option>
                  </select>
                </div>

                <div className="movements-field">
                  <label htmlFor="correction-quantity">
                    Cantidad corregida *
                  </label>
                  <input
                    id="correction-quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    step="1"
                    value={correctionForm.quantity}
                    onChange={handleCorrectionChange}
                    required
                    disabled={correctionSaving}
                  />
                </div>
              </div>

              <div className="movements-field">
                <label htmlFor="correction-description">
                  Descripción corregida
                </label>
                <textarea
                  id="correction-description"
                  name="description"
                  rows={3}
                  maxLength={500}
                  value={correctionForm.description}
                  onChange={handleCorrectionChange}
                  placeholder="Describe el motivo real del movimiento..."
                  disabled={correctionSaving}
                />
              </div>

              <div className="movements-field">
                <label htmlFor="correction-reason">
                  Motivo de la corrección *
                </label>
                <textarea
                  id="correction-reason"
                  name="reason"
                  rows={2}
                  maxLength={500}
                  value={correctionForm.reason}
                  onChange={handleCorrectionChange}
                  placeholder="Ej. Se registró mal la cantidad informada por bodega."
                  required
                  disabled={correctionSaving}
                />
                <small>
                  El motivo queda guardado en el historial de correcciones.
                  El stock se recalcula automáticamente.
                </small>
              </div>

              {correctionError && (
                <p className="movements-form-error" role="alert">
                  {correctionError}
                </p>
              )}

              <footer className="movements-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeCorrectionDialog}
                  disabled={correctionSaving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={correctionSaving}
                >
                  {correctionSaving
                    ? 'Corrigiendo...'
                    : 'Guardar corrección'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {historyMovement && (
        <div
          className="movements-modal-overlay"
          onMouseDown={closeHistoryDialog}
        >
          <section
            className="movements-modal movements-modal-history"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="movements-modal-header">
              <div>
                <span className="panel-eyebrow">AUDITORÍA</span>
                <h2 id="history-dialog-title">
                  Historial de correcciones #{historyMovement.id}
                </h2>
                <p>
                  {historyMovement.product_name} · Valor vigente:{' '}
                  {movementTypeLabel(historyMovement.type)} de{' '}
                  {historyMovement.quantity} unidades
                </p>
              </div>

              <button
                type="button"
                className="movements-modal-close"
                onClick={closeHistoryDialog}
                aria-label="Cerrar"
              >
                ×
              </button>
            </header>

            <div className="movements-history-body">
              {historyLoading ? (
                <div className="movements-history-state">
                  <div className="loading-spinner"></div>
                  <p>Cargando historial...</p>
                </div>
              ) : historyError ? (
                <div className="movements-history-state movements-error">
                  <p>{historyError}</p>
                </div>
              ) : historyItems.length === 0 ? (
                <div className="movements-history-state">
                  <p>Este movimiento no tiene correcciones registradas.</p>
                </div>
              ) : (
                <ol className="movements-history-list">
                  {historyItems.map((correction) => (
                    <li key={correction.id}>
                      <div className="movements-history-top">
                        <strong>
                          {movementTypeLabel(correction.previous_type)} de{' '}
                          {correction.previous_quantity} →{' '}
                          {movementTypeLabel(correction.corrected_type)} de{' '}
                          {correction.corrected_quantity}
                        </strong>
                        <span>{formatDate(correction.created_at)}</span>
                      </div>

                      <p className="movements-history-reason">
                        <span>Motivo:</span> {correction.reason}
                      </p>

                      <div className="movements-history-details">
                        <span>
                          Descripción anterior:{' '}
                          {correction.previous_description ||
                            'Sin descripción'}
                        </span>
                        <span>
                          Descripción corregida:{' '}
                          {correction.corrected_description ||
                            'Sin descripción'}
                        </span>
                        <span>
                          Corregido por:{' '}
                          {correction.corrected_by_name ||
                            `Usuario #${correction.corrected_by}`}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <footer className="movements-modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={closeHistoryDialog}
              >
                Cerrar
              </button>
            </footer>
          </section>
        </div>
      )}

      {toast && (
        <div
          className={`movements-toast movements-toast-${toast.type}`}
          role="status"
        >
          <span>{toast.type === 'success' ? '✓' : '!'}</span>
          {toast.message}
        </div>
      )}

    </section>
  )
}

export default Movements
