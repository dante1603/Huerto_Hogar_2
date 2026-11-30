import { useCallback, useEffect, useMemo, useState } from 'react'
import { addToCart, cartKey, subtractPurchased, readCart, removeFromCart, setCartQuantity, totalCart, writeCart } from '../lib/cart.js'

export function useCarrito(onAdded, userId) {
  const [cart, setCart] = useState(() => {
    try{return readCart(window.localStorage, cartKey(userId))}catch{return []}
  })
  const [storageFailed,setStorageFailed]=useState(false)
  const retryStorage=useCallback(()=>{
    try{setStorageFailed(!writeCart(window.localStorage,cart,cartKey(userId)))}
    catch{setStorageFailed(true)}
  },[cart,userId])
  useEffect(()=>{retryStorage()},[retryStorage])

  const add = useCallback((product) => {
    if (!(Number(product.stock) > 0)) return
    const existing=cart.find(item=>item.id===product.id)
    if(existing?.cantidad>=Math.min(product.stock,999)){onAdded('Ya alcanzaste el stock disponible de este producto.');return}
    if(!existing&&cart.length>=30){onAdded('El carrito admite hasta 30 productos diferentes.');return}
    setCart(old=>addToCart(old,product))
    onAdded('Producto añadido al carrito')
  }, [cart,onAdded])

  const remove = useCallback((id) => setCart((old) => removeFromCart(old, id)), [])
  const changeQuantity = useCallback((id, cantidad, stock) => setCart(old => setCartQuantity(old, id, cantidad, stock)), [])
  const clear = useCallback(purchased => setCart(old => subtractPurchased(old,purchased)), [])
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.cantidad, 0), [cart])
  const total = useMemo(() => totalCart(cart), [cart])

  return { cart, add, remove, changeQuantity, clear, cartCount, total, storageFailed, retryStorage }
}
