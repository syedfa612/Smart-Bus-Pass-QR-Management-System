import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

// Request: attach token from localStorage
api.interceptors.request.use(config => {
  const token = localStorage.getItem('smartbus_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response: handle 401 auto logout, extract error messages
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('smartbus_token')
      localStorage.removeItem('smartbus_user')
      window.location.href = '/login'
    }
    const msg = err.response?.data?.error || err.message || 'Network error'
    return Promise.reject(new Error(msg))
  }
)

export default api
