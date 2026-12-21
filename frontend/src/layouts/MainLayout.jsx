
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
      icon: '▦',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'Productos',
      path: '/products',
      icon: '▣',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'Movimientos',
      path: '/movements',
      icon: '⇄',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'Reportes',
      path: '/reports',
      icon: '▤',
      roles: ['ADMIN', 'USER'],
    },
    {
      label: 'Categorías y proveedores',
      path: '/catalogs',
      icon: '▥',
      roles: ['ADMIN'],
    },
    {
      label: 'Usuarios y seguridad',
      path: '/users',
      icon: '⚙',
      roles: ['ADMIN'],
    },
    {
      label: 'Mi perfil',
      path: '/profile',
      icon: '◉',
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
            <span>▣</span>
          </div>

          <div>
            <h2>Inventory Manager</h2>
            <span>Gestión de inventario</span>
          </div>
        </div>

        <div className="sidebar-section">
          <span className="sidebar-section-title">
            MENÚ PRINCIPAL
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
            <span>↪</span>
            Cerrar sesión
          </button>
        </div>

      </aside>

      {mobileMenuOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={closeMobileMenu}
          aria-label="Cerrar menú"
        />
      )}

      <div className="main-content">

        <header className="topbar">

          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Abrir menú"
          >
            ☰
          </button>

          <div className="topbar-title">
            <span>Inventory Manager</span>
            <small>Panel de gestión</small>
          </div>

          <div className="topbar-actions">

            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Cambiar tema"
            >
              {theme === 'dark' ? '☀' : '☾'}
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
            <span>☰</span>
            <small>Más</small>
          </button>
        </nav>

      </div>
    </div>
  )
}

export default MainLayout
