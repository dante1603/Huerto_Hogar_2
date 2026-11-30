import test from 'node:test'
import assert from 'node:assert/strict'
import {formatCLP} from './money.js'
test('CLP distingue cero de datos inválidos',()=>{
  assert.equal(formatCLP(0),'$0')
  assert.equal(formatCLP(1200),'$1.200')
  for(const value of [null,undefined,'',NaN,Infinity,-1,1.5,'bad'])assert.equal(formatCLP(value),'—')
})
