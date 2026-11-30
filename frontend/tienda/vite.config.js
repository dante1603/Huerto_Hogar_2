import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const cleanProxy = (target, rewrite) => ({
  target,
  changeOrigin: true,
  ...(rewrite ? { rewrite } : {}),
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.removeHeader('origin')
    })
  },
})

// Modo exclusivamente local: catálogo de solo lectura; sin proxies a servicios reales.
function catalogLab(){
  const script=fileURLToPath(new URL('../../infra/aws/seed_catalog_lab.py',import.meta.url))
  const products=JSON.parse(execFileSync(process.env.PYTHON_BIN||'python3',[script,'--demo-json'],{encoding:'utf8'}))
  return {name:'catalog-lab',configureServer(server){
    server.middlewares.use((req,res,next)=>{
      const path=new URL(req.url,'http://localhost').pathname
      if(!path.startsWith('/api/')&&!path.startsWith('/usuarios-api'))return next()
      res.setHeader('Content-Type','application/json; charset=utf-8')
      res.setHeader('Cache-Control','no-store')
      const match=path.match(/^\/api\/v1\/productos(?:\/(\d+))?\/?$/)
      if(req.method==='GET'&&match){
        const data=match[1]?products.find(p=>p.id===Number(match[1])):products
        res.statusCode=data?200:404
        return res.end(JSON.stringify(data??{message:'Producto no encontrado'}))
      }
      res.statusCode=503
      return res.end(JSON.stringify({message:'Laboratorio visual: servicios y escrituras deshabilitados'}))
    })
  }}
}
export default defineConfig(({mode,command})=>{
  const lab=mode==='catalog-lab'
  if(lab&&command!=='serve')throw new Error('catalog-lab solo se admite en servidor de desarrollo local')
  return {
  plugins: [react(),...(lab?[catalogLab()]:[])],
  server: {
    host: '127.0.0.1',
    ...(lab?{port:5174,strictPort:true}:{}),
    proxy: lab?{}:{
      '/api/v1/productos': cleanProxy('http://127.0.0.1:8080'),
      '/api/v1/pedidos': cleanProxy('http://127.0.0.1:8080'),
      '/api/v1/boletas': cleanProxy('http://127.0.0.1:8080'),
      '/api/v1/detalles-boleta': cleanProxy('http://127.0.0.1:8080'),
      '/usuarios-api': cleanProxy('http://127.0.0.1:8080', (path) => path.replace(/^\/usuarios-api/, '')),
    },
  },
  }
})
