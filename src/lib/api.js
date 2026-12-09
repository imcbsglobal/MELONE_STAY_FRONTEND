const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || ''
const GOOGLE_API_BASE_URL = import.meta.env.VITE_GOOGLE_API_BASE_URL?.replace(/\/+$/, '') || ''

export const GOOGLE_IDENTITY_SCRIPT_URL = import.meta.env.VITE_GOOGLE_IDENTITY_SCRIPT_URL || ''

function normalizePath(path) {
  if (typeof path !== 'string') {
    throw new TypeError('URL path must be a string.')
  }
  return path.startsWith('/') ? path : `/${path}`
}

export function apiUrl(path) {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured.')
  }
  const normalizedPath = normalizePath(path)
  if (normalizedPath === API_BASE_URL || normalizedPath.startsWith(`${API_BASE_URL}/`)) {
    return normalizedPath
  }
  return `${API_BASE_URL}${normalizedPath}`
}

export function googleApiUrl(path) {
  if (!GOOGLE_API_BASE_URL) {
    throw new Error('VITE_GOOGLE_API_BASE_URL is not configured.')
  }
  return new URL(normalizePath(path), `${GOOGLE_API_BASE_URL}/`).toString()
}

function redirectToLogin() {
  const loginPath = localStorage.getItem('ms_role') === 'superuser'
    || localStorage.getItem('ms_superuser') === '1'
    ? '/login/suser'
    : '/login'

  // Clear all auth data
  localStorage.removeItem('ms_token')
  localStorage.removeItem('ms_role')
  localStorage.removeItem('ms_admin')
  localStorage.removeItem('ms_superuser')

  if (window.location.pathname !== loginPath) {
    window.history.replaceState({}, '', loginPath)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
}

export function apiFetch(input, init = {}) {
  const headers = new Headers(init.headers || {})
  const token = localStorage.getItem('ms_token')
  if (!token) {
    redirectToLogin()
    return Promise.reject(new Error('Your session has expired. Please sign in again.'))
  }

  headers.set('Authorization', `Bearer ${token}`)
  return fetch(apiUrl(input), { ...init, headers }).then(response => {
    if (response.status === 401 || response.status === 403) {
      // 401 = invalid/expired token, 403 = wrong role/insufficient permissions
      redirectToLogin()
    }
    return response
  })
}

export async function readApiJson(response) {
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error(`The API returned an unexpected response (${response.status}). Check the backend server and migrations.`)
  }
  try {
    return await response.json()
  } catch {
    throw new Error('The API returned invalid JSON. Check the backend server logs.')
  }
}
