const API_URL = import.meta.env.VITE_API_URL ?? '/api/v1'

export class ApiError extends Error {
  status: number
  details: unknown

  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

function extractErrorMessage(body: unknown): string | undefined {
  if (typeof body === 'string' && body.trim()) return body
  if (Array.isArray(body)) {
    const first = body.find((item) => typeof item === 'string')
    if (typeof first === 'string') return first
    return undefined
  }
  if (typeof body === 'object' && body !== null) {
    const record = body as Record<string, unknown>
    if (typeof record.detail === 'string') return record.detail
    if (Array.isArray(record.detail)) {
      const first = record.detail.find((item) => typeof item === 'string')
      if (typeof first === 'string') return first
    }
    const firstError = Object.values(record).flat()[0]
    if (typeof firstError === 'string') return firstError
  }
  return undefined
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

async function ensureCsrfCookie(): Promise<void> {
  if (readCookie('csrftoken')) return
  await fetch(`${API_URL}/auth/csrf/`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData
  if (init.body && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const isSafeMethod = ['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method)
  if (!isSafeMethod) {
    await ensureCsrfCookie()
    const token = readCookie('csrftoken')
    if (token) headers.set('X-CSRFToken', token)
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  })

  if (!response.ok) {
    let body: unknown
    try {
      body = await response.json()
    } catch {
      body = undefined
    }
    const message =
      extractErrorMessage(body) || `Error ${response.status}: ${response.statusText}`
    throw new ApiError(response.status, message, body)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export interface HealthStatus {
  status: string
  service: string
  time: string
}

export function getHealth() {
  return apiFetch<HealthStatus>('/health/')
}

// --- Autenticación -----------------------------------------------------------

export type UserType = 'admin' | 'cliente'

export interface User {
  id: number
  email: string
  nombre: string
  tipo: UserType
  is_active: boolean
  is_superuser: boolean
  is_staff: boolean
  date_joined: string
  last_login: string | null
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export function login(email: string, password: string) {
  return apiFetch<User>('/auth/login/', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function logout() {
  return apiFetch<void>('/auth/logout/', { method: 'POST' })
}

export function getMe() {
  return apiFetch<User>('/auth/me/')
}

export function requestPasswordReset(email: string) {
  return apiFetch<{ detail: string }>('/auth/password-reset/', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function confirmPasswordReset(input: { uid: string; token: string; password: string }) {
  return apiFetch<{ detail: string }>('/auth/password-reset/confirm/', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// --- Usuarios ----------------------------------------------------------------

export interface UserPayload {
  email: string
  nombre: string
  tipo?: UserType
  password?: string
  is_active?: boolean
}

export interface ListUsersParams {
  page?: number
  search?: string
  isActive?: boolean
  tipo?: UserType
}

export function listUsers({ page = 1, search, isActive, tipo }: ListUsersParams = {}) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  if (search) params.set('search', search)
  if (isActive !== undefined) params.set('is_active', isActive ? 'true' : 'false')
  if (tipo) params.set('tipo', tipo)

  return apiFetch<Paginated<User>>(`/users/?${params.toString()}`)
}

export function createUser(payload: UserPayload) {
  return apiFetch<User>('/users/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateUser(id: number, payload: Partial<UserPayload>) {
  return apiFetch<User>(`/users/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function requestUserPasswordReset(id: number) {
  return apiFetch<{ detail: string }>(`/users/${id}/reset-password/`, {
    method: 'POST',
  })
}

// --- Destinos ----------------------------------------------------------------

export interface Destination {
  id: number
  nombre: string
  provincia: string
  pais: string
  descripcion: string
  imagen: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DestinationPayload {
  nombre: string
  provincia: string
  pais?: string
  descripcion?: string
  imagen?: File | null
  is_active?: boolean
}

export interface ListDestinationsParams {
  page?: number
  search?: string
  isActive?: boolean
  provincia?: string
}

function toDestinationFormData(payload: Partial<DestinationPayload>): FormData {
  const form = new FormData()
  if (payload.nombre !== undefined) form.set('nombre', payload.nombre)
  if (payload.provincia !== undefined) form.set('provincia', payload.provincia)
  if (payload.pais !== undefined) form.set('pais', payload.pais)
  if (payload.descripcion !== undefined) form.set('descripcion', payload.descripcion)
  if (payload.is_active !== undefined) form.set('is_active', String(payload.is_active))
  if (payload.imagen) form.set('imagen', payload.imagen)
  return form
}

export function listDestinations({
  page = 1,
  search,
  isActive,
  provincia,
}: ListDestinationsParams = {}) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  if (search) params.set('search', search)
  if (isActive !== undefined) params.set('is_active', isActive ? 'true' : 'false')
  if (provincia) params.set('provincia', provincia)

  return apiFetch<Paginated<Destination>>(`/destinations/?${params.toString()}`)
}

export function createDestination(payload: DestinationPayload) {
  return apiFetch<Destination>('/destinations/', {
    method: 'POST',
    body: toDestinationFormData(payload),
  })
}

export function updateDestination(id: number, payload: Partial<DestinationPayload>) {
  return apiFetch<Destination>(`/destinations/${id}/`, {
    method: 'PATCH',
    body: toDestinationFormData(payload),
  })
}

export function deleteDestination(id: number) {
  return apiFetch<void>(`/destinations/${id}/`, { method: 'DELETE' })
}
