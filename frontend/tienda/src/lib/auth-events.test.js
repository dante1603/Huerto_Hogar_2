import test from 'node:test'
import assert from 'node:assert/strict'
import {subscribeAuthFailure,notifyAuthFailure} from './auth-events.js'
test('notifica 401/403 con token, no errores de red ni login anónimo',()=>{
  const events=[]
  const off=subscribeAuthFailure(e=>events.push(e))
  notifyAuthFailure('a',401);notifyAuthFailure('b',403);notifyAuthFailure('',401);notifyAuthFailure('a',503)
  off();notifyAuthFailure('b',401)
  assert.deepEqual(events,[{token:'a',status:401},{token:'b',status:403}])
})
