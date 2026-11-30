// Proyecciones de lectura sobre datos de las API; no representan pagos ni entregas.
const norm = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const matches = (query, fields) => norm(query).split(/\s+/).every(word => fields.some(field => norm(field).includes(word)))
export function stockStatus(p) {
  if (p.stock === 0) return 'agotado'
  if (Number.isFinite(p.stockCritico) && p.stock <= p.stockCritico) return 'critico'
  return 'disponible'
}
export function inventorySummary(products) {
  return {total:products.length, agotado:products.filter(p=>stockStatus(p)==='agotado').length, critico:products.filter(p=>stockStatus(p)==='critico').length}
}
export function filterInventory(products, query='', status='todos') {
  return products.filter(p => (status==='todos'||stockStatus(p)===status) && matches(query,[p.nombre,p.sku,p.categoria,p.origen]))
}
export function filterUsers(users, query='', role='todos', state='todos') {
  return users.filter(u => (role==='todos'||u.rolUsuario===role) && (state==='todos'||u.activo===(state==='activos')) && matches(query,[u.nombreUsuario,u.emailUsuario,u.idUsuario]))
}
export function filterOrders(orders, query='', oldest=true) {
  return orders.filter(o=>matches(query,[o.id,'#'+o.id,o.clienteId,o.direccionEntrega,...(o.productos||[]).map(p=>p.nombreProducto)]))
    .sort((a,b)=>{const at=Date.parse(a.creadoEn),bt=Date.parse(b.creadoEn);if(Number.isFinite(at)&&Number.isFinite(bt)&&at!==bt)return oldest?at-bt:bt-at;if(Number.isFinite(at)!==Number.isFinite(bt))return Number.isFinite(at)?-1:1;return oldest?Number(a.id)-Number(b.id):Number(b.id)-Number(a.id)})
}
export function orderDemand(orders) {
  const lines = new Map()
  for (const order of orders) for (const item of order.productos||[]) {
    const id=item.productoId
    const previous=lines.get(id)
    lines.set(id,{id,name:item.nombreProducto,quantity:(previous?.quantity||0)+item.cantidad})
  }
  return [...lines.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'))
}
