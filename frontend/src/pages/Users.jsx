import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/useAuth'
import authService from '../services/authService'
import userService from '../services/userService'

const emptyNewUser = {
  name: '',
  email: '',
  password: '',
  role: 'USER',
}

function formatDateTime(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function Users() {
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === 'ADMIN'

  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState([])
  const [blockedIps, setBlockedIps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [newUser, setNewUser] = useState(emptyNewUser)
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  const [roleUpdatingId, setRoleUpdatingId] = useState(null)

  const [deletingUser, setDeletingUser] = useState(null)
  const [confirmationText, setConfirmationText] = useState('')
  const [deleting, setDeleting] = useState(false)

  const [unlockingIp, setUnlockingIp] = useState(null)

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [usersData, blockedData] = await Promise.all([
        userService.getUsers(),
        authService.getBlockedIps(),
      ])

      setUsers(usersData)
      setBlockedIps(blockedData)
    } catch (err) {
      setError(
        err.message || 'No fue posible cargar los datos de administración.'
      )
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

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return users

    return users.filter((user) =>
      [user.name, user.email, user.role].some((value) =>
        String(value || '').toLowerCase().includes(term)
      )
    )
  }, [users, search])

  const adminCount = useMemo(
    () => users.filter((user) => user.role === 'ADMIN').length,
    [users]
  )

  const handleRoleChange = async (targetUser, role) => {
    if (targetUser.role === role) return

    try {
      setRoleUpdatingId(targetUser.id)

      const data = await userService.updateUserRole(targetUser.id, role)

      setUsers((current) =>
        current.map((user) =>
          user.id === targetUser.id ? { ...user, ...data.user } : user
        )
      )

      showToast(
        `${targetUser.name} ahora tiene el rol ${role === 'ADMIN' ? 'Administrador' : 'Usuario'}.`
      )
    } catch (err) {
      showToast(
        err.message || 'No fue posible actualizar el rol del usuario.',
        'error'
      )
    } finally {
      setRoleUpdatingId(null)
    }
  }

  const openCreateDialog = () => {
    setNewUser(emptyNewUser)
    setCreateError('')
    setCreateOpen(true)
  }

  const closeCreateDialog = () => {
    if (creating) return

    setCreateOpen(false)
    setCreateError('')
  }

  const handleNewUserChange = (event) => {
    const { name, value } = event.target

    setNewUser((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleCreateUser = async (event) => {
    event.preventDefault()

    const name = newUser.name.trim()
    const email = newUser.email.trim().toLowerCase()

    if (!name || !email || !newUser.password) {
      setCreateError('Nombre, correo y contraseña son obligatorios.')
      return
    }

    if (newUser.password.length < 8) {
      setCreateError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    try {
      setCreating(true)
      setCreateError('')

      const created = await authService.register({
        name,
        email,
        password: newUser.password,
      })

      if (newUser.role === 'ADMIN' && created.user?.id) {
        await userService.updateUserRole(created.user.id, 'ADMIN')
      }

      setCreateOpen(false)
      setNewUser(emptyNewUser)

      showToast('Usuario creado correctamente.')
      await loadData()
    } catch (err) {
      setCreateError(
        err.message || 'No fue posible crear el usuario.'
      )

      // Si el registro se completó pero falló el cambio de rol,
      // conviene refrescar la lista para reflejar el usuario creado.
      if (err.status !== 400 && err.status !== 409) {
        loadData()
      }
    } finally {
      setCreating(false)
    }
  }

  const openDeleteDialog = (targetUser) => {
    setDeletingUser(targetUser)
    setConfirmationText('')
  }

  const closeDeleteDialog = () => {
    if (deleting) return

    setDeletingUser(null)
    setConfirmationText('')
  }

  const handleDeleteUser = async () => {
    if (!deletingUser || confirmationText !== 'ELIMINAR') return

    try {
      setDeleting(true)

      await userService.deleteUser(deletingUser.id)

      setDeletingUser(null)
      setConfirmationText('')

      showToast('Usuario eliminado correctamente.')
      await loadData()
    } catch (err) {
      showToast(
        err.message || 'No fue posible eliminar el usuario.',
        'error'
      )
    } finally {
      setDeleting(false)
    }
  }

  const handleUnlockIp = async (ipAddress) => {
    try {
      setUnlockingIp(ipAddress)

      await authService.unlockIp(ipAddress)

      showToast(`Dirección IP ${ipAddress} desbloqueada correctamente.`)
      await loadData()
    } catch (err) {
      showToast(
        err.message || 'No fue posible desbloquear la dirección IP.',
        'error'
      )
    } finally {
      setUnlockingIp(null)
    }
  }

  if (!isAdmin) {
    return (
      <section className="users-page">
        <div className="users-empty">
          <h2>Acceso restringido</h2>
          <p>No tienes permisos para administrar usuarios y seguridad.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="users-page">

      <header className="users-header">
        <div>
          <span className="dashboard-eyebrow">ADMINISTRACIÓN</span>
          <h1>Usuarios y seguridad</h1>
          <p>
            Administra las cuentas del sistema, sus roles y los accesos
            bloqueados por intentos fallidos.
          </p>
        </div>

        <div className="users-header-actions">
          <button
            type="button"
            className="users-refresh-button"
            onClick={loadData}
            disabled={loading}
          >
            <span>↻</span>
            Actualizar
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={openCreateDialog}
          >
            + Nuevo usuario
          </button>
        </div>
      </header>

      <div className="users-stats">
        <article className="users-stat-card">
          <div className="users-stat-icon blue">◉</div>
          <div>
            <span>Usuarios registrados</span>
            <strong>{users.length}</strong>
            <small>Cuentas con acceso al sistema</small>
          </div>
        </article>

        <article className="users-stat-card">
          <div className="users-stat-icon purple">★</div>
          <div>
            <span>Administradores</span>
            <strong>{adminCount}</strong>
            <small>Con permisos de administración</small>
          </div>
        </article>

        <article className="users-stat-card">
          <div className="users-stat-icon amber">⚿</div>
          <div>
            <span>IP bloqueadas</span>
            <strong>{blockedIps.length}</strong>
            <small>Requieren desbloqueo manual</small>
          </div>
        </article>
      </div>

      <div className="users-tabs">
        <button
          type="button"
          className={activeTab === 'users' ? 'active' : ''}
          onClick={() => setActiveTab('users')}
        >
          Usuarios
          <span>{users.length}</span>
        </button>

        <button
          type="button"
          className={activeTab === 'security' ? 'active' : ''}
          onClick={() => setActiveTab('security')}
        >
          Seguridad
          <span>{blockedIps.length}</span>
        </button>
      </div>

      {error && (
        <div className="users-error">
          <p>{error}</p>
          <button type="button" onClick={loadData}>
            Reintentar
          </button>
        </div>
      )}

      {loading ? (
        <div className="users-loading">
          <div className="loading-spinner"></div>
          <p>Cargando información de usuarios y seguridad...</p>
        </div>
      ) : activeTab === 'users' ? (
        <div className="users-panel">

          <div className="users-toolbar">
            <div className="users-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Buscar por nombre, correo o rol..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Buscar usuarios"
              />
            </div>

            <span className="users-results">
              {filteredUsers.length}{' '}
              {filteredUsers.length === 1 ? 'usuario' : 'usuarios'}
            </span>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="users-empty-state">
              <h3>No se encontraron usuarios</h3>
              <p>
                {search
                  ? 'Prueba con otro término de búsqueda.'
                  : 'Aún no hay usuarios registrados.'}
              </p>
            </div>
          ) : (
            <div className="users-table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Correo electrónico</th>
                    <th>Rol</th>
                    <th>Registrado</th>
                    <th className="users-actions-heading">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => {
                    const isSelf = user.id === currentUser?.id
                    const isUpdating = roleUpdatingId === user.id

                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="users-identity">
                            <span className="users-avatar">
                              {user.name?.charAt(0)?.toUpperCase() || 'U'}
                            </span>
                            <div>
                              <strong>
                                {user.name || 'Usuario sin nombre'}
                                {isSelf && (
                                  <span className="users-self-badge">Tú</span>
                                )}
                              </strong>
                              <small>ID {user.id}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="users-email">{user.email}</span>
                        </td>

                        <td>
                          <select
                            className={`users-role-select role-${user.role.toLowerCase()}`}
                            value={user.role}
                            onChange={(event) =>
                              handleRoleChange(user, event.target.value)
                            }
                            disabled={isSelf || isUpdating}
                            aria-label={`Rol de ${user.name}`}
                            title={
                              isSelf
                                ? 'No puedes cambiar tu propio rol'
                                : 'Cambiar rol del usuario'
                            }
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="USER">USER</option>
                          </select>
                        </td>

                        <td>
                          <span className="users-date">
                            {formatDate(user.created_at)}
                          </span>
                        </td>

                        <td>
                          <div className="users-actions">
                            <button
                              type="button"
                              className="btn-danger btn-small"
                              onClick={() => openDeleteDialog(user)}
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? 'No puedes eliminar tu propia cuenta'
                                  : `Eliminar a ${user.name}`
                              }
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="users-panel">
          <div className="users-security-banner">
            <span className="users-security-icon">⚿</span>
            <div>
              <strong>Protección contra intentos fallidos</strong>
              <p>
                Tras 5 intentos fallidos de inicio de sesión en un lapso de
                15 minutos, la dirección IP queda bloqueada. Solo un
                administrador puede desbloquearla.
              </p>
            </div>
          </div>

          {blockedIps.length === 0 ? (
            <div className="users-empty-state">
              <span className="users-empty-icon">✓</span>
              <h3>No hay direcciones IP bloqueadas</h3>
              <p>
                Actualmente todas las direcciones pueden intentar iniciar
                sesión con normalidad.
              </p>
            </div>
          ) : (
            <div className="users-table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Dirección IP</th>
                    <th>Intentos fallidos</th>
                    <th>Bloqueada el</th>
                    <th>Última actividad</th>
                    <th className="users-actions-heading">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {blockedIps.map((ip) => (
                    <tr key={ip.ip_address}>
                      <td>
                        <strong className="users-ip">
                          {ip.ip_address}
                        </strong>
                      </td>

                      <td>
                        <span className="users-attempts-badge">
                          {ip.failed_attempts}
                        </span>
                      </td>

                      <td>
                        <span className="users-date">
                          {formatDateTime(ip.blocked_at)}
                        </span>
                      </td>

                      <td>
                        <span className="users-date">
                          {formatDateTime(ip.updated_at)}
                        </span>
                      </td>

                      <td>
                        <div className="users-actions">
                          <button
                            type="button"
                            className="btn-secondary btn-small"
                            onClick={() => handleUnlockIp(ip.ip_address)}
                            disabled={unlockingIp === ip.ip_address}
                          >
                            {unlockingIp === ip.ip_address
                              ? 'Desbloqueando...'
                              : 'Desbloquear'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {createOpen && (
        <div
          className="users-modal-overlay"
          onMouseDown={closeCreateDialog}
        >
          <section
            className="users-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="users-modal-header">
              <div>
                <span className="panel-eyebrow">NUEVA CUENTA</span>
                <h2 id="create-user-title">Crear usuario</h2>
              </div>

              <button
                type="button"
                className="users-modal-close"
                onClick={closeCreateDialog}
                disabled={creating}
                aria-label="Cerrar"
              >
                ×
              </button>
            </header>

            <form className="users-form" onSubmit={handleCreateUser}>
              <div className="users-field">
                <label htmlFor="new-user-name">Nombre completo *</label>
                <input
                  id="new-user-name"
                  name="name"
                  type="text"
                  value={newUser.name}
                  onChange={handleNewUserChange}
                  maxLength={150}
                  placeholder="Ej. Ana Pérez"
                  autoComplete="off"
                  required
                  disabled={creating}
                />
              </div>

              <div className="users-field">
                <label htmlFor="new-user-email">Correo electrónico *</label>
                <input
                  id="new-user-email"
                  name="email"
                  type="email"
                  value={newUser.email}
                  onChange={handleNewUserChange}
                  maxLength={150}
                  placeholder="nombre@empresa.com"
                  autoComplete="off"
                  required
                  disabled={creating}
                />
              </div>

              <div className="users-field">
                <label htmlFor="new-user-password">Contraseña *</label>
                <input
                  id="new-user-password"
                  name="password"
                  type="password"
                  value={newUser.password}
                  onChange={handleNewUserChange}
                  minLength={8}
                  placeholder="Mínimo 8 caracteres"
                  autoComplete="new-password"
                  required
                  disabled={creating}
                />
                <small>Debe tener al menos 8 caracteres.</small>
              </div>

              <div className="users-field">
                <label htmlFor="new-user-role">Rol *</label>
                <select
                  id="new-user-role"
                  name="role"
                  value={newUser.role}
                  onChange={handleNewUserChange}
                  disabled={creating}
                >
                  <option value="USER">Usuario</option>
                  <option value="ADMIN">Administrador</option>
                </select>
                <small>
                  Los administradores pueden gestionar productos, catálogos,
                  usuarios y correcciones de movimientos.
                </small>
              </div>

              {createError && (
                <p className="users-form-error" role="alert">
                  {createError}
                </p>
              )}

              <footer className="users-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeCreateDialog}
                  disabled={creating}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={creating}
                >
                  {creating ? 'Creando...' : 'Crear usuario'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {deletingUser && (
        <div
          className="users-modal-overlay"
          onMouseDown={closeDeleteDialog}
        >
          <section
            className="users-modal users-modal-small"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-user-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="users-modal-header">
              <div>
                <span className="panel-eyebrow">CONFIRMAR ELIMINACIÓN</span>
                <h2 id="delete-user-title">¿Eliminar este usuario?</h2>
              </div>

              <button
                type="button"
                className="users-modal-close"
                onClick={closeDeleteDialog}
                disabled={deleting}
                aria-label="Cerrar"
              >
                ×
              </button>
            </header>

            <div className="users-confirm-body">
              <p>
                Vas a eliminar a{' '}
                <strong>{deletingUser.name}</strong> ({deletingUser.email}).
                Esta acción no se puede deshacer.
              </p>

              <label htmlFor="delete-user-confirmation">
                Escribe <strong>ELIMINAR</strong> para confirmar.
              </label>

              <input
                id="delete-user-confirmation"
                type="text"
                value={confirmationText}
                onChange={(event) =>
                  setConfirmationText(event.target.value)
                }
                placeholder="ELIMINAR"
                autoComplete="off"
                disabled={deleting}
              />
            </div>

            <footer className="users-modal-footer">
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
                onClick={handleDeleteUser}
                disabled={deleting || confirmationText !== 'ELIMINAR'}
              >
                {deleting ? 'Eliminando...' : 'Eliminar definitivamente'}
              </button>
            </footer>
          </section>
        </div>
      )}

      {toast && (
        <div
          className={`users-toast users-toast-${toast.type}`}
          role="status"
        >
          <span>{toast.type === 'success' ? '✓' : '!'}</span>
          {toast.message}
        </div>
      )}
    </section>
  )
}

export default Users
