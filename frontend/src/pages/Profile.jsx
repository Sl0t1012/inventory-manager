import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import authService from '../services/authService'

const emptyPasswordForm = {
  current_password: '',
  new_password: '',
  confirm_password: '',
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function Profile() {
  const { user, updateUser } = useAuth()

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  })
  const [profileError, setProfileError] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)

  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)

  const [toast, setToast] = useState(null)

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
    })
  }, [user?.name, user?.email])

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(() => {
      setToast(null)
    }, 3500)

    return () => window.clearTimeout(timer)
  }, [toast])

  if (!user) return null

  const isAdmin = user.role === 'ADMIN'

  const handleProfileChange = (event) => {
    const { name, value } = event.target

    setProfileForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault()

    const name = profileForm.name.trim()
    const email = profileForm.email.trim().toLowerCase()

    if (!name || !email) {
      setProfileError('El nombre y el correo electrónico son obligatorios.')
      return
    }

    if (name === user.name && email === user.email) {
      setProfileError('No hay cambios para guardar.')
      return
    }

    try {
      setProfileSaving(true)
      setProfileError('')

      const data = await authService.updateProfile({ name, email })

      updateUser(data.user)

      setToast({
        type: 'success',
        message: data.message || 'Perfil actualizado correctamente.',
      })
    } catch (err) {
      setProfileError(
        err.message || 'No fue posible actualizar el perfil.'
      )
    } finally {
      setProfileSaving(false)
    }
  }

  const handlePasswordChange = (event) => {
    const { name, value } = event.target

    setPasswordForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()

    if (!passwordForm.current_password) {
      setPasswordError('Debes indicar tu contraseña actual.')
      return
    }

    if (passwordForm.new_password.length < 8) {
      setPasswordError(
        'La nueva contraseña debe tener al menos 8 caracteres.'
      )
      return
    }

    if (passwordForm.new_password === passwordForm.current_password) {
      setPasswordError(
        'La nueva contraseña debe ser diferente a la actual.'
      )
      return
    }

    if (
      passwordForm.new_password !== passwordForm.confirm_password
    ) {
      setPasswordError('Las contraseñas nuevas no coinciden.')
      return
    }

    try {
      setPasswordSaving(true)
      setPasswordError('')

      const data = await authService.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      })

      setPasswordForm(emptyPasswordForm)

      setToast({
        type: 'success',
        message: data.message || 'Contraseña actualizada correctamente.',
      })
    } catch (err) {
      setPasswordError(
        err.message || 'No fue posible cambiar la contraseña.'
      )
    } finally {
      setPasswordSaving(false)
    }
  }

  return (
    <section className="profile-page">

      <header className="profile-header">
        <div>
          <span className="dashboard-eyebrow">CUENTA</span>
          <h1>Mi perfil</h1>
          <p>
            Revisa tus datos personales y mantén segura tu cuenta.
          </p>
        </div>
      </header>

      <article className="profile-summary">
        <div className="profile-avatar">
          {user.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>

        <div className="profile-summary-info">
          <h2>{user.name || 'Usuario'}</h2>
          <p>{user.email}</p>

          <div className="profile-summary-meta">
            <span
              className={`profile-role-badge ${
                isAdmin ? 'admin' : 'user'
              }`}
            >
              {isAdmin ? 'Administrador' : 'Usuario'}
            </span>

            <span className="profile-member-since">
              Miembro desde {formatDate(user.created_at)}
            </span>
          </div>
        </div>

        <p className="profile-summary-note">
          {isAdmin
            ? 'Tienes permisos de administración sobre productos, catálogos, usuarios y movimientos.'
            : 'Puedes consultar el inventario, los reportes y registrar movimientos de stock.'}
        </p>
      </article>

      <div className="profile-grid">

        <article className="profile-card">
          <div className="profile-card-heading">
            <div>
              <span className="panel-eyebrow">INFORMACIÓN PERSONAL</span>
              <h2>Datos de la cuenta</h2>
              <p>
                Actualiza tu nombre o el correo con el que inicias sesión.
              </p>
            </div>

            <span className="profile-card-icon">◉</span>
          </div>

          <form
            className="profile-form"
            onSubmit={handleProfileSubmit}
          >
            <div className="profile-field">
              <label htmlFor="profile-name">Nombre completo</label>
              <input
                id="profile-name"
                name="name"
                type="text"
                value={profileForm.name}
                onChange={handleProfileChange}
                maxLength={150}
                autoComplete="name"
                required
                disabled={profileSaving}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-email">Correo electrónico</label>
              <input
                id="profile-email"
                name="email"
                type="email"
                value={profileForm.email}
                onChange={handleProfileChange}
                maxLength={150}
                autoComplete="email"
                required
                disabled={profileSaving}
              />
              <small>
                Este correo se utiliza para iniciar sesión en el sistema.
              </small>
            </div>

            {profileError && (
              <p className="profile-form-error" role="alert">
                {profileError}
              </p>
            )}

            <div className="profile-form-actions">
              <button
                type="submit"
                className="btn-primary"
                disabled={
                  profileSaving ||
                  (profileForm.name.trim() === user.name &&
                    profileForm.email.trim().toLowerCase() === user.email)
                }
              >
                {profileSaving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </article>

        <article className="profile-card">
          <div className="profile-card-heading">
            <div>
              <span className="panel-eyebrow">SEGURIDAD</span>
              <h2>Cambiar contraseña</h2>
              <p>
                Usa al menos 8 caracteres y una contraseña que no
                utilices en otros servicios.
              </p>
            </div>

            <span className="profile-card-icon">⚿</span>
          </div>

          <form
            className="profile-form"
            onSubmit={handlePasswordSubmit}
          >
            <div className="profile-field">
              <label htmlFor="current-password">Contraseña actual</label>
              <input
                id="current-password"
                name="current_password"
                type="password"
                value={passwordForm.current_password}
                onChange={handlePasswordChange}
                autoComplete="current-password"
                required
                disabled={passwordSaving}
              />
            </div>

            <div className="profile-form-row">
              <div className="profile-field">
                <label htmlFor="new-password">Nueva contraseña</label>
                <input
                  id="new-password"
                  name="new_password"
                  type="password"
                  value={passwordForm.new_password}
                  onChange={handlePasswordChange}
                  minLength={8}
                  autoComplete="new-password"
                  required
                  disabled={passwordSaving}
                />
              </div>

              <div className="profile-field">
                <label htmlFor="confirm-password">
                  Confirmar nueva contraseña
                </label>
                <input
                  id="confirm-password"
                  name="confirm_password"
                  type="password"
                  value={passwordForm.confirm_password}
                  onChange={handlePasswordChange}
                  minLength={8}
                  autoComplete="new-password"
                  required
                  disabled={passwordSaving}
                />
              </div>
            </div>

            {passwordError && (
              <p className="profile-form-error" role="alert">
                {passwordError}
              </p>
            )}

            <div className="profile-form-actions">
              <button
                type="submit"
                className="btn-primary"
                disabled={passwordSaving}
              >
                {passwordSaving
                  ? 'Actualizando...'
                  : 'Cambiar contraseña'}
              </button>
            </div>
          </form>
        </article>

      </div>

      {toast && (
        <div
          className={`profile-toast profile-toast-${toast.type}`}
          role="status"
        >
          <span>{toast.type === 'success' ? '✓' : '!'}</span>
          {toast.message}
        </div>
      )}

    </section>
  )
}

export default Profile
