/**
 * AuthContext — provides authentication state and helpers app-wide.
 */
import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('mg_token'))
  const [loading, setLoading] = useState(true)

  // Sync token changes to axios headers + localStorage
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      localStorage.setItem('mg_token', token)
    } else {
      delete api.defaults.headers.common['Authorization']
      localStorage.removeItem('mg_token')
    }
    setLoading(false)
  }, [token])

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password })
    const newToken = res.data.access_token
    localStorage.setItem('mg_token', newToken)
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    setToken(newToken)
    setUser({ id: res.data.user_id, username: res.data.username })
    return res.data
  }

  async function register(email, username, password) {
    const res = await api.post('/auth/register', { email, username, password })
    return res.data
  }

  function logout() {
    localStorage.removeItem('mg_token')
    delete api.defaults.headers.common['Authorization']
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
