export const CART_KEY = 'huertohogar-v4-carrito-v1'

export function safeCart(input) {
  if (!Array.isArray(input)) return []
  return input.filter((p) =>
    p && Number.isSafeInteger(p.id) && p.id > 0 &&
    typeof p.nombre === 'string' &&
    p.precio !== null && p.precio !== '' && Number.isSafeInteger(Number(p.precio)) && Number(p.precio) >= 0 &&
    Number.isInteger(p.cantidad) && p.cantidad > 0
  ).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    precio: Number(p.precio),
    cantidad: Math.min(p.cantidad, 999),
    origen: typeof p.origen === 'string' ? p.origen : '',
  }))
}

export function cartKey(userId) { return userId ? CART_KEY + ':' + String(userId) : CART_KEY }

export function readCart(storage, key = CART_KEY) {
  try {
    const raw = storage.getItem(key)
    return raw ? safeCart(JSON.parse(raw)) : []
  } catch {
    return []
  }
}

export function writeCart(storage, items, key = CART_KEY) {
  try {
    storage.setItem(key, JSON.stringify(safeCart(items)))
    return true
  } catch {
    return false
  }
}

export function addToCart(items, producto) {
  const stock = producto.stock
  if (!Number.isSafeInteger(producto.id) || !Number.isInteger(stock) || stock < 1 || !Number.isSafeInteger(Number(producto.precio)) || producto.precio === null || producto.precio === '' || Number(producto.precio)<0) return items
  const current = safeCart(items)
  const found = current.find((p) => p.id === producto.id)
  if (found) {
    if (found.cantidad >= Math.min(stock,999)) return current
    return current.map((p) => p.id === producto.id
      ? { ...p, cantidad: Math.min(p.cantidad + 1, stock, 999) }
      : p)
  }
  if (current.length >= 30) return current
  return [...current, {
    id: producto.id,
    nombre: producto.nombre,
    precio: Number(producto.precio),
    cantidad: 1,
    origen: producto.origen,
  }]
}

export function setCartQuantity(items, id, cantidad, stock) {
  if (!Number.isInteger(cantidad) || cantidad < 0 || !Number.isInteger(stock) || stock < 0) return items
  if (cantidad === 0) return removeFromCart(items, id)
  return safeCart(items).map(p => p.id === id ? {...p, cantidad: Math.min(cantidad, stock, 999)} : p).filter(p => p.cantidad > 0)
}

export function removeFromCart(items, id) {
  return safeCart(items).filter((p) => p.id !== id)
}

export function subtractPurchased(items, purchased) {
  return safeCart(items).map(p => ({...p,cantidad:p.cantidad-(purchased.find(x=>x.productoId===p.id)?.cantidad||0)})).filter(p=>p.cantidad>0)
}

export function totalCart(items) {
  return safeCart(items).reduce((sum, p) => sum + p.precio * p.cantidad, 0)
}
