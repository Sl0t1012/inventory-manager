
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function Login({ toggleTheme, theme }) {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setNotice('')
    setLoading(true)

    const formData = new FormData(event.currentTarget)

    const email = formData.get('email')
    const password = formData.get('password')

    try {
      const data = await login(email, password)

      setNotice(
        `Â¡Bienvenido, ${data.user.name}! AutenticaciÃ³n correcta.`
      )

      navigate('/dashboard', { replace: true })

    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="login-layout">

      <div className="brand-panel">
        <div className="brand-content">

          <div className="brand-logo">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect x="5" y="5" width="17" height="17" rx="4" />
              <rect x="26" y="5" width="17" height="17" rx="4" />
              <rect x="5" y="26" width="17" height="17" rx="4" />
              <path d="M26 34.5H43" />
              <path d="M34.5 26V43" />
            </svg>
          </div>

          <h1>Inventory Manager</h1>

          <p className="brand-description">
            Controla tu inventario.
            <br />
            Simplifica tu gestiÃ³n.
          </p>

          <p className="brand-secondary">
            Una plataforma diseÃ±ada para ayudarte a administrar
            productos, existencias y movimientos desde un solo lugar.
          </p>

        </div>

        <div className="brand-footer">
          <span>Inventory Manager</span>
          <span>GestiÃ³n inteligente de inventario</span>
        </div>
      </div>

      <div className="login-panel">

        <div className="login-topbar">
          <span className="mobile-brand">
            Inventory Manager
          </span>

          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark'
                ? 'Cambiar a tema claro'
                : 'Cambiar a tema oscuro'
            }
          >
            {theme === 'dark' ? 'â˜€' : 'â˜¾'}
            <span>
              {theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
            </span>
          </button>
        </div>

        <div className="login-content">

          <div className="login-heading">
            <span className="welcome-label">
              ACCESO AL SISTEMA
            </span>

            <h2>Bienvenido</h2>

            <p>
              Ingresa tus credenciales para acceder a tu cuenta.
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>

            <div className="form-group">
              <label htmlFor="email">Correo electrÃ³nico</label>

              <input
                id="email"
                type="email"
                name="email"
                placeholder="nombre@empresa.com"
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">ContraseÃ±a</label>

              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Ingresa tu contraseÃ±a"
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? 'Verificando...' : 'Iniciar sesiÃ³n'}
              {!loading && <span>â†’</span>}
            </button>

            {error && (
              <p className="login-notice login-error" role="alert">
                {error}
              </p>
            )}

            {notice && (
              <p className="login-notice login-success" role="status">
                {notice}
              </p>
            )}

          </form>

          <p className="login-security">
            <span>â—</span>
            Acceso protegido mediante autenticaciÃ³n segura.
          </p>

        </div>

        <div className="login-footer">
          Â© 2026 Inventory Manager. Todos los derechos reservados.
        </div>

      </div>
    </section>
  )
}

export default Login

