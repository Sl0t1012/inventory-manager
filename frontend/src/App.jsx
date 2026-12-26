
import { useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Movements from './pages/Movements'
import Reports from './pages/Reports'
import Catalogs from './pages/Catalogs'
import Users from './pages/Users'
import Profile from './pages/Profile'

import MainLayout from './layouts/MainLayout'

import './App.css'

function App() {
  const [theme, setTheme] = useState('dark')

  const toggleTheme = () => {
    setTheme((currentTheme) =>
      currentTheme === 'dark' ? 'light' : 'dark'
    )
  }

  return (
    <AuthProvider>
      <BrowserRouter>
        <main className={`app-shell ${theme}`}>
          <Routes>

            {/* INICIO DE SESIÓN */}
            <Route
              path="/login"
              element={
                <Login
                  theme={theme}
                  toggleTheme={toggleTheme}
                />
              }
            />

            {/* RUTAS PROTEGIDAS */}
            <Route element={<ProtectedRoute />}>
              <Route
                element={
                  <MainLayout
                    theme={theme}
                    toggleTheme={toggleTheme}
                  />
                }
              >

                {/* DASHBOARD */}
                <Route
                  path="/dashboard"
                  element={<Dashboard />}
                />

                {/* PRODUCTOS */}
                <Route
                  path="/products"
                  element={<Products />}
                />

                {/* MOVIMIENTOS */}
                <Route
                  path="/movements"
                  element={<Movements />}
                />

                {/* REPORTES */}
                <Route
                  path="/reports"
                  element={<Reports />}
                />

                {/* MI PERFIL */}
                <Route
                  path="/profile"
                  element={<Profile />}
                />

                {/* RUTAS SOLO ADMINISTRADORES */}
                <Route element={<AdminRoute />}>
                  {/* CATEGORÍAS Y PROVEEDORES */}
                  <Route
                    path="/catalogs"
                    element={<Catalogs />}
                  />

                  {/* USUARIOS Y SEGURIDAD */}
                  <Route
                    path="/users"
                    element={<Users />}
                  />
                </Route>

              </Route>
            </Route>

            {/* REDIRECCIONES */}
            <Route
              path="/"
              element={<Navigate to="/dashboard" replace />}
            />

            <Route
              path="*"
              element={<Navigate to="/dashboard" replace />}
            />

          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
