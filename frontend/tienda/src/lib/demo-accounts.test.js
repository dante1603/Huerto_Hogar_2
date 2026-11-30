import test from 'node:test'
import assert from 'node:assert/strict'
import { demoAccounts } from './demo-accounts.js'

test('las cuentas ficticias solo se ofrecen en modo demo explícito', () => {
  for (const mode of [undefined, '', 'production', 'development', 'test', 'DEMO']) {
    assert.deepEqual(demoAccounts(mode), [])
  }
})
test('el catálogo demo coincide con las tres identidades de prueba', () => {
  assert.deepEqual(demoAccounts('demo').map(({ role, email, contrasena }) => [role, email, contrasena]), [
    ['CLIENTE', 'cliente@huerto.test', 'HuertoDemo123'],
    ['VENDEDOR', 'vendedor@huerto.test', 'HuertoDemo123'],
    ['ADMINISTRADOR', 'admin@huerto.test', 'HuertoDemo123'],
  ])
})
