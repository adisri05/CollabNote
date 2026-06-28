import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, setAuthToken } from '../api/client'

const AuthContext = createContext(null)
const storageKey = 'collabnote-token'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(storageKey))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(token))

  useEffect(() => {
    setAuthToken(token)
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }

    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem(storageKey)
        setToken(null)
      })
      .finally(() => setLoading(false))
  }, [token])

  async function authenticate(path, payload) {
    const { data } = await api.post(path, payload)
    localStorage.setItem(storageKey, data.token)
    setAuthToken(data.token)
    setToken(data.token)
    setUser(data.user)
  }

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login: (payload) => authenticate('/auth/login', payload),
      register: (payload) => authenticate('/auth/register', payload),
      logout: () => {
        localStorage.removeItem(storageKey)
        setAuthToken(null)
        setToken(null)
        setUser(null)
      },
    }),
    [token, user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
