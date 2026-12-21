
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/useAuth'
import categoryService from '../services/categoryService'
import supplierService from '../services/supplierService'

const emptyCategory = {
  name: '',
  description: '',
}

const emptySupplier = {
  name: '',
  commercial_name: '',
  rut: '',
  business_activity: '',
  dte_email: '',
  contact_name: '',
  phone: '',
  email: '',
  address: '',
  commune: '',
  city: '',
  bank_account_holder: '',
  bank_account_holder_rut: '',
  bank_name: '',
  bank_account_type: '',
  bank_account_number: '',
  payment_notification_email: '',
  payment_method: '',
  payment_terms: '',
  dispatch_conditions: '',
  product_categories: '',
  notes: '',
}

const supplierFields = [
  {
    title: 'InformaciÃ³n comercial',
    fields: [
      { name: 'name', label: 'RazÃ³n social', required: true },
      { name: 'commercial_name', label: 'Nombre comercial' },
      { name: 'rut', label: 'RUT' },
      { name: 'business_activity', label: 'Giro comercial' },
      { name: 'dte_email', label: 'Correo para DTE', type: 'email' },
    ],
  },
  {
    title: 'Contacto',
    fields: [
      { name: 'contact_name', label: 'Nombre de contacto' },
      { name: 'phone', label: 'TelÃ©fono' },
      { name: 'email', label: 'Correo electrÃ³nico', type: 'email' },
    ],
  },
  {
    title: 'DirecciÃ³n',
    fields: [
      { name: 'address', label: 'DirecciÃ³n' },
      { name: 'commune', label: 'Comuna' },
      { name: 'city', label: 'Ciudad' },
    ],
  },
  {
    title: 'Datos bancarios',
    fields: [
      { name: 'bank_account_holder', label: 'Titular de la cuenta' },
      { name: 'bank_account_holder_rut', label: 'RUT del titular' },
      { name: 'bank_name', label: 'Banco' },
      { name: 'bank_account_type', label: 'Tipo de cuenta' },
      { name: 'bank_account_number', label: 'NÃºmero de cuenta' },
    ],
  },
  {
    title: 'Condiciones comerciales',
    fields: [
      {
        name: 'payment_notification_email',
        label: 'Correo para notificaciones de pago',
        type: 'email',
      },
      { name: 'payment_method', label: 'MÃ©todo de pago' },
      { name: 'payment_terms', label: 'Condiciones de pago' },
      { name: 'dispatch_conditions', label: 'Condiciones de despacho' },
      { name: 'product_categories', label: 'CategorÃ­as de productos' },
    ],
  },
]

function Catalogs() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  const [activeTab, setActiveTab] = useState('categories')
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [formData, setFormData] = useState(emptyCategory)
  const [saving, setSaving] = useState(false)

  const [deletingItem, setDeletingItem] = useState(null)
  const [confirmationText, setConfirmationText] = useState('')
  const [deleting, setDeleting] = useState(false)

  const [toast, setToast] = useState(null)

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [categoriesData, suppliersData] = await Promise.all([
        categoryService.getCategories(),
        supplierService.getSuppliers(),
      ])

      setCategories(categoriesData)
      setSuppliers(suppliersData)
    } catch (err) {
      setError(err.message || 'No fue posible cargar los datos.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isAdmin) return

    loadData()
  }, [isAdmin, loadData])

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

  const filteredCategories = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return categories

    return categories.filter((category) =>
      [category.name, category.description].some((value) =>
        String(value || '').toLowerCase().includes(term)
      )
    )
  }, [categories, search])

  const filteredSuppliers = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return suppliers

    return suppliers.filter((supplier) =>
      [
        supplier.name,
        supplier.commercial_name,
        supplier.rut,
        supplier.contact_name,
        supplier.email,
        supplier.phone,
      ].some((value) =>
        String(value || '').toLowerCase().includes(term)
      )
    )
  }, [suppliers, search])

  const openCreateDrawer = () => {
    setEditingItem(null)
    setFormData(
      activeTab === 'categories'
        ? { ...emptyCategory }
        : { ...emptySupplier }
    )
    setDrawerOpen(true)
  }

  const openEditDrawer = (item) => {
    setEditingItem(item)

    if (activeTab === 'categories') {
      setFormData({
        name: item.name || '',
        description: item.description || '',
      })
    } else {
      const data = { ...emptySupplier }

      Object.keys(data).forEach((key) => {
        data[key] = item[key] ?? ''
      })

      setFormData(data)
    }

    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (saving) return

    setDrawerOpen(false)
    setEditingItem(null)
  }

  const handleInputChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleSave = async (event) => {
    event.preventDefault()

    if (!formData.name.trim()) {
      showToast(
        activeTab === 'categories'
          ? 'El nombre de la categorÃ­a es obligatorio.'
          : 'La razÃ³n social del proveedor es obligatoria.',
        'error'
      )
      return
    }

    try {
      setSaving(true)

      if (activeTab === 'categories') {
        const data = {
          name: formData.name.trim(),
          description: formData.description.trim(),
        }

        if (editingItem) {
          await categoryService.updateCategory(editingItem.id, data)
          showToast('CategorÃ­a actualizada correctamente.')
        } else {
          await categoryService.createCategory(data)
          showToast('CategorÃ­a creada correctamente.')
        }
      } else {
        const data = { ...formData }

        Object.keys(data).forEach((key) => {
          if (typeof data[key] === 'string') {
            data[key] = data[key].trim()
          }
        })

        if (editingItem) {
          await supplierService.updateSupplier(editingItem.id, data)
          showToast('Proveedor actualizado correctamente.')
        } else {
          await supplierService.createSupplier(data)
          showToast('Proveedor creado correctamente.')
        }
      }

      setDrawerOpen(false)
      setEditingItem(null)
      await loadData()
    } catch (err) {
      showToast(
        err.message || 'No fue posible guardar los cambios.',
        'error'
      )
    } finally {
      setSaving(false)
    }
  }

  const openDeleteDialog = (item) => {
    setDeletingItem(item)
    setConfirmationText('')
  }

  const closeDeleteDialog = () => {
    if (deleting) return

    setDeletingItem(null)
    setConfirmationText('')
  }

  const handleDelete = async () => {
    if (!deletingItem || confirmationText !== 'ELIMINAR') return

    try {
      setDeleting(true)

      if (activeTab === 'categories') {
        await categoryService.deleteCategory(deletingItem.id)
        showToast('CategorÃ­a eliminada correctamente.')
      } else {
        await supplierService.deleteSupplier(deletingItem.id)
        showToast('Proveedor eliminado correctamente.')
      }

      setDeletingItem(null)
      setConfirmationText('')
      await loadData()
    } catch (err) {
      showToast(
        err.message || 'No fue posible eliminar el registro.',
        'error'
      )
    } finally {
      setDeleting(false)
    }
  }

  if (!isAdmin) {
    return (
      <section className="catalogs-page">
        <div className="catalogs-empty">
          <h2>Acceso restringido</h2>
          <p>No tienes permisos para administrar categorÃ­as y proveedores.</p>
        </div>
      </section>
    )
  }

  const currentItems =
    activeTab === 'categories'
      ? filteredCategories
      : filteredSuppliers

  return (
    <section className="catalogs-page">
      <div className="catalogs-heading">
        <div>
          <span className="panel-eyebrow">ADMINISTRACIÃ“N</span>
          <h1>CategorÃ­as y proveedores</h1>
          <p>
            Organiza las categorÃ­as de productos y administra tus proveedores.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={openCreateDrawer}
        >
          + {activeTab === 'categories' ? 'Nueva categorÃ­a' : 'Nuevo proveedor'}
        </button>
      </div>

      <div className="catalogs-tabs">
        <button
          type="button"
          className={activeTab === 'categories' ? 'active' : ''}
          onClick={() => {
            setActiveTab('categories')
            setSearch('')
            setError('')
          }}
        >
          CategorÃ­as
          <span>{categories.length}</span>
        </button>

        <button
          type="button"
          className={activeTab === 'suppliers' ? 'active' : ''}
          onClick={() => {
            setActiveTab('suppliers')
            setSearch('')
            setError('')
          }}
        >
          Proveedores
          <span>{suppliers.length}</span>
        </button>
      </div>

      <div className="catalogs-toolbar">
        <div className="catalogs-search">
          <span>âŒ•</span>
          <input
            type="search"
            placeholder={
              activeTab === 'categories'
                ? 'Buscar categorÃ­a...'
                : 'Buscar proveedor, RUT o contacto...'
            }
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <span className="catalogs-results">
          {currentItems.length}{' '}
          {activeTab === 'categories' ? 'categorÃ­as' : 'proveedores'}
        </span>
      </div>

      {error && (
        <div className="catalogs-error">
          <p>{error}</p>
          <button type="button" onClick={loadData}>
            Reintentar
          </button>
        </div>
      )}

      {loading ? (
        <div className="catalogs-empty">
          <p>Cargando informaciÃ³n...</p>
        </div>
      ) : currentItems.length === 0 ? (
        <div className="catalogs-empty">
          <h3>
            {search
              ? 'No se encontraron resultados'
              : activeTab === 'categories'
                ? 'TodavÃ­a no hay categorÃ­as'
                : 'TodavÃ­a no hay proveedores'}
          </h3>
          <p>
            {search
              ? 'Prueba con otro tÃ©rmino de bÃºsqueda.'
              : 'Puedes comenzar creando un nuevo registro.'}
          </p>
        </div>
      ) : activeTab === 'categories' ? (
        <div className="catalogs-table-wrapper">
          <table className="catalogs-table">
            <thead>
              <tr>
                <th>CategorÃ­a</th>
                <th>DescripciÃ³n</th>
                <th className="catalogs-actions-heading">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.map((category) => (
                <tr key={category.id}>
                  <td>
                    <strong>{category.name}</strong>
                  </td>
                  <td>{category.description || 'â€”'}</td>
                  <td>
                    <div className="catalogs-actions">
                      <button
                        type="button"
                        className="btn-secondary btn-small"
                        onClick={() => openEditDrawer(category)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-small"
                        onClick={() => openDeleteDialog(category)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="catalogs-table-wrapper">
          <table className="catalogs-table">
            <thead>
              <tr>
                <th>Proveedor</th>
                <th>RUT</th>
                <th>Contacto</th>
                <th>TelÃ©fono</th>
                <th>Correo</th>
                <th className="catalogs-actions-heading">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier.id}>
                  <td>
                    <strong>{supplier.name}</strong>
                    {supplier.commercial_name && (
                      <small>{supplier.commercial_name}</small>
                    )}
                  </td>
                  <td>{supplier.rut || 'â€”'}</td>
                  <td>{supplier.contact_name || 'â€”'}</td>
                  <td>{supplier.phone || 'â€”'}</td>
                  <td>{supplier.email || 'â€”'}</td>
                  <td>
                    <div className="catalogs-actions">
                      <button
                        type="button"
                        className="btn-secondary btn-small"
                        onClick={() => openEditDrawer(supplier)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-small"
                        onClick={() => openDeleteDialog(supplier)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {drawerOpen && (
        <div className="catalogs-overlay" onMouseDown={closeDrawer}>
          <aside
            className="catalogs-drawer"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="catalogs-drawer-header">
              <div>
                <span className="panel-eyebrow">
                  {activeTab === 'categories' ? 'CATEGORÃAS' : 'PROVEEDORES'}
                </span>
                <h2>
                  {editingItem ? 'Editar registro' : 'Nuevo registro'}
                </h2>
              </div>

              <button
                type="button"
                className="catalogs-close"
                onClick={closeDrawer}
                disabled={saving}
                aria-label="Cerrar"
              >
                Ã—
              </button>
            </div>

            <form className="catalogs-form" onSubmit={handleSave}>
              {activeTab === 'categories' ? (
                <>
                  <div className="catalogs-field">
                    <label htmlFor="category-name">
                      Nombre de la categorÃ­a *
                    </label>
                    <input
                      id="category-name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="catalogs-field">
                    <label htmlFor="category-description">DescripciÃ³n</label>
                    <textarea
                      id="category-description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={4}
                    />
                  </div>
                </>
              ) : (
                <>
                  {supplierFields.map((group) => (
                    <div className="catalogs-form-section" key={group.title}>
                      <h3>{group.title}</h3>

                      <div className="catalogs-form-grid">
                        {group.fields.map((field) => (
                          <div
                            className="catalogs-field"
                            key={field.name}
                          >
                            <label htmlFor={`supplier-${field.name}`}>
                              {field.label}
                              {field.required ? ' *' : ''}
                            </label>
                            <input
                              id={`supplier-${field.name}`}
                              name={field.name}
                              type={field.type || 'text'}
                              value={formData[field.name] || ''}
                              onChange={handleInputChange}
                              required={Boolean(field.required)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="catalogs-field">
                    <label htmlFor="supplier-notes">Notas adicionales</label>
                    <textarea
                      id="supplier-notes"
                      name="notes"
                      value={formData.notes}
                      onChange={handleInputChange}
                      rows={4}
                    />
                  </div>
                </>
              )}

              <div className="catalogs-drawer-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeDrawer}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editingItem
                      ? 'Guardar cambios'
                      : 'Crear registro'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {deletingItem && (
        <div className="catalogs-overlay catalogs-confirm-overlay">
          <div className="catalogs-confirm-dialog">
            <span className="panel-eyebrow">CONFIRMAR ELIMINACIÃ“N</span>
            <h2>Â¿Eliminar este registro?</h2>
            <p>
              Vas a eliminar{' '}
              <strong>{deletingItem.name}</strong>.
              Esta acciÃ³n no se puede deshacer.
            </p>

            <label htmlFor="catalogs-confirmation">
              Escribe <strong>ELIMINAR</strong> para confirmar.
            </label>
            <input
              id="catalogs-confirmation"
              value={confirmationText}
              onChange={(event) => setConfirmationText(event.target.value)}
              placeholder="ELIMINAR"
              autoComplete="off"
            />

            <div className="catalogs-drawer-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={closeDeleteDialog}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleDelete}
                disabled={deleting || confirmationText !== 'ELIMINAR'}
              >
                {deleting ? 'Eliminando...' : 'Eliminar definitivamente'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
    </section>
  )
}

export default Catalogs

