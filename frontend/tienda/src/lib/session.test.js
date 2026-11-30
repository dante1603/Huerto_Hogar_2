import test from 'node:test'
import assert from 'node:assert/strict'
import { clearSession, readSession, saveSession, matchesIdentity, hasRefresh } from './session.js'

function memoryStorage() {
  const values = new Map()
  return {
    getItem(key) { return values.get(key) ?? null },
    setItem(key, value) { values.set(key, value) },
    removeItem(key) { values.delete(key) },
    snapshot() { return new Map(values) },
  }
}

test('guarda sesión y recupera token/rol al recargar en la misma pestaña', () => {
  const storage = memoryStorage()
  const saved = saveSession({
    accessToken:'jwt-demostracion', idUsuario: 10, rolUsuario:'CLIENTE', expiresInSeconds:1800,
  }, storage)
  assert.equal(readSession(storage).accessToken, saved.accessToken)
  assert.equal(readSession(storage).rolUsuario, 'CLIENTE')
  assert.ok(saved.expiresAt > Date.now())
})

test('descarta sesión expirada y elimina sus datos', () => {
  const storage = memoryStorage()
  storage.setItem('huertohogar-v4-sesion-v1', JSON.stringify({
    accessToken:'vencido', idUsuario:7, expiresAt:Date.now()-1000, rolUsuario:'ADMINISTRADOR',
  }))
  assert.equal(readSession(storage), null)
  assert.equal(storage.snapshot().size, 0)
})

test('logout invalida sesión guardada', () => {
  const storage = memoryStorage()
  saveSession({
    accessToken:'jwt-demo', idUsuario:1, rolUsuario:'CLIENTE', expiresInSeconds:100,
  }, storage)
  clearSession(storage)
  assert.equal(readSession(storage), null)
})

test('storage corrupto no provoca sesión autenticada ni error sin recuperar', () => {
  const storage = memoryStorage()
  storage.setItem('huertohogar-v4-sesion-v1', '{esto no es JSON}')
  assert.equal(readSession(storage), null)
})


test('conserva refresh de un solo uso durante recarga aunque el access JWT haya expirado', () => {
  const storage = memoryStorage()
  const refresh = 'A'.repeat(43)
  storage.setItem('huertohogar-v4-sesion-v1', JSON.stringify({
    accessToken:'access-vencido', rolUsuario:'CLIENTE', idUsuario:7,
    expiresAt:Date.now()-2000, refreshToken:refresh, refreshExpiresAt:Date.now()+50000,
  }))
  const value = readSession(storage)
  assert.equal(value.refreshToken,refresh)
  assert.ok(value.expiresAt <= Date.now())
})

test('expira sesión cuando refresh y access también vencieron', () => {
  const storage = memoryStorage()
  storage.setItem('huertohogar-v4-sesion-v1', JSON.stringify({
    accessToken:'vencido', idUsuario:7, rolUsuario:'ADMINISTRADOR',
    expiresAt:Date.now()-2000, refreshToken:'Z'.repeat(43),
    refreshExpiresAt:Date.now()-1000,
  }))
  assert.equal(readSession(storage),null)
  assert.equal(storage.snapshot().size,0)
})

test('saveSession guarda tokens de renovacion y sus expiraciones sin secreto de firma', () => {
  const storage = memoryStorage()
  const issued = saveSession({
    accessToken:'acceso', idUsuario:4, rolUsuario:'VENDEDOR',
    expiresInSeconds:1800, refreshToken:'_'.repeat(43), refreshExpiresInSeconds:86400,
  }, storage)
  assert.equal(issued.refreshToken,'_'.repeat(43))
  assert.ok(issued.refreshExpiresAt > issued.expiresAt)
  assert.equal(readSession(storage).refreshToken,issued.refreshToken)
})

test('rechaza identidad incompleta o rol desconocido sin guardar',()=>{
 const storage=memoryStorage()
 const valid={accessToken:'jwt',idUsuario:7,rolUsuario:'CLIENTE',expiresInSeconds:1800}
 for(const patch of [{idUsuario:null},{rolUsuario:'FALSO'},{expiresInSeconds:NaN},{accessToken:''}])assert.throws(()=>saveSession({...valid,...patch},storage))
 assert.equal(storage.snapshot().size,0)
})
test('revalidar perfil distingue otro usuario o rol y refresh vencido',()=>{
 const s={idUsuario:7,rolUsuario:'CLIENTE',refreshToken:'x'.repeat(43),refreshExpiresAt:200}
 assert.equal(matchesIdentity(s,{idUsuario:7,rolUsuario:'CLIENTE'}),true)
 assert.equal(matchesIdentity(s,{idUsuario:8,rolUsuario:'CLIENTE'}),false)
 assert.equal(matchesIdentity(s,{idUsuario:7,rolUsuario:'VENDEDOR'}),false)
 assert.equal(hasRefresh(s,100),true);assert.equal(hasRefresh(s,200),false)
})
