
import { useCallback, useEffect, useState } from 'react'
import authService from '../services/authService'
import { AUTH_UNAUTHORIZED_EVENT } from '../services/api'
import { AuthContext } from './authContextInstance'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    authService.getCurrentUser()
  )

  const updateUser = useCallback((nextUser) => {
    if (!nextUser) return

    localStorage.setItem('user', JSON.stringify(nextUser))
    setUser(nextUser)
  }, [])

  const login = async (email, password) => {
    const data = await authService.login(email, password)

    setUser(data.user)

    return data
  }

  const logout = () => {
    authService.logout()
    setUser(null)
  }

  // Si el backend invalida el token (vencimiento, cambio de rol,
  // usuario eliminado), se cierra la sesión local automáticamente.
  useEffect(() => {
    const handleUnauthorized = () => setUser(null)

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized)

    return () => {
      window.removeEventListener(
        AUTH_UNAUTHORIZED_EVENT,
        handleUnauthorized
      )
    }
  }, [])

  // Al cargar la aplicación se sincronizan los datos del usuario con
  // el backend. Así se reflejan cambios de nombre, correo o rol.
  useEffect(() => {
    if (!localStorage.getItem('token')) return

    let cancelled = false

    const refreshUser = async () => {
      try {
        const data = await authService.getMe()

        if (!cancelled && data.user) {
          updateUser(data.user)
        }
      } catch (error) {
        if (cancelled) return

        if (error.status === 401) {
          authService.logout()
          setUser(null)
        }
      }
    }

    refreshUser()

    return () => {
      cancelled = true
    }
  }, [updateUser])

  const isAuthenticated = Boolean(user)

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
