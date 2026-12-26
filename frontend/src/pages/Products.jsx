
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/useAuth'
import productService from '../services/productService'
import categoryService from '../services/categoryService'
import stockMovementService from '../services/stockMovementService'
import ProductDrawer from '../components/ProductDrawer'

function Products() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  const [products, setProducts] = useState([])
  const [categoriesList, setCategoriesList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')

  const [sortBy, setSortBy] = useState('name')
  const [sortDirection, setSortDirection] = useState('asc')

  const [selectedProductIds, setSelectedProductIds] = useState([])

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [saving, setSaving] = useState(false)

  const [deletingProduct, setDeletingProduct] = useState(null)
  const [confirmationText, setConfirmationText] = useState('')
  const [deleting, setDeleting] = useState(false)

  const [bulkDialogOpen, setBulkDialogOpen] = useState(false)
  const [bulkQuantities, setBulkQuantities] = useState({})
  const [bulkReason, setBulkReason] = useState('Venta')
  const [bulkNotes, setBulkNotes] = useState('')
  const [bulkSaving, setBulkSaving] = useState(false)

  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
  }, [])

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await productService.getProducts()
      setProducts(data)

      setSelectedProductIds((current) =>
        current.filter((id) =>
          data.some((product) => String(product.id) === String(id))
        )
      )
    } catch (err) {
      setError(err.message || 'No fue posible cargar los productos.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadCategories = useCallback(async () => {
    try {
      const data = await categoryService.getCategories()
      setCategoriesList(data)
    } catch (err) {
      showToast(
        err.message || 'No fue posible cargar las categorías.',
        'error'
      )
    }
  }, [showToast])

  useEffect(() => {
    loadProducts()
    loadCategories()
  }, [loadProducts, loadCategories])

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(() => {
      setToast(null)
    }, 3500)

    return () => window.clearTimeout(timer)
  }, [toast])

  const formatPrice = (price) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(Number(price) || 0)
  }

  const getStockStatus = (product) => {
    const stock = Number(product.stock)
    const minStock = Number(product.min_stock)

    if (stock <= 0) {
      return {
        label: 'Agotado',
        className: 'stock-empty',
        value: 'empty',
      }
    }

    if (stock <= minStock) {
      return {
        label: 'Stock bajo',
        className: 'stock-low',
        value: 'low',
      }
    }

    return {
      label: 'Disponible',
      className: 'stock-available',
      value: 'available',
    }
  }

  const categories = useMemo(() => {
    return [
      ...new Set(
        products
          .map((product) => product.category)
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b, 'es'))
  }, [products])

  const filteredProducts = useMemo(() => {
    let result = [...products]

    const searchTerm = search.trim().toLowerCase()

    if (searchTerm) {
      result = result.filter((product) =>
        [
          product.name,
          product.sku,
          product.description,
          product.category,
        ].some((value) =>
          String(value || '').toLowerCase().includes(searchTerm)
        )
      )
    }

    if (selectedCategory !== 'all') {
      result = result.filter(
        (product) => product.category === selectedCategory
      )
    }

    if (selectedStatus !== 'all') {
      result = result.filter(
        (product) => getStockStatus(product).value === selectedStatus
      )
    }

    result.sort((a, b) => {
      let valueA = a[sortBy]
      let valueB = b[sortBy]

      if (['price', 'stock', 'min_stock'].includes(sortBy)) {
        valueA = Number(valueA) || 0
        valueB = Number(valueB) || 0
      } else {
        valueA = String(valueA || '').toLowerCase()
        valueB = String(valueB || '').toLowerCase()
      }

      let comparison = 0

      if (valueA < valueB) comparison = -1
      if (valueA > valueB) comparison = 1

      return sortDirection === 'asc' ? comparison : -comparison
    })

    return result
  }, [
    products,
    search,
    selectedCategory,
    selectedStatus,
    sortBy,
    sortDirection,
  ])

  const selectedProducts = useMemo(() => {
    return products.filter((product) =>
      selectedProductIds.some(
        (id) => String(id) === String(product.id)
      )
    )
  }, [products, selectedProductIds])

  const selectedBulkProducts = useMemo(() => {
    return selectedProducts.filter(
      (product) => Number(product.stock) > 0
    )
  }, [selectedProducts])

  const selectableVisibleProducts = useMemo(() => {
    return filteredProducts.filter(
      (product) => isAdmin || Number(product.stock) > 0
    )
  }, [filteredProducts, isAdmin])

  const allVisibleSelected =
    selectableVisibleProducts.length > 0 &&
    selectableVisibleProducts.every((product) =>
      selectedProductIds.some(
        (id) => String(id) === String(product.id)
      )
    )

  const singleSelectedProduct =
    selectedProducts.length === 1 ? selectedProducts[0] : null

  const handleProductSelection = (product) => {
    if (!isAdmin && Number(product.stock) <= 0) return

    setSelectedProductIds((current) => {
      const alreadySelected = current.some(
        (id) => String(id) === String(product.id)
      )

      if (alreadySelected) {
        return current.filter(
          (id) => String(id) !== String(product.id)
        )
      }

      return [...current, product.id]
    })
  }

  const handleSelectAll = (checked) => {
    const visibleIds = selectableVisibleProducts.map(
      (product) => product.id
    )

    setSelectedProductIds((current) => {
      if (checked) {
        return [
          ...current.filter(
            (id) =>
              !visibleIds.some(
                (visibleId) => String(visibleId) === String(id)
              )
          ),
          ...visibleIds,
        ]
      }

      return current.filter(
        (id) =>
          !visibleIds.some(
            (visibleId) => String(visibleId) === String(id)
          )
      )
    })
  }

  const clearSelection = () => {
    setSelectedProductIds([])
  }

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDirection((current) =>
        current === 'asc' ? 'desc' : 'asc'
      )
    } else {
      setSortBy(field)
      setSortDirection('asc')
    }
  }

  const clearFilters = () => {
    setSearch('')
    setSelectedCategory('all')
    setSelectedStatus('all')
    setSortBy('name')
    setSortDirection('asc')
  }

  const renderSortIcon = (field) => {
    if (sortBy !== field) {
      return <span className="sort-icon inactive">↕</span>
    }

    return (
      <span className="sort-icon active">
        {sortDirection === 'asc' ? '↑' : '↓'}
      </span>
    )
  }

  const openCreateDrawer = () => {
    setEditingProduct(null)
    setDrawerOpen(true)
  }

  const openEditDrawer = (product) => {
    if (!product || !isAdmin) return

    setEditingProduct(product)
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (saving) return

    setDrawerOpen(false)
    setEditingProduct(null)
  }

  const handleSaveProduct = async (productData) => {
    try {
      setSaving(true)

      if (editingProduct) {
        await productService.updateProduct(
          editingProduct.id,
          productData
        )

        showToast('Producto actualizado correctamente.')
      } else {
        await productService.createProduct(productData)

        showToast('Producto creado correctamente.')
      }

      setDrawerOpen(false)
      setEditingProduct(null)
      clearSelection()

      await loadProducts()
    } catch (err) {
      showToast(
        err.message || 'No fue posible guardar el producto.',
        'error'
      )
    } finally {
      setSaving(false)
    }
  }

  const openDeleteDialog = (product) => {
    if (!product || !isAdmin) return

    setDeletingProduct(product)
    setConfirmationText('')
  }

  const closeDeleteDialog = () => {
    if (deleting) return

    setDeletingProduct(null)
    setConfirmationText('')
  }

  const handleDeleteProduct = async () => {
    if (!deletingProduct || confirmationText !== 'ELIMINAR') {
      return
    }

    try {
      setDeleting(true)

      await productService.deleteProduct(deletingProduct.id)

      setDeletingProduct(null)
      setConfirmationText('')
      clearSelection()

      showToast('Producto eliminado correctamente.')

      await loadProducts()
    } catch (err) {
      showToast(
        err.message || 'No fue posible eliminar el producto.',
        'error'
      )
    } finally {
      setDeleting(false)
    }
  }

  const openBulkDialog = () => {
    if (selectedBulkProducts.length === 0) return

    const initialQuantities = {}

    selectedBulkProducts.forEach((product) => {
      initialQuantities[product.id] = '1'
    })

    setBulkQuantities(initialQuantities)
    setBulkReason('Venta')
    setBulkNotes('')
    setBulkDialogOpen(true)
  }

  const closeBulkDialog = () => {
    if (bulkSaving) return

    setBulkDialogOpen(false)
    setBulkQuantities({})
    setBulkNotes('')
  }

  const handleBulkQuantityChange = (productId, value) => {
    setBulkQuantities((current) => ({
      ...current,
      [productId]: value,
    }))
  }

  const handleBulkMovement = async () => {
    if (selectedBulkProducts.length === 0) return

    const items = []

    for (const product of selectedBulkProducts) {
      const quantity = Number(bulkQuantities[product.id])

      if (
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > Number(product.stock)
      ) {
        showToast(
          `Revisa la cantidad de ${product.name}. Debe ser un número entero entre 1 y ${product.stock}.`,
          'error'
        )
        return
      }

      items.push({
        product_id: product.id,
        quantity,
      })
    }

    const description = bulkNotes.trim()
      ? `${bulkReason} - ${bulkNotes.trim()}`
      : bulkReason

    try {
      setBulkSaving(true)

      const result = await stockMovementService.createBulkMovement({
        items,
        description,
      })

      setBulkDialogOpen(false)
      setBulkQuantities({})
      setBulkNotes('')
      clearSelection()

      showToast(
        result.message || 'Salidas de productos registradas correctamente.'
      )

      await loadProducts()
    } catch (err) {
      showToast(
        err.message || 'No fue posible registrar las salidas.',
        'error'
      )
    } finally {
      setBulkSaving(false)
    }
  }

  if (loading) {
    return (
      <section className="products-page">
        <div className="products-loading">
          Cargando productos...
        </div>
      </section>
    )
  }

  return (
    <section className="products-page">

      <div className="products-header">
        <div>
          <h1>Productos</h1>
          <p>
            Consulta y administra los productos de tu inventario.
          </p>
        </div>

        <div className="products-header-actions">

          <div className="products-total">
            <span>Total de productos</span>
            <strong>{products.length}</strong>
          </div>

          <button
            type="button"
            className="product-edit-button"
            disabled={!isAdmin || !singleSelectedProduct}
            onClick={() => openEditDrawer(singleSelectedProduct)}
          >
            Editar
          </button>

          <button
            type="button"
            className="product-delete-button"
            disabled={!isAdmin || !singleSelectedProduct}
            onClick={() => openDeleteDialog(singleSelectedProduct)}
          >
            Eliminar
          </button>

          {isAdmin && (
            <button
              type="button"
              className="products-add-button"
              onClick={openCreateDrawer}
            >
              <span>+</span>
              Nuevo producto
            </button>
          )}

        </div>
      </div>

      <div className="products-selection-info">
        <span>
          {selectedProductIds.length > 0 ? (
            <>
              Productos seleccionados:{' '}
              <strong>{selectedProductIds.length}</strong>
              {selectedBulkProducts.length !== selectedProductIds.length && (
                <> · Con stock disponible para salida: <strong>{selectedBulkProducts.length}</strong></>
              )}
            </>
          ) : (
            'Selecciona uno o varios productos para registrar una salida.'
          )}
        </span>

        <div className="products-selection-actions">
          <button
            type="button"
            className="product-bulk-exit-button"
            disabled={selectedBulkProducts.length === 0}
            onClick={openBulkDialog}
          >
            Registrar salida
          </button>

          {selectedProductIds.length > 0 && (
            <button
              type="button"
              className="products-clear-selection"
              onClick={clearSelection}
            >
              Quitar selección
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="products-error">
          <p>{error}</p>
          <button type="button" onClick={loadProducts}>
            Reintentar
          </button>
        </div>
      )}

      {!error && (
        <>
          <div className="products-toolbar">

            <div className="products-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Buscar por nombre, SKU o descripción..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="products-filters">

              <select
                value={selectedCategory}
                onChange={(event) =>
                  setSelectedCategory(event.target.value)
                }
                aria-label="Filtrar por categoría"
              >
                <option value="all">Todas las categorías</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(event) =>
                  setSelectedStatus(event.target.value)
                }
                aria-label="Filtrar por estado"
              >
                <option value="all">Todos los estados</option>
                <option value="available">Disponible</option>
                <option value="low">Stock bajo</option>
                <option value="empty">Agotado</option>
              </select>

              <button
                type="button"
                className="products-clear-filters"
                onClick={clearFilters}
              >
                Limpiar filtros
              </button>

            </div>
          </div>

          {products.length === 0 ? (
            <div className="products-empty">
              <h3>No hay productos registrados</h3>
              <p>
                Cuando registres productos, aparecerán en esta sección.
              </p>

              {isAdmin && (
                <button
                  type="button"
                  onClick={openCreateDrawer}
                >
                  Crear primer producto
                </button>
              )}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="products-empty">
              <h3>No se encontraron productos</h3>
              <p>
                Prueba modificando la búsqueda o los filtros.
              </p>
              <button type="button" onClick={clearFilters}>
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="products-table-container">

              <table className="products-table">
                <thead>
                  <tr>
                    <th className="product-checkbox-column">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={(event) =>
                          handleSelectAll(event.target.checked)
                        }
                        aria-label="Seleccionar todos los productos visibles"
                        title="Seleccionar todos los productos visibles"
                      />
                    </th>

                    <th>
                      <button
                        type="button"
                        className="sortable-header"
                        onClick={() => handleSort('name')}
                      >
                        Producto {renderSortIcon('name')}
                      </button>
                    </th>

                    <th>
                      <button
                        type="button"
                        className="sortable-header"
                        onClick={() => handleSort('sku')}
                      >
                        SKU {renderSortIcon('sku')}
                      </button>
                    </th>

                    <th>Categoría</th>

                    <th>
                      <button
                        type="button"
                        className="sortable-header"
                        onClick={() => handleSort('price')}
                      >
                        Precio {renderSortIcon('price')}
                      </button>
                    </th>

                    <th>
                      <button
                        type="button"
                        className="sortable-header"
                        onClick={() => handleSort('stock')}
                      >
                        Stock {renderSortIcon('stock')}
                      </button>
                    </th>

                    <th>
                      <button
                        type="button"
                        className="sortable-header"
                        onClick={() => handleSort('min_stock')}
                      >
                        Stock mínimo {renderSortIcon('min_stock')}
                      </button>
                    </th>

                    <th>Estado</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map((product) => {
                    const status = getStockStatus(product)
                    const isSelected = selectedProductIds.some(
                      (id) => String(id) === String(product.id)
                    )
                    const hasStock = Number(product.stock) > 0

                    return (
                      <tr
                        key={product.id}
                        className={isSelected ? 'product-row-selected' : ''}
                        aria-selected={isSelected}
                      >
                        <td className="product-checkbox-column">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={!isAdmin && !hasStock}
                            onChange={() => handleProductSelection(product)}
                            aria-label={`Seleccionar ${product.name}`}
                            title={
                              !hasStock
                                ? 'Este producto no tiene stock disponible'
                                : `Seleccionar ${product.name}`
                            }
                          />
                        </td>

                        <td className="product-name-cell">
                          <strong
                            className="product-text-truncate"
                            title={product.name || 'Sin nombre'}
                          >
                            {product.name || 'Sin nombre'}
                          </strong>

                          <small
                            className="product-text-truncate"
                            title={product.description || 'Sin descripción'}
                          >
                            {product.description || 'Sin descripción'}
                          </small>
                        </td>

                        <td>
                          <span
                            className="product-text-truncate"
                            title={product.sku || 'Sin SKU'}
                          >
                            {product.sku || 'Sin SKU'}
                          </span>
                        </td>

                        <td>
                          <span
                            className="product-text-truncate"
                            title={product.category || 'Sin categoría'}
                          >
                            {product.category || 'Sin categoría'}
                          </span>
                        </td>

                        <td>{formatPrice(product.price)}</td>

                        <td>{product.stock}</td>

                        <td>{product.min_stock}</td>

                        <td>
                          <span
                            className={`stock-badge ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

            </div>
          )}

          <div className="products-footer">
            <span>
              Mostrando {filteredProducts.length} de {products.length} productos
            </span>
          </div>
        </>
      )}

      {drawerOpen && (
        <ProductDrawer
          product={editingProduct}
          categories={categoriesList}
          onClose={closeDrawer}
          onSave={handleSaveProduct}
          saving={saving}
        />
      )}

      {deletingProduct && (
        <div
          className="product-delete-overlay"
          onMouseDown={closeDeleteDialog}
        >
          <section
            className="product-delete-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="product-delete-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="product-delete-icon">
              !
            </div>

            <h2 id="product-delete-title">
              Eliminar producto
            </h2>

            <p>
              Estás a punto de eliminar{' '}
              <strong>{deletingProduct.name}</strong>.
            </p>

            <p>
              Esta acción no se puede deshacer.
              Para confirmar, escribe la palabra ELIMINAR.
            </p>

            <input
              type="text"
              value={confirmationText}
              onChange={(event) =>
                setConfirmationText(event.target.value)
              }
              placeholder="Escribe ELIMINAR"
              autoComplete="off"
              disabled={deleting}
            />

            <div className="product-delete-actions">
              <button
                type="button"
                className="product-delete-cancel"
                onClick={closeDeleteDialog}
                disabled={deleting}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="product-delete-confirm"
                onClick={handleDeleteProduct}
                disabled={
                  confirmationText !== 'ELIMINAR' || deleting
                }
              >
                {deleting ? 'Eliminando...' : 'Confirmar eliminación'}
              </button>
            </div>
          </section>
        </div>
      )}

      {bulkDialogOpen && (
        <div
          className="product-delete-overlay bulk-exit-overlay"
          onMouseDown={closeBulkDialog}
        >
          <section
            className="bulk-exit-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-exit-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="bulk-exit-header">
              <div>
                <h2 id="bulk-exit-title">Registrar salida de productos</h2>
                <p>
                  Indica cuántas unidades saldrán de cada producto.
                </p>
              </div>

              <button
                type="button"
                className="bulk-exit-close"
                onClick={closeBulkDialog}
                disabled={bulkSaving}
                aria-label="Cerrar ventana"
              >
                ×
              </button>
            </div>

            <div className="bulk-exit-products">
              {selectedBulkProducts.map((product) => (
                <div className="bulk-exit-product" key={product.id}>
                  <div className="bulk-exit-product-info">
                    <strong>{product.name}</strong>
                    <span>
                      SKU: {product.sku || 'Sin SKU'}
                    </span>
                    <small>
                      Stock actual: {product.stock} unidades
                    </small>
                  </div>

                  <div className="bulk-exit-quantity">
                    <label htmlFor={`bulk-quantity-${product.id}`}>
                      Cantidad
                    </label>
                    <input
                      id={`bulk-quantity-${product.id}`}
                      type="number"
                      min="1"
                      max={Number(product.stock)}
                      step="1"
                      value={bulkQuantities[product.id] ?? ''}
                      onChange={(event) =>
                        handleBulkQuantityChange(
                          product.id,
                          event.target.value
                        )
                      }
                      disabled={bulkSaving}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="bulk-exit-form">
              <label htmlFor="bulk-exit-reason">
                Motivo de la salida
              </label>

              <select
                id="bulk-exit-reason"
                value={bulkReason}
                onChange={(event) => setBulkReason(event.target.value)}
                disabled={bulkSaving}
              >
                <option value="Venta">Venta</option>
                <option value="Consumo interno">Consumo interno</option>
                <option value="Producto dañado">Producto dañado</option>
                <option value="Ajuste de inventario">Ajuste de inventario</option>
              </select>

              <label htmlFor="bulk-exit-notes">
                Observación adicional (opcional)
              </label>

              <textarea
                id="bulk-exit-notes"
                value={bulkNotes}
                onChange={(event) => setBulkNotes(event.target.value)}
                placeholder="Agrega algún detalle de la operación..."
                maxLength={450}
                rows="3"
                disabled={bulkSaving}
              />
            </div>

            <div className="bulk-exit-footer">
              <span>
                {selectedBulkProducts.length} producto(s) en esta operación
              </span>

              <div>
                <button
                  type="button"
                  className="product-delete-cancel"
                  onClick={closeBulkDialog}
                  disabled={bulkSaving}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="product-bulk-exit-confirm"
                  onClick={handleBulkMovement}
                  disabled={bulkSaving || selectedBulkProducts.length === 0}
                >
                  {bulkSaving ? 'Registrando...' : 'Confirmar salida'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {toast && (
        <div
          className={`products-toast products-toast-${toast.type}`}
          role="status"
        >
          <span>
            {toast.type === 'success' ? '✓' : '!'}
          </span>
          {toast.message}
        </div>
      )}

    </section>
  )
}

export default Products
