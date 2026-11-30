import test from 'node:test'
import assert from 'node:assert/strict'
import { clearOrderAttempt, prepareOrderAttempt, readOrderAttempt, definitiveOrderRejection } from './order.js'

function storage() {
  const map = new Map()
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k,v) => map.set(k,v),
    removeItem: k => map.delete(k),
  }
}
const cart = [{id:9,cantidad:2},{id:3,cantidad:1}]
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12,'0')
test('recupera exactamente el intento tras recarga aunque carrito y dirección cambien', () => {
  const state=storage()
  const a=prepareOrderAttempt(state,7,cart,'Santiago',()=>id(1))
  const b=prepareOrderAttempt(state,7,[],'',()=>id(2))
  assert.deepEqual(a,b)
  assert.deepEqual(b.productos.map(p=>p.productoId),[3,9])
  assert.equal(b.direccionEntrega,'Santiago')
})
test('intentos aislados por usuario, sin borrar el de otra cuenta', () => {
  const state=storage()
  const a=prepareOrderAttempt(state,7,cart,'Santiago',()=>id(1))
  const b=prepareOrderAttempt(state,8,cart,'La Florida',()=>id(2))
  clearOrderAttempt(state,7,b.id)
  assert.equal(readOrderAttempt(state,7).id,a.id)
  clearOrderAttempt(state,7,a.id)
  assert.equal(readOrderAttempt(state,7),null)
  assert.equal(readOrderAttempt(state,8).id,b.id)
  assert.equal(prepareOrderAttempt(state,7,cart,'Puente Alto',()=>id(3)).id,id(3))
})
test('datos corruptos no generan una clave nueva', () => {
  const state=storage()
  state.setItem('huertohogar-v4-intento-pedido-v2:7','{')
  assert.throws(()=>prepareOrderAttempt(state,7,cart,'Santiago',()=>id(1)))
})
test('errores ambiguos conservan intento y rechazo definitivo permite corregirlo', () => {
  for(const status of [0,401,403,500,502,503,504]) assert.equal(definitiveOrderRejection(status),false)
  for(const status of [400,404,409]) assert.equal(definitiveOrderRejection(status),true)
})

test('no persiste solicitudes nuevas inválidas',()=>{
 const state=storage()
 for(const [items,address] of [[[],'Santiago'],[cart,' '],[[{id:1,cantidad:1000}],'Santiago'],[[{id:1,cantidad:1},{id:1,cantidad:1}],'Santiago']])assert.throws(()=>prepareOrderAttempt(state,7,items,address,()=>id(1)))
 assert.equal(readOrderAttempt(state,7),null)
})
