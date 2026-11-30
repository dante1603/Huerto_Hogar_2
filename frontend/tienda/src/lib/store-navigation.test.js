import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogPath,catalogFilters,detailPath} from './store-navigation.js'
test('búsqueda y categoría sobreviven a detalle y vuelta',()=>{
 const path=catalogPath('  plátano  ','Frutas Frescas')
 const search=path.slice('/productos'.length)
 assert.deepEqual(catalogFilters(search),{query:'plátano',category:'Frutas Frescas'})
 assert.equal(detailPath(3,search),'/productos/3'+search)
})
test('sin filtros no hay parámetros sobrantes y se descartan parámetros ajenos',()=>{
 assert.equal(catalogPath(' ','Todos'),'/productos')
 assert.equal(detailPath(3,'?extra=1'),'/productos/3')
})
