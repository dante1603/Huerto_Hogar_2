import test from 'node:test'
import assert from 'node:assert/strict'
import {stockStatus,inventorySummary,filterInventory,filterUsers,filterOrders,orderDemand} from './operations.js'
const inventory=[{id:1,nombre:'Plátano',sku:'FR001',stock:0,stockCritico:5},{id:2,nombre:'Espinaca',stock:5,stockCritico:5},{id:3,nombre:'Miel',stock:6,stockCritico:5}]
test('stock sin duplicar agotados como críticos y umbral inclusivo',()=>{
 assert.deepEqual(inventorySummary(inventory),{total:3,agotado:1,critico:1})
 assert.equal(stockStatus(inventory[2]),'disponible')
 assert.deepEqual(filterInventory(inventory,'platano','agotado').map(x=>x.id),[1])
 assert.deepEqual(filterInventory(inventory,'miel','critico'),[])
})
test('usuarios: combina búsqueda, rol y estado',()=>{
 const users=[{idUsuario:1,nombreUsuario:'José',rolUsuario:'VENDEDOR',activo:true},{idUsuario:2,nombreUsuario:'José',rolUsuario:'CLIENTE',activo:false}]
 assert.deepEqual(filterUsers(users,'jose','VENDEDOR','activos').map(u=>u.idUsuario),[1])
 assert.deepEqual(filterUsers(users,'jose','VENDEDOR','inactivos'),[])
})
const orders=[{id:2,creadoEn:'2026-11-27T12:00:00Z',direccionEntrega:'Calle Norte',productos:[{productoId:1,nombreProducto:'Manzana',cantidad:2}]},{id:1,creadoEn:'2026-11-26T12:00:00Z',direccionEntrega:'Calle Sur',productos:[{productoId:1,nombreProducto:'Manzana',cantidad:3},{productoId:2,nombreProducto:'Miel',cantidad:1}]}]
test('pedidos: antigüedad, búsqueda y sin mutar original',()=>{
 assert.deepEqual(filterOrders(orders).map(o=>o.id),[1,2])
 assert.deepEqual(filterOrders(orders,'norte').map(o=>o.id),[2])
 assert.deepEqual(filterOrders(orders,'',false).map(o=>o.id),[2,1])
 assert.equal(orders[0].id,2)
})
test('demanda agrupada por producto sin combinar unidades heterogéneas',()=>{
 assert.deepEqual(orderDemand(orders),[{id:1,name:'Manzana',quantity:5},{id:2,name:'Miel',quantity:1}])
})
