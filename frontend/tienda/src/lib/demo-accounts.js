// Identidades ficticias de la demo visual; no son cuentas del backend real.
const ACCOUNTS = Object.freeze([
  Object.freeze({ role: 'CLIENTE', label: 'Cliente', email: 'cliente@huerto.test', contrasena: 'HuertoDemo123' }),
  Object.freeze({ role: 'VENDEDOR', label: 'Vendedor', email: 'vendedor@huerto.test', contrasena: 'HuertoDemo123' }),
  Object.freeze({ role: 'ADMINISTRADOR', label: 'Administrador', email: 'admin@huerto.test', contrasena: 'HuertoDemo123' }),
])

export function demoAccounts(mode) {
  return mode === 'demo' ? ACCOUNTS : []
}
