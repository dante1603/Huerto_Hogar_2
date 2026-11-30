import test from 'node:test'
import assert from 'node:assert/strict'
import {quoteCart,quoteSignature,sameQuote} from './checkout.js'
const cart=[{id:1,nombre:'Manzanas',precio:1200,cantidad:2}]
test('cotiza con precio vigente y detecta cambios',()=>{
  const q=quoteCart(cart,[{id:1,precio:1300,stock:2,unidad:'kg'}])
  assert.equal(q.total,2600);assert.equal(q.changed,true);assert.equal(q.valid,true)
  assert.equal(q.lines[0].unit,'kg')
  assert.notEqual(quoteSignature(q),quoteSignature(quoteCart(cart,[{id:1,precio:1200,stock:2}])))
})
test('producto ausente o agotado no autoriza compra',()=>{
  assert.equal(quoteCart(cart,[]).valid,false)
  assert.equal(quoteCart(cart,[{id:1,precio:1200,stock:1}]).valid,false)
})

test('una consulta nueva con cambio de precio, unidad o stock requiere revisar',()=>{
 const base=quoteCart(cart,[{id:1,precio:1200,stock:4,unidad:'kg'}])
 assert.equal(sameQuote(base,quoteCart(cart,[{id:1,precio:1200,stock:3,unidad:'kg'}])),true)
 for(const product of [{id:1,precio:1300,stock:4,unidad:'kg'},{id:1,precio:1200,stock:4,unidad:'bolsa'},{id:1,precio:1200,stock:1,unidad:'kg'},{id:1,precio:null,stock:4,unidad:'kg'}]) assert.equal(sameQuote(base,quoteCart(cart,[product])),false)
})
