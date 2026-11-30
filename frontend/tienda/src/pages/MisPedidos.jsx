import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { consultarPedidos } from '../lib/client.js'
import AsyncState from '../components/ui/AsyncState.jsx'
import {filterOrders,orderDemand} from '../lib/operations.js'
import './admin.css'
import { formatCLP } from '../lib/money.js'

export default function MisPedidos({ session }) {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [retry,setRetry]=useState(0)
  const [query,setQuery]=useState('')
  const [oldest,setOldest]=useState(true)
  const role = session?.rolUsuario || ''
  const staff=role==='VENDEDOR'||role==='ADMINISTRADOR'
  const visible=staff?filterOrders(items,query,oldest):items
  const demand=staff?orderDemand(visible):[]
  const allowed = ['CLIENTE', 'VENDEDOR', 'ADMINISTRADOR'].includes(role)
    && Date.now() < (session?.expiresAt || 0)

  useEffect(() => {
    if (!allowed) { setItems([]); return }
    let cancelled = false
    setItems([])
    setLoading(true)
    setError('')
    consultarPedidos(session.accessToken, role)
      .then(data => { if (!cancelled) setItems(Array.isArray(data) ? data : []) })
      .catch(err => { if (!cancelled) setError(err.message || 'Error consultando pedidos') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [session?.accessToken, role, allowed, retry])

  return <section>
    <div className="admin-heading"><h1>{role==='CLIENTE'?'Mis pedidos':'Pedidos pendientes'}</h1>{staff&&allowed&&<button type="button" className="button button-quiet" onClick={()=>setRetry(n=>n+1)} disabled={loading}>Actualizar pedidos</button>}</div>
    {!allowed && <div className="panel"><p>Necesitas una sesión válida para consultar esta sección.</p><Link className="button button-primary" to="/acceso">Iniciar sesión</Link></div>}
    {allowed&&<AsyncState loading={loading} error={error} empty={!items.length} emptyText="No hay pedidos para mostrar." onRetry={()=>setRetry(n=>n+1)}/>}
    {staff&&allowed&&!loading&&!error&&<><div className="panel ops-filter"><label>Buscar pedidos<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nº pedido, cliente, dirección o producto"/></label><label>Orden<select value={oldest?'oldest':'newest'} onChange={e=>setOldest(e.target.value==='oldest')}><option value="oldest">Más antiguos primero</option><option value="newest">Más recientes primero</option></select></label><p className="small ops-result" role="status">{visible.length} de {items.length} pedidos</p></div>{visible.length>0&&<details className="panel ops-demand"><summary>Productos solicitados en los pedidos visibles</summary><p className="small">Cantidades registradas, agrupadas por producto. No indica preparación ni entrega.</p><ul className="order-items">{demand.map(p=><li key={p.id}>{p.name} × {p.quantity}</li>)}</ul></details>}{items.length>0&&!visible.length&&<p>No hay pedidos que coincidan con la búsqueda.</p>}</>}
    {allowed && !loading && !error && visible.length > 0 &&
      <div className="order-list">{visible.map(pedido =>
        <article key={pedido.id} className="panel order-card">
          <div className="order-summary-heading"><div><h2>Pedido #{pedido.id}</h2><p className="small">{pedido.creadoEn?new Date(pedido.creadoEn).toLocaleDateString('es-CL'):'Fecha no informada'} · {pedido.estado==='PENDIENTE'?'Pendiente':pedido.estado}</p></div><strong>{formatCLP(pedido.total)}</strong></div>
          {role!=='CLIENTE'&&<p className="small">Cliente #{pedido.clienteId} · {pedido.direccionEntrega}</p>}
          <p>{pedido.productos.slice(0,2).map(item=>item.nombreProducto+' × '+item.cantidad).join(' · ')}{pedido.productos.length>2?' · +'+(pedido.productos.length-2)+' más':''}</p>
          <Link className="text-link" to={'/pedidos/'+pedido.id}>Ver pedido →</Link>
        </article>)}</div>}
  </section>
}
