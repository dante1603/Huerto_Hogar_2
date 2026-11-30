const PENDING_KEY = 'huertohogar-v4-intento-pedido-v2:'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const keyFor = userId => PENDING_KEY + String(userId)

export function readOrderAttempt(storage, userId) {
  if (!userId) return null
  const raw = storage.getItem(keyFor(userId))
  if (raw === null) return null
  // Corrupt recovery data must not silently create another purchase.
  const value = JSON.parse(raw)
  if (!value || !uuid.test(value.id) || String(value.userId) !== String(userId) ||
      typeof value.direccionEntrega !== 'string' || !value.direccionEntrega.trim() ||
      value.direccionEntrega.length > 240 || !Array.isArray(value.productos) ||
      value.productos.length < 1 || value.productos.length > 30 ||
      !value.productos.every(p => Number.isSafeInteger(p.productoId) && p.productoId > 0 &&
        Number.isInteger(p.cantidad) && p.cantidad >= 1 && p.cantidad <= 999) ||
      new Set(value.productos.map(p => p.productoId)).size !== value.productos.length) {
    throw new Error('No se puede recuperar el intento guardado. Consulta Mis pedidos antes de iniciar otra compra.')
  }
  return value
}

export function prepareOrderAttempt(storage, userId, cart, direccion, createId) {
  const previous = readOrderAttempt(storage, userId)
  if (previous) return previous
  const productos = cart.map(item => ({ productoId: item.id, cantidad: item.cantidad }))
    .sort((a, b) => a.productoId - b.productoId)
  const attempt = { id: createId(), userId, direccionEntrega: direccion.trim(), productos }
  if(!userId||!uuid.test(attempt.id)||!attempt.direccionEntrega||attempt.direccionEntrega.length>240||productos.length<1||productos.length>30||new Set(productos.map(p=>p.productoId)).size!==productos.length||!productos.every(p=>Number.isSafeInteger(p.productoId)&&p.productoId>0&&Number.isInteger(p.cantidad)&&p.cantidad>=1&&p.cantidad<=999)) throw new Error('Revisa la dirección y las cantidades del pedido.')
  storage.setItem(keyFor(userId), JSON.stringify(attempt))
  return attempt
}

export function clearOrderAttempt(storage, userId, attemptId) {
  const previous = readOrderAttempt(storage, userId)
  if (previous?.id === attemptId) storage.removeItem(keyFor(userId))
}

// El servidor devuelve el intento confirmado antes de volver a consultar stock.
// Un rechazo definitivo permite corregir la compra; red, 5xx y auth son ambiguos.
export function definitiveOrderRejection(status) {
  return [400, 404, 409].includes(status)
}
