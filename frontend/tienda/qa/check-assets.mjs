import {readFileSync,readdirSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,extname} from 'node:path'
const root=fileURLToPath(new URL('../public/img/',import.meta.url))
const files=readdirSync(root)
let total=0
for(const name of files){
  const file=join(root,name),b=readFileSync(file),ext=extname(name)
  const valid=ext==='.jpg'?b[0]===255&&b[1]===216:
    ext==='.png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):
    ext==='.webp'?b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP':
    ext==='.avif'?b.toString('ascii',4,8)==='ftyp'&&b.toString('ascii',8,12)==='avif':false
  if(!valid)throw new Error('Formato inesperado '+name)
  total+=statSync(file).size
  if(b.length>(name==='huerto.webp'?300000:150000))console.warn('Optimizar:',name,b.length,'bytes')
}
console.log('Formatos correctos:',files.length,'; bytes totales:',total)
