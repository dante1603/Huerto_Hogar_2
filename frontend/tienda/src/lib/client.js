import { notifyAuthFailure } from './auth-events.js'

// El frontend y la API comparten origen: Vite en local y Nginx en AWS.
// El proxy conserva el prefijo de usuarios para no romper el contrato existente.
const apiBase = '/api/v1'
const usersBase = '/usuarios-api' + apiBase

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(url, options = {}, reportAuth = true) {
  let response
  const timeout=AbortSignal.timeout(15000)
  const signal=options.signal?AbortSignal.any([options.signal,timeout]):timeout
  try {
    response = await fetch(url, {
      ...options,
      signal,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    })
  } catch (err) {
    if (options.signal?.aborted) throw err
    if (timeout.aborted) throw new ApiError(0, 'El servidor tardó demasiado en responder. Reintenta la operación.')
    throw new ApiError(0, 'No se pudo conectar al servidor. Verifica que la API esté encendida.')
  }
  if (!response.ok) {
    const bearer = options.headers?.Authorization
    if (reportAuth && bearer?.startsWith('Bearer ')) notifyAuthFailure(bearer.slice(7), response.status)
    if (response.status === 401) throw new ApiError(401, 'Credenciales incorrectas o sesión vencida.')
    if (response.status === 409) throw new ApiError(409, 'Conflicto: stock insuficiente, clave reutilizada o datos duplicados. Actualiza antes de reintentar.')
    if (response.status === 403) throw new ApiError(403, 'Tu cuenta no tiene permiso para esta operación.')
    if (response.status === 400) throw new ApiError(400, 'Revisa los datos ingresados.')
    if (response.status === 404) throw new ApiError(404, 'El recurso no existe o fue eliminado.')
    if (response.status === 503) throw new ApiError(503, 'Servicio temporalmente no disponible.')
    throw new ApiError(response.status, 'La solicitud no pudo completarse. Código ' + response.status + '.')
  }
  if (response.status === 204) return null
  try { return await response.json() } catch { throw new ApiError(502, 'El servidor devolvió una respuesta inválida.') }
}

export async function fetchProductos({ signal } = {}) {
  const value = await request(apiBase + '/productos', { signal })
  if (!Array.isArray(value) || !value.every(p => p && Number.isSafeInteger(p.id) && p.id>0 && typeof p.nombre==='string' && typeof p.sku==='string' && Number.isInteger(p.stock) && p.stock>=0 && p.precio!==null && p.precio!=='' && Number.isSafeInteger(Number(p.precio)) && Number(p.precio)>=0)) throw new ApiError(502, 'La API respondió con un catálogo inválido.')
  return value
}

export function loginUsuario(email, contrasena) {
  return request(usersBase + '/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, contrasena }),
  })
}

export function registrarUsuario(data) {
  return request(usersBase + '/usuarios', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function crearPedido(data, token, idempotencyKey) {
  return request(apiBase + '/pedidos', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(data),
  })
}

export function consultarPedidos(token, rol) {
  const endpoint = rol === 'CLIENTE' ? '/mios' : '/pendientes'
  return request(apiBase + '/pedidos' + endpoint, {
    headers: { Authorization: 'Bearer ' + token },
  })
}

function adminHeaders(token) {
  return { Authorization: 'Bearer ' + token }
}

export function fetchProducto(id, { signal } = {}) {
  return request(apiBase + '/productos/' + encodeURIComponent(id), { signal })
}

export function crearProducto(producto, token) {
  return request(apiBase + '/productos', {
    method: 'POST', headers: adminHeaders(token), body: JSON.stringify(producto),
  })
}

export function actualizarProducto(id, producto, token) {
  return request(apiBase + '/productos/' + encodeURIComponent(id), {
    method: 'PUT', headers: adminHeaders(token), body: JSON.stringify(producto),
  })
}

export function eliminarProducto(id, token) {
  return request(apiBase + '/productos/' + encodeURIComponent(id), {
    method: 'DELETE', headers: adminHeaders(token),
  })
}

export function consultarPedido(id, token) {
  return request(apiBase + '/pedidos/' + encodeURIComponent(id), {
    headers: { Authorization: 'Bearer ' + token },
  })
}

export function emitirBoleta(pedidoId, token) {
  return request(apiBase + '/boletas', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token },
    body: JSON.stringify({ pedidoId: Number(pedidoId) }),
  })
}

export function consultarBoleta(id, token) {
  return request(apiBase + '/boletas/' + encodeURIComponent(id), {
    headers: { Authorization: 'Bearer ' + token },
  })
}

export function generarDetalleBoleta(boletaId, token) {
  return request(apiBase + '/detalles-boleta', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token },
    body: JSON.stringify({ boletaId: Number(boletaId) }),
  })
}

export function consultarDetalleBoleta(boletaId, token) {
  return request(apiBase + '/detalles-boleta/boleta/' + encodeURIComponent(boletaId), {
    headers: { Authorization: 'Bearer ' + token },
  })
}

export function renovarSesion(refreshToken) {
  return request(usersBase + '/auth/refresh', {
    method: 'POST', body: JSON.stringify({ refreshToken }),
  })
}

export function revocarSesion(refreshToken) {
  return request(usersBase + '/auth/logout', {
    method: 'POST', body: JSON.stringify({ refreshToken }),
  })
}

const adminUsersPath = usersBase + '/admin/usuarios'

export async function listarUsuarios(token, { signal } = {}) {
  const value = await request(adminUsersPath, { headers: adminHeaders(token), signal })
  if (!Array.isArray(value)) throw new ApiError(502, 'La API respondió con una lista inválida.')
  return value
}
export function consultarUsuarioAdmin(id, token) {
  return request(adminUsersPath + '/' + encodeURIComponent(id), { headers: adminHeaders(token) })
}
export function crearUsuarioAdmin(data, token) {
  return request(adminUsersPath, { method: 'POST', headers: adminHeaders(token), body: JSON.stringify(data) })
}
export function actualizarUsuarioAdmin(id, data, token) {
  return request(adminUsersPath + '/' + encodeURIComponent(id), { method: 'PUT', headers: adminHeaders(token), body: JSON.stringify(data) })
}
export function desactivarUsuarioAdmin(id, token) {
  return request(adminUsersPath + '/' + encodeURIComponent(id), { method: 'DELETE', headers: adminHeaders(token) })
}

export function verificarSesion(id, token) {
  return request(usersBase + '/usuarios/'+encodeURIComponent(id),{headers:adminHeaders(token)},false)
}
