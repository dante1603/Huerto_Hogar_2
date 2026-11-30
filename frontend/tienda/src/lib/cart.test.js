import test from 'node:test'
import assert from 'node:assert/strict'
import { addToCart, cartKey, subtractPurchased, readCart, removeFromCart, setCartQuantity, safeCart, totalCart, writeCart } from './cart.js'

const p = { id: 1, nombre: 'Manzanas Fuji', precio: 120, stock: 2, origen: 'Santiago' }

test('agrega y respeta límite de stock', () => {
  let cart = []
  for (let i = 0; i < 4; i += 1) cart = addToCart(cart, p)
  assert.equal(cart.length, 1)
  assert.equal(cart[0].cantidad, 2)
  assert.equal(totalCart(cart), 240)
})

test('no agrega productos agotados', () => {
  assert.deepEqual(addToCart([], { ...p, stock: 0 }), [])
})

test('elimina productos por id', () => {
  assert.deepEqual(removeFromCart(addToCart([], p), 1), [])
})

test('ignora almacenamiento corrupto sin romper la tienda', () => {
  const storage = { getItem: () => '{json malo' }
  assert.deepEqual(readCart(storage), [])
  assert.deepEqual(safeCart([{ id: -1, nombre: 'x', precio: 1, cantidad: 1 }]), [])
})

test('persiste y recupera un carrito válido', () => {
  let value = ''
  const storage = { getItem: () => value, setItem: (_key, next) => { value = next } }
  assert.equal(writeCart(storage, addToCart([], p)), true)
  assert.deepEqual(readCart(storage), addToCart([], p))
})

test('editar cantidades conserva el límite de stock y permite quitar con cero', () => {
  const initial=addToCart([],p)
  assert.equal(setCartQuantity(initial,1,4,2)[0].cantidad,2)
  assert.equal(setCartQuantity(initial,1,1,2)[0].cantidad,1)
  assert.deepEqual(setCartQuantity(initial,1,0,2),[])
})

test('carritos por cuenta separados y compra confirmada solo resta lo adquirido',()=>{
  const values=new Map();const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
  writeCart(storage,addToCart([],p),cartKey(7));writeCart(storage,[],cartKey(8))
  assert.equal(readCart(storage,cartKey(7)).length,1);assert.deepEqual(readCart(storage,cartKey(8)),[])
  const items=[{...p,cantidad:2},{id:2,nombre:'Miel',precio:5000,cantidad:1}]
  assert.deepEqual(subtractPurchased(items,[{productoId:1,cantidad:1}]).map(x=>[x.id,x.cantidad]),[[1,1],[2,1]])
})

test('añadir no reduce cantidad ni oculta cambio de precio',()=>{
 const original=addToCart(addToCart([],p),p)
 assert.deepEqual(addToCart(original,{...p,stock:1,precio:130}),original)
 assert.equal(addToCart(original,{...p,stock:3,precio:130})[0].precio,120)
})
