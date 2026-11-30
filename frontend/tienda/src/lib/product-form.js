import {CATEGORIES} from './catalog.js'
export const EMPTY_PRODUCT=Object.freeze({sku:'',nombre:'',descripcion:'',precio:'0',stock:'0',origen:'',categoria:CATEGORIES[0],unidad:'kg',stockCritico:'0'})
export function productDraft(product) {
  return Object.fromEntries(Object.keys(EMPTY_PRODUCT).map(key=>[key,String(product[key]??'')]))
}
export function productPayload(draft) {
  const result={}
  for(const [field,min,max] of [['sku',3,40],['nombre',1,120],['descripcion',0,500],['origen',1,60],['categoria',1,40],['unidad',1,40]]) {
    const value=String(draft[field]??'').trim()
    if(value.length<min||value.length>max)throw new Error('Revisa el campo '+field+'.')
    result[field]=value
  }
  for(const [field,max] of [['precio',999999999999],['stock',2147483647],['stockCritico',2147483647]]) {
    const raw=String(draft[field]??'').trim()
    const value=Number(raw)
    if(!/^\d+$/.test(raw)||!Number.isSafeInteger(value)||value<0||value>max)throw new Error('Revisa el campo '+field+': debe ser un entero dentro del rango permitido.')
    result[field]=value
  }
  return result
}
