import {useEffect,useState} from 'react'
import {Link,useParams} from 'react-router-dom'
import {consultarPedido} from '../lib/client.js'
import {formatCLP} from '../lib/money.js'
import AsyncState from '../components/ui/AsyncState.jsx'
import Comprobante from '../components/orders/Comprobante.jsx'
import {activeRole,ROLE_CLIENTE} from '../lib/roles.js'

export default function PedidoDetalle({session}) {
  const {id}=useParams()
  const [order,setOrder]=useState(null)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    let cancelled=false
    setOrder(null);setLoading(true);setError('')
    consultarPedido(id,session.accessToken)
      .then(data=>{if(!cancelled){if(String(data?.id)!==String(id)) throw new Error('El pedido recibido no corresponde.');setOrder(data)}})
      .catch(err=>{if(!cancelled)setError(err.message||'No se pudo consultar el pedido.')})
      .finally(()=>{if(!cancelled)setLoading(false)})
    return()=>{cancelled=true}
  },[id,session.accessToken,retry])
  return <section>
    <div className="page-title"><h1>Pedido #{id}</h1><Link className="text-link" to="/pedidos">← Volver a pedidos</Link></div>
    <AsyncState loading={loading} error={error} onRetry={()=>setRetry(n=>n+1)}/>
    {!loading&&!error&&order&&<>
      <article className="panel order-card"><div className="order-summary-heading"><h2>Productos del pedido</h2><span className="small">Estado: {order.estado==='PENDIENTE'?'Pendiente':order.estado}</span></div><p>Dirección de entrega: {order.direccionEntrega}</p>
        <p>Fecha: {order.creadoEn?new Date(order.creadoEn).toLocaleString('es-CL'):'No informada'}</p>
        {activeRole(session)!==ROLE_CLIENTE&&<p>Cliente #{order.clienteId}</p>}
        <ul className="order-items">{order.productos.map(item=><li key={item.productoId}>{item.nombreProducto} × {item.cantidad} — {formatCLP(item.subtotal)}</li>)}</ul>
        <p><strong>Total: {formatCLP(order.total)}</strong></p>
      </article>
      {activeRole(session)===ROLE_CLIENTE&&String(order.clienteId)===String(session.idUsuario)&&<Comprobante key={id+':'+session.accessToken} pedidoId={order.id} token={session.accessToken}/>}
    </>}
  </section>
}
