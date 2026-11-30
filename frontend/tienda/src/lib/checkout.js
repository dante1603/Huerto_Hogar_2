// Precios informados por Catálogo; el servidor sigue siendo la autoridad de la compra.
export function quoteCart(cart, products) {
  const lines=cart.map(item=>{
    const live=products.find(p=>p.id===item.id)
    const price=live?.precio
    const available=!!live && Number.isInteger(live.stock) && live.stock>=item.cantidad &&
      price!==null && price!=='' && Number.isSafeInteger(Number(price)) && Number(price)>=0
    const current=available?Number(price):null
    return {...item,available,price:current,changed:current!==null&&current!==item.precio,unit:live?.unidad||'unidad',stock:live?.stock??0}
  })
  const total=lines.reduce((sum,l)=>sum+(l.price??0)*l.cantidad,0)
  return {lines,valid:lines.length>0&&lines.every(l=>l.available)&&Number.isSafeInteger(total)&&total<=99999999999999,changed:lines.some(l=>l.changed),total}
}
export function quoteSignature(quote) {
  return JSON.stringify(quote.lines.map(l=>[l.id,l.cantidad,l.price,l.available,l.unit]))
}
export function sameQuote(previous, current) {
  return current.valid&&quoteSignature(previous)===quoteSignature(current)
}
