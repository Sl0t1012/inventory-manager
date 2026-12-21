
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function MainLayout({ theme, toggleTheme }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const menuItems = [
    {
      label: 'Inicio',
      path: '/dashboard',
      icon: 'âŒ‚',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'Productos',
      path: '/products',
      icon: 'â–¦',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'Movimientos',
      path: '/movements',
      icon: 'â‡„',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'Reportes',
      path: '/reports',
      icon: 'â–¤',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'CategorÃ­as y proveedores',
      path: '/catalogs',
      icon: 'â–£',
      roles: ['ADMIN'],
    },
    {
      label: 'Usuarios y seguridad',
      path: '/users',
      icon: 'âš™',
      roles: ['ADMIN'],
    },
    {
      label: 'Mi perfil',
      path: '/profile',
      icon: 'â—‰',
      roles: ['ADMIN', 'USER'],
    },
  ]

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(user?.role)
  )

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <div className="main-layout">

      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>

        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <span>â–¦</span>
          </div>

          <div>
            <h2>Inventory Manager</h2>
            <span>GestiÃ³n de inventario</span>
          </div>
        </div>

        <div className="sidebar-section">
          <span className="sidebar-section-title">
            MENÃš PRINCIPAL
          </span>

          <nav className="sidebar-navigation">
            {visibleMenuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `navigation-link ${isActive ? 'active' : ''}`
                }
                onClick={closeMobileMenu}
              >
                <span className="navigation-icon">
                  {item.icon}
                </span>

                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>

            <div className="sidebar-user-info">
              <strong>{user?.name || 'Usuario'}</strong>
              <span>{user?.role || 'USER'}</span>
            </div>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
          >
            <span>â†ª</span>
            Cerrar sesiÃ³n
          </button>
        </div>

      </aside>

      {mobileMenuOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={closeMobileMenu}
          aria-label="Cerrar menÃº"
        />
      )}

      <div className="main-content">

        <header className="topbar">

          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Abrir menÃº"
          >
            â˜°
          </button>

          <div className="topbar-title">
            <span>Inventory Manager</span>
            <small>Panel de gestiÃ³n</small>
          </div>

          <div className="topbar-actions">

            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Cambiar tema"
            >
              {theme === 'dark' ? 'â˜€' : 'â˜¾'}
              <span>
                {theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
              </span>
            </button>

            <div className="topbar-user">
              <div className="user-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>

              <div>
                <strong>{user?.name || 'Usuario'}</strong>
                <span>{user?.role || 'USER'}</span>
              </div>
            </div>

          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>

        <nav className="mobile-bottom-nav">
          {visibleMenuItems
            .filter((item) =>
              ['/dashboard', '/products', '/movements'].includes(item.path)
            )
            .map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `mobile-nav-link ${isActive ? 'active' : ''}`
                }
              >
                <span>{item.icon}</span>
                <small>{item.label}</small>
              </NavLink>
            ))}

          <button
            type="button"
            className={`mobile-nav-link ${mobileMenuOpen ? 'active' : ''}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span>â˜°</span>
            <small>MÃ¡s</small>
          </button>
        </nav>

      </div>
    </div>
  )
}

export default MainLayout

