import test from 'node:test'
import assert from 'node:assert/strict'
import {homeCollections} from './catalog.js'
test('portada agrupa disponibilidad real sin duplicar productos ni inventar categorías',()=>{
 const input=[{id:1,categoria:'Verduras Orgánicas',stock:3},{id:2,categoria:'Frutas Frescas',stock:0},{id:3,categoria:'Frutas Frescas',stock:2},{id:4,categoria:'Otra',stock:1},{id:5,stock:1}]
 const groups=homeCollections(input)
 assert.deepEqual(groups.map(g=>g.category),['Frutas Frescas','Verduras Orgánicas','Otra',null])
 assert.deepEqual(groups.flatMap(g=>g.products.map(p=>p.id)),[3,1,4,5])
 assert.equal(input.length,5)
})
test('sin existencias no muestra colecciones ficticias',()=>{
 assert.deepEqual(homeCollections([{id:1,categoria:'Frutas Frescas',stock:0}]),[])
 assert.deepEqual(homeCollections([]),[])
})
