
import { useState } from 'react'

function createInitialFormData(product) {
  return {
    name: product?.name || '',
    description: product?.description || '',
    sku: product?.sku || '',
    price: product?.price ?? '',
    stock: product?.stock ?? 0,
    min_stock: product?.min_stock ?? 0,
    category_id: product?.category_id ?? '',
  }
}

function ProductDrawer({
  product,
  categories,
  onClose,
  onSave,
  saving,
}) {
  const isEditing = Boolean(product)

  const [formData, setFormData] = useState(() =>
    createInitialFormData(product)
  )

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const productData = {
      name: formData.name.trim(),
      description: formData.description.trim() || null,
      sku: formData.sku.trim() || null,
      price: Number(formData.price),
      stock: Number(formData.stock),
      min_stock: Number(formData.min_stock),
      category_id: formData.category_id
        ? Number(formData.category_id)
        : null,
    }

    onSave(productData)
  }

  return (
    <div
      className="product-drawer-overlay"
      onMouseDown={onClose}
    >
      <section
        className="product-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-drawer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="product-drawer-header">
          <div>
            <span className="product-drawer-eyebrow">
              INVENTARIO
            </span>

            <h2 id="product-drawer-title">
              {isEditing ? 'Editar producto' : 'Nuevo producto'}
            </h2>

            <p>
              {isEditing
                ? 'Modifica la información del producto.'
                : 'Completa los datos para registrar un producto.'}
            </p>
          </div>

          <button
            type="button"
            className="product-drawer-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar panel"
          >
            ×
          </button>
        </header>

        <form
          className="product-drawer-form"
          onSubmit={handleSubmit}
        >
          <div className="product-form-section">
            <h3>Información general</h3>

            <div className="product-form-group">
              <label htmlFor="product-name">
                Nombre del producto *
              </label>

              <input
                id="product-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ej. Notebook Lenovo"
                maxLength={150}
                required
              />
            </div>

            <div className="product-form-group">
              <label htmlFor="product-description">
                Descripción
              </label>

              <textarea
                id="product-description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe las características del producto"
                rows={3}
              />
            </div>

            <div className="product-form-group">
              <label htmlFor="product-sku">
                Código SKU
              </label>

              <input
                id="product-sku"
                type="text"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                placeholder="Ej. NB-LEN-001"
                maxLength={50}
              />
            </div>

            <div className="product-form-group">
              <label htmlFor="product-category">
                Categoría
              </label>

              <select
                id="product-category"
                name="category_id"
                value={formData.category_id}
                onChange={handleChange}
              >
                <option value="">Sin categoría</option>

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="product-form-section">
            <h3>Precio e inventario</h3>

            <div className="product-form-group">
              <label htmlFor="product-price">
                Precio *
              </label>

              <input
                id="product-price"
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="0"
                min="0"
                step="0.01"
                required
              />
            </div>

            <div className="product-form-row">
              <div className="product-form-group">
                <label htmlFor="product-stock">
                  Stock actual
                </label>

                <input
                  id="product-stock"
                  type="number"
                  name="stock"
                  value={formData.stock}
                  onChange={handleChange}
                  min="0"
                  step="1"
                  required
                />
              </div>

              <div className="product-form-group">
                <label htmlFor="product-min-stock">
                  Stock mínimo
                </label>

                <input
                  id="product-min-stock"
                  type="number"
                  name="min_stock"
                  value={formData.min_stock}
                  onChange={handleChange}
                  min="0"
                  step="1"
                  required
                />
              </div>
            </div>
          </div>

          <footer className="product-drawer-footer">
            <button
              type="button"
              className="product-drawer-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="product-drawer-submit"
              disabled={saving}
            >
              {saving
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear producto'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default ProductDrawer
