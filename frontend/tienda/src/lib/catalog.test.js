import test from 'node:test'
import assert from 'node:assert/strict'
import {CATEGORIES,filterProducts,productCategories} from './catalog.js'
const p={sku:'FR001',nombre:'Plátanos Cavendish',descripcion:'Fruta amarilla',categoria:'Frutas Frescas'}
test('búsqueda por nombre sin tildes, SKU y descripción',()=>{
  for(const q of ['platano',' FR001 ','amarilla'])assert.deepEqual(filterProducts([p],'Todos',q),[p])
  assert.deepEqual(filterProducts([p],'Verduras Orgánicas','platano'),[])
})
test('categorías estables al vaciar o recargar catálogo',()=>{
  assert.deepEqual(productCategories([]),['Todos',...CATEGORIES])
  assert.equal(productCategories([p]).length,5)
})
