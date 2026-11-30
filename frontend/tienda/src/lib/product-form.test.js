import test from 'node:test'
import assert from 'node:assert/strict'
import {EMPTY_PRODUCT,productDraft,productPayload} from './product-form.js'
const draft={...EMPTY_PRODUCT,sku:' FR001 ',nombre:' Manzanas ',origen:'Maule',precio:'1200',stock:'150'}
test('normaliza datos según DTO y conserva cero válido',()=>{
 const p=productPayload(draft);assert.equal(p.sku,'FR001');assert.equal(p.precio,1200);assert.equal(p.stockCritico,0)
 assert.equal(productDraft(p).precio,'1200')
})
test('no convierte vacío en cero ni acepta límites fuera de Java/CLP',()=>{
 for(const invalid of [{precio:''},{precio:'1.5'},{precio:'1000000000000'},{stock:'2147483648'},{stockCritico:'-1'},{nombre:' '},{sku:'a'}])assert.throws(()=>productPayload({...draft,...invalid}))
})
