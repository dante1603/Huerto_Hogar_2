import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {consultarPedidos,listarUsuarios} from '../lib/client.js'
import {inventorySummary,filterOrders} from '../lib/operations.js'
import {formatCLP} from '../lib/money.js'
import {ROLE_ADMIN} from '../lib/roles.js'
import './admin.css'

function useRead(load,token,enabled,revision) {
 const [state,setState]=useState({loading:true,data:null,error:''})
 useEffect(()=>{
  let alive=true
  if(!enabled)return
  setState({loading:true,data:null,error:''})
  load().then(data=>{if(!Array.isArray(data))throw new Error('Respuesta inválida.');if(alive)setState({loading:false,data,error:''})})
    .catch(e=>{if(alive)setState({loading:false,data:null,error:e.message||'No disponible'})})
  return()=>{alive=false}
 },[token,enabled,revision])
 return state
}
function Metric({label,value,to,loading,error}) {
 return <Link className="panel ops-metric" to={to}><span>{label}</span><strong>{loading?'…':error?'—':value}</strong><small>{error?'No disponible · consultar':'Ver detalle →'}</small></Link>
}
export default function Gestion({session,products,loading,error,reload}) {
 const admin=session.rolUsuario===ROLE_ADMIN
 const [revision,setRevision]=useState(0)
 const orders=useRead(()=>consultarPedidos(session.accessToken,session.rolUsuario),session.accessToken,true,revision)
 const users=useRead(()=>listarUsuarios(session.accessToken),session.accessToken,admin,revision)
 const stock=inventorySummary(products)
 const inventoryPath=admin?'/administracion':'/consulta'
 const recent=filterOrders(orders.data||[]).slice(0,4)
 return <section className="admin-page ops-page">
  <div className="admin-heading"><div><h1>{admin?'Panel de administración':'Mesa de ventas'}</h1><p className="small">{admin?'Supervisa las órdenes, existencias y cuentas de la tienda.':'Consulta las órdenes registradas y la disponibilidad de productos.'}</p></div><button type="button" className="button button-quiet" onClick={()=>{reload();setRevision(v=>v+1)}}>Actualizar panel</button></div>
  <div className="ops-metrics">
   <Metric label="Pedidos pendientes" value={orders.data?.length} loading={orders.loading} error={orders.error} to="/pedidos"/>
   <Metric label="Stock crítico" value={stock.critico} loading={loading} error={error} to={inventoryPath+'?stock=critico'}/>
   <Metric label="Agotados" value={stock.agotado} loading={loading} error={error} to={inventoryPath+'?stock=agotado'}/>
   <Metric label={admin?'Cuentas activas':'Productos registrados'} value={admin?users.data?.filter(u=>u.activo).length:stock.total} loading={admin?users.loading:loading} error={admin?users.error:error} to={admin?'/administracion/usuarios?estado=activos':inventoryPath}/>
  </div>
  <div className="ops-columns">
   <section className="panel"><div className="admin-list-top"><h2>Pedidos más antiguos</h2><Link className="text-link" to="/pedidos">Ver pedidos →</Link></div>
    {orders.loading?<p role="status">Consultando pedidos…</p>:orders.error?<p role="alert">{orders.error}</p>:!recent.length?<p>No hay pedidos pendientes.</p>:recent.map(o=><article className="admin-product-row" key={o.id}><div className="admin-product-main"><strong>Pedido #{o.id}</strong><small>{o.creadoEn?new Date(o.creadoEn).toLocaleString('es-CL'):'Fecha no informada'}</small><span>{formatCLP(o.total)} · {o.direccionEntrega}</span></div><Link className="button button-quiet" to={'/pedidos/'+o.id}>Ver pedido</Link></article>)}
   </section>
   <section className="panel"><h2>Áreas de trabajo</h2><div className="ops-links"><Link to={inventoryPath}><strong>{admin?'Gestionar inventario':'Consultar inventario'}</strong><small>{admin?'Crear productos, ajustar precios y existencias.':'Revisar disponibilidad, precios y stock crítico.'}</small></Link><Link to="/pedidos"><strong>Consultar pedidos</strong><small>Buscar órdenes y revisar sus productos y dirección.</small></Link>{admin&&<Link to="/administracion/usuarios"><strong>Gestionar usuarios</strong><small>Crear cuentas, asignar roles y administrar accesos.</small></Link>}</div></section>
  </div>
  {!admin&&<p className="small">El perfil vendedor es de consulta: no modifica pedidos, productos ni cuentas.</p>}
 </section>
}
