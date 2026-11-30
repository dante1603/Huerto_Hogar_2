import assert from 'node:assert/strict'
const { chromium } = await import(process.env.HH_PLAYWRIGHT)

const base = 'http://127.0.0.1:5173'
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
const shots = process.env.HH_SCREENSHOTS || '.'
const password = process.env.HH_UI_PASSWORD
const suffix = process.env.HH_UI_RUN
assert.ok(password && suffix, 'Se requieren fixtures de laboratorio')
function rut(number) {
  let factor = 2
  let sum = 0
  for (const digit of String(number).split('').reverse()) {
    sum += Number(digit) * factor
    factor = factor === 7 ? 2 : factor + 1
  }
  const digit = 11 - sum % 11
  return `${number}-${digit === 11 ? '0' : digit === 10 ? 'K' : digit}`
}
const email = role => `${role}.${suffix}@huertohogar.test`
const h = (page, name) => page.getByRole('heading', { name }).first()
const button = (page, name) => page.getByRole('button', { name, exact: true })
const visit = (page, path) => page.goto(base + path)
async function login(page, role) {
  await visit(page, '/acceso')
  await page.getByLabel('Correo electrónico').fill(email(role))
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await button(page, 'Ingresar').click()
}
function safeMessage(error) {
  return String(error.message).replaceAll(password, '[redacted]')
}
async function newPage(options) {
  const page = await browser.newPage(options)
  await page.addInitScript(() => { if (location.origin === 'http://127.0.0.1:5173' && !localStorage.getItem('huertohogar.preferences.v1')) localStorage.setItem('huertohogar.preferences.v1', JSON.stringify({theme:'system',textSize:100,reducedMotion:true})) })
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => errors.push(safeMessage(error)))
  return page
}
async function layout(page, viewport, scheme, path, label) {
  await page.setViewportSize({ width: viewport, height: 850 })
  await page.emulateMedia({ colorScheme: scheme })
  await visit(page, path)
  await h(page, label).waitFor()
  await page.waitForFunction(expected => getComputedStyle(document.documentElement).colorScheme === expected, scheme)
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Desborde: ${viewport} ${scheme} ${path}`)
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), scheme)
}
try {
  const page = await newPage({ viewport: { width: 1280, height: 900 } })
  for (const width of [320, 360, 390, 768, 1280, 1440]) {
    for (const scheme of ['light', 'dark']) {
      await layout(page, width, scheme, '/productos', 'Todos los productos')
      await page.getByRole('link', { name: 'Ver detalle de Manzanas Fuji' }).waitFor()
      assert.equal(await page.locator('.market-card').count(), 7, 'Solo siete productos oficiales en capturas')
      await page.locator('img').evaluateAll(async images => {
        for (const img of images) img.loading = 'eager'
        await Promise.all(images.map(img => img.decode()))
      })
      assert.equal(await page.getByText('Sin imagen', {exact:true}).count(),0)
      await page.evaluate(() => { document.activeElement?.blur(); window.getSelection()?.removeAllRanges(); window.scrollTo(0,0) })
      if (width === 360 || width === 1280) {
        await page.screenshot({ path: `${shots}/catalogo-${width}-${scheme}.png`, fullPage: width === 360 })
      }
      console.log(`PASS catálogo ${width}px ${scheme}`)
    }
  }
  const registration = await newPage({ viewport: { width: 360, height: 850 }, colorScheme: 'dark' })
  await visit(registration, '/acceso')
  await button(registration, 'Crear cuenta').click()
  for (const [label, value] of Object.entries({
    'Nombre completo': 'Cliente UI laboratorio', RUT: rut(24000000 + parseInt(suffix, 16) % 500000),
    Dirección: 'Dirección sintética', 'Correo electrónico': email('registro'), Contraseña: password,
  })) await registration.getByLabel(label, { exact: true }).fill(value)
  const created = registration.waitForResponse(response =>
    response.url().endsWith('/api/v1/usuarios') && response.request().method() === 'POST')
  await button(registration, 'Crear cuenta').click()
  const createdResponse = await created
  assert.equal(createdResponse.status(), 201)
  assert.equal((await createdResponse.json()).rolUsuario, 'CLIENTE')
  await registration.getByText('Cuenta creada. Ya puedes iniciar sesión.').waitFor()
  console.log('PASS registro público móvil: 201 y rol CLIENTE')

  await page.emulateMedia({ colorScheme: 'light' })
  await visit(page, '/')
  await page.getByRole('searchbox', { name: 'Buscar productos' }).fill('Manzanas')
  await page.getByRole('searchbox', { name: 'Buscar productos' }).press('Enter')
  await page.getByRole('link', { name: 'Ver detalle de Manzanas Fuji' }).click()
  await h(page, 'Manzanas Fuji').waitFor()
  await visit(page, '/productos')
  await button(page, 'Añadir Manzanas Fuji al carrito').click()
  await page.getByRole('link', { name: 'Carrito, 1 unidades' }).click()
  await h(page, 'Manzanas Fuji').waitFor()
  await page.reload()
  await h(page, 'Manzanas Fuji').waitFor()
  await page.getByRole('link', { name: 'Continuar con mi cuenta' }).click()
  await page.getByLabel('Correo electrónico').fill(email('cliente'))
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await button(page, 'Ingresar').click()
  await page.getByLabel('Dirección de entrega').fill('Dirección sintética de laboratorio')
  await button(page, 'Confirmar pedido').click()
  await h(page, /Pedido #\d+ confirmado/).waitFor()
  await page.getByRole('link', { name: 'Ver pedido', exact: true }).click()
  await page.waitForURL('**/pedidos/*')
  const orderPath = new URL(page.url()).pathname
  await button(page, 'Obtener comprobante').click()
  const invoice = await h(page, /Boleta #\d+/).textContent()
  await page.getByText('Manzanas Fuji × 1', { exact: false }).last().waitFor()
  await page.reload()
  await button(page, 'Obtener comprobante').click()
  assert.equal(await h(page, /Boleta #\d+/).textContent(), invoice)
  await page.screenshot({ path: `${shots}/boleta-laboratorio.png` })
  await visit(page, '/pedidos')
  await page.locator(`a[href="${orderPath}"]`).waitFor()
  await visit(page, '/administracion/usuarios')
  await h(page, 'Acceso restringido').waitFor()
  await visit(page, '/acceso')
  await button(page, 'Cerrar sesión').click()
  await page.reload()
  await h(page, 'Iniciar sesión').waitFor()
  console.log('PASS cliente: búsqueda, detalle, carrito de invitado, login, pedido, boleta, recarga, guarda y logout')

  const seller = await newPage({ viewport: { width: 360, height: 850 }, colorScheme: 'dark' })
  await login(seller, 'vendedor')
  await seller.waitForURL('**/gestion')
  await button(seller, 'Abrir menú').click()
  await seller.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Inventario' }).click()
  await seller.getByText('Manzanas Fuji', { exact: true }).first().waitFor()
  await seller.screenshot({ path: `${shots}/inventario-vendedor-360-dark.png` })
  await visit(seller, '/pedidos')
  await seller.locator(`a[href="${orderPath}"]`).waitFor()
  for (const path of ['/carrito', '/administracion', '/administracion/usuarios']) {
    await visit(seller, path)
    await h(seller, 'Acceso restringido').waitFor()
  }
  console.log('PASS vendedor: login, menú móvil, inventario, pedidos y guardas')

  const admin = await newPage({ viewport: { width: 1280, height: 900 } })
  await login(admin, 'admin')
  await admin.waitForURL('**/gestion')
  await visit(admin, '/administracion')
  await button(admin, 'Nuevo producto').click()
  for (const [label, value] of Object.entries({ SKU: 'UI-LAB-' + suffix, Nombre: 'Producto UI laboratorio', 'Precio (CLP)': '1500', Existencias: '10', 'Unidad de venta': 'kg', 'Stock crítico': '2', Origen: 'Laboratorio' })) {
    await admin.getByLabel(label, { exact: true }).fill(value)
  }
  await button(admin, 'Crear producto').click()
  const product = admin.locator('article, tr, li').filter({ hasText: 'Producto UI laboratorio' }).filter({ has: button(admin, 'Editar') }).last()
  await product.getByRole('button', { name: 'Editar', exact: true }).click()
  await admin.getByLabel('Existencias', { exact: true }).fill('11')
  await button(admin, 'Guardar cambios').click()
  await button(admin, 'Nuevo producto').waitFor()
  await admin.reload()
  await product.getByText(/11/).first().waitFor()
  admin.once('dialog', dialog => dialog.accept())
  await product.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await product.waitFor({ state: 'hidden' })
  await visit(admin, '/administracion/usuarios')
  await h(admin, 'Usuarios registrados').waitFor()
  await admin.getByText(email('vendedor'), { exact: true }).waitFor()
  await button(admin, 'Nuevo usuario').click()
  for (const [label, value] of Object.entries({
    Nombre: 'Usuario UI laboratorio', RUT: rut(23000000 + parseInt(suffix, 16) % 500000),
    Correo: email('crud'), Dirección: 'Dirección sintética', 'Contraseña inicial': password,
  })) await admin.getByLabel(label, { exact: true }).fill(value)
  await admin.locator('form select').selectOption('VENDEDOR')
  await button(admin, 'Crear usuario').click()
  const user = admin.locator('article').filter({ hasText: email('crud') })
  await user.getByRole('button', { name: 'Editar', exact: true }).click()
  await admin.getByLabel('Nombre', { exact: true }).fill('Usuario UI actualizado')
  await button(admin, 'Guardar cambios').click()
  await user.getByText('Usuario UI actualizado').waitFor()
  admin.once('dialog', dialog => dialog.accept())
  await user.getByRole('button', { name: 'Desactivar', exact: true }).click()
  await user.getByText('Vendedor · Inactiva').waitFor()
  const deactivated = await newPage()
  const denied = deactivated.waitForResponse(response =>
    response.url().endsWith('/api/v1/auth/login') && response.request().method() === 'POST')
  await login(deactivated, 'crud')
  assert.equal((await denied).status(), 401)
  await admin.screenshot({ path: `${shots}/administracion-1280.png` })
  console.log('PASS administrador: login, alta/edición/baja de producto, persistencia, CRUD y login denegado tras baja de usuario')
  assert.deepEqual(errors, [])
  console.log('PASS Chromium: recorridos y layouts, sin excepciones JavaScript')
} catch (error) {
  console.error(safeMessage(error))
  process.exitCode = 1
} finally {
  await browser.close()
}
