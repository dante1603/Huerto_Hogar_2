import { spawn, spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

async function waitFor(read, deadline, message) {
  while (Date.now() < deadline) {
    const value = await read()
    if (value) return value
    await delay(150)
  }
  throw new Error(message())
}

function cdp(socket, method, params, signal) {
  return new Promise((resolve, reject) => {
    function cleanup() {
      socket.removeEventListener('message', onMessage)
      signal.removeEventListener('abort', onAbort)
    }
    function onAbort() {
      cleanup()
      reject(signal.reason)
    }
    function onMessage({ data }) {
      const response = JSON.parse(data)
      if (response.id !== 1) return
      cleanup()
      if (response.error || response.result?.exceptionDetails) {
        reject(new Error(JSON.stringify(response.error ?? response.result.exceptionDetails)))
      } else {
        resolve(response.result)
      }
    }
    signal.throwIfAborted()
    signal.addEventListener('abort', onAbort, { once: true })
    socket.addEventListener('message', onMessage)
    socket.send(JSON.stringify({
      id: 1, method, params,
    }))
  })
}

async function evaluate(socket, expression, signal) {
  const response=await cdp(socket,'Runtime.evaluate',{expression,returnByValue:true},signal)
  return response.result.value
}

const mode = process.argv.includes('--demo') ? 'demo' : 'development'
const mobile = process.argv.includes('--mobile')
const port = 5198
const url = `http://127.0.0.1:${port}/qa/frontend-dom.html`
const candidates = [process.env.CHROME_BIN, 'google-chrome', 'chromium', 'chromium-browser'].filter(Boolean)
const chrome = candidates.find(bin => spawnSync(bin, ['--version'], { encoding: 'utf8' }).status === 0)
if (!chrome) throw new Error('Instala Chrome/Chromium o define CHROME_BIN.')

const profile = await mkdtemp(join(tmpdir(), 'hh-dom-'))
const vite = spawn(process.execPath, [
  'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--mode', mode,
], { stdio: ['ignore', 'pipe', 'pipe'] })
let viteLogs = ''
vite.stdout.on('data', chunk => { viteLogs += chunk })
vite.stderr.on('data', chunk => { viteLogs += chunk })
let browser
let socket
let browserLogs = ''
try {
  await waitFor(async () => {
    if (vite.exitCode !== null) throw new Error('Vite terminó: ' + viteLogs)
    const response = await fetch(url, { signal: AbortSignal.timeout(1000) }).catch(() => null)
    await response?.body?.cancel()
    return response?.ok
  }, Date.now() + 15000, () => 'Vite no inició: ' + viteLogs)

  browser = spawn(chrome, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--user-data-dir=' + profile, '--remote-debugging-port=0', mobile ? 'about:blank' : url,
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  browser.stderr.on('data', chunk => { browserLogs += chunk })
  const deadline = Date.now() + 60000
  const signal = AbortSignal.timeout(60000)
  const debuggerUrl = await waitFor(async () => {
    if (browser.exitCode !== null) throw new Error('Chromium terminó: ' + browserLogs)
    const endpoint = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')
    const debugPort = endpoint.split('\n')[0]
    if (!debugPort) return
    const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`, {
      signal: AbortSignal.timeout(1000),
    }).catch(() => null)
    if (!response?.ok) return
    const pages = await response.json()
    return pages.find(page => page.type === 'page' && page.url === (mobile ? 'about:blank' : url))?.webSocketDebuggerUrl
  }, deadline, () => 'Chromium no abrió la página de pruebas: ' + browserLogs)
  socket = new WebSocket(debuggerUrl)
  await waitFor(() => {
    if (socket.readyState > WebSocket.OPEN) throw new Error('Conexión con Chromium cerrada')
    return socket.readyState === WebSocket.OPEN
  }, deadline, () => 'Chromium no abrió la conexión de depuración')

  if(mobile){
    // Apply exact CSS viewport before the test document loads.
    await cdp(socket,'Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false},signal)
    const navigation=await cdp(socket,'Page.navigate',{url},signal)
    if(navigation.errorText)throw new Error(navigation.errorText)
    await waitFor(async()=>{
      try{return await evaluate(socket,'location.href === '+JSON.stringify(url)+' && !!document.getElementById("result")',signal)}
      catch(error){if(signal.aborted)throw error;return false}
    },deadline,()=> 'No cargó el documento de pruebas móvil')
    const width=await evaluate(socket,'window.innerWidth',signal)
    if(width!==390)throw new Error('Viewport móvil incorrecto: '+width)
    console.log('Viewport móvil efectivo: '+width+' CSS px')
  }
  const result = await waitFor(async () => {
    const state = await evaluate(socket, `(() => {
      const result = document.getElementById('result')
      return result && { status: result.dataset.status, text: result.textContent }
    })()`, signal)
    return state && state.status !== 'running' && state
  }, deadline, () => 'Las pruebas DOM no terminaron: ' + browserLogs)
  console.log(result.text)
  if (result.status !== 'pass') throw new Error('Pruebas DOM no aprobadas.')
} finally {
  socket?.close()
  browser?.kill()
  vite.kill()
  await rm(profile, { recursive: true, force: true }).catch(() => {})
}
