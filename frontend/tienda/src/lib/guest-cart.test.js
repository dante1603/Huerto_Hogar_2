import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeGuestCart} from './guest-cart.js'
const item=(id,cantidad,precio=1200)=>({id,nombre:'Producto '+id,cantidad,precio})
test('conserva ambos carritos y precio base de la cuenta sin mutar entradas',()=>{
 const account=[item(1,2)]
 const guest=[item(1,3,1300),item(2,1)]
 const {merged,remaining}=mergeGuestCart(account,guest)
 assert.deepEqual(merged,[item(1,5),item(2,1)])
 assert.deepEqual(remaining,[])
 assert.equal(account[0].cantidad,2);assert.equal(guest[0].cantidad,3)
})
test('no pierde excedentes de cantidades o productos distintos',()=>{
 const account=Array.from({length:30},(_,i)=>item(i+1,i===0?998:1))
 const guest=[item(1,3),item(31,2)]
 const {merged,remaining}=mergeGuestCart(account,guest)
 assert.equal(merged.length,30);assert.equal(merged[0].cantidad,999)
 assert.deepEqual(remaining,[item(1,2),item(31,2)])
})
