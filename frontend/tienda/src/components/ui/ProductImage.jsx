import {useState} from 'react'
import StoreIcon from './StoreIcon.jsx'
const photos = Object.freeze({
  FR001:['manzana.jpg',1280,870], FR002:['naranja.jpg',1280,853],
  FR003:['platano.jpg',1280,853], VR001:['zanahoria.jpg',1280,720],
  VR002:['espinaca.jpg',null,null], VR003:['pimiento.avif',null,null],
  PO001:['miel.jpg',1200,781], PO003:['quinua.jpg',1280,854], PL001:['leche.webp',1600,1067],
})
// Las fotos de laboratorio se importan localmente por SKU; jamás hotlink.
const labPhotos=Object.fromEntries(['FR','VR','PO','PL'].flatMap(prefix=>
  Array.from({length:10},(_,i)=>{const sku=prefix+(101+i);return [sku,['lab-'+sku+'.webp',null,null]]})
))
export default function ProductImage({sku,name,decorative=false}) {
  const [failed,setFailed]=useState(false)
  const photo=photos[sku]||labPhotos[sku]
  if(!photo||failed) return decorative?null:<div className="image-placeholder" role="img" aria-label={'Sin fotografía de '+name}><StoreIcon name="image" size={28}/><small>Sin imagen</small></div>
  return <img src={'/img/'+photo[0]} alt={decorative?'':name} width={photo[1]||undefined} height={photo[2]||undefined} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>
}
