import { useEffect, useRef, useState } from 'react'
import ProductImage from '../components/ui/ProductImage.jsx'
import QuantityControl from '../components/ui/QuantityControl.jsx'
import { Link } from 'react-router-dom'
import { crearPedido } from '../lib/client.js'
import { formatCLP } from '../lib/money.js'
import { clearOrderAttempt, prepareOrderAttempt, readOrderAttempt, definitiveOrderRejection } from '../lib/order.js'
import { quoteCart, quoteSignature, sameQuote } from '../lib/checkout.js'
import { activeRole, ROLE_CLIENTE } from '../lib/roles.js'

export default function Carrito({ cart, products, loading, error: catalogError, reload, remove, changeQuantity, session, onOrdered }) {
  const [destino,setDestino]=useState('')
  const [enviando,setEnviando]=useState(false)
  const [error,setError]=useState('')
  const [confirmacion,setConfirmacion]=useState(null)
  const [confirmedEstimate,setConfirmedEstimate]=useState(null)
  const [accepted,setAccepted]=useState('')
  const [recovery,setRecovery]=useState(()=>{
    try { return {attempt:readOrderAttempt(window.sessionStorage,session?.idUsuario),error:''} }
    catch { return {attempt:null,error:'No se pudo recuperar el intento guardado. Consulta Mis pedidos antes de iniciar otra compra.'} }
  })
  const busy=useRef(false)
  const alive=useRef(false)
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
  const canOrder=activeRole(session)===ROLE_CLIENTE
  const quote=quoteCart(cart,products)
  const signature=quoteSignature(quote)
  const pending=recovery.attempt
  const canStart=canOrder && !loading && !catalogError && quote.valid && cart.length<=30 && destino.trim() &&
    (!quote.changed || accepted===signature) && !recovery.error
  const canSubmit=canOrder && !enviando && (pending || canStart)

  async function confirmarPedido() {
    if (!canSubmit || busy.current) return
    busy.current=true;setEnviando(true);setError('')
    let attempt
    try {
      if(!pending){
        const fresh=await reload()
        if(!alive.current)return
        if(!fresh)throw new Error('No se pudo verificar el catálogo. Reintenta antes de confirmar.')
        if(!sameQuote(quote,quoteCart(cart,fresh))){setAccepted('');setError('El catálogo cambió. Revisa las cantidades y precios antes de confirmar.');return}
      }
      attempt=prepareOrderAttempt(window.sessionStorage,session.idUsuario,cart,destino,()=>window.crypto.randomUUID())
      setRecovery({attempt,error:''})
      const pedido=await crearPedido({direccionEntrega:attempt.direccionEntrega,productos:attempt.productos},session.accessToken,attempt.id)
      if (!Number.isSafeInteger(pedido?.id) || pedido.id<1 || pedido.estado!=='PENDIENTE' || String(pedido.clienteId)!==String(session.idUsuario) || !Number.isSafeInteger(Number(pedido.total)) || pedido.total===null || Number(pedido.total)<0) throw new Error('No se pudo verificar la respuesta. Recupera el mismo pedido.')
      // Al salir de esta cuenta o pantalla conservar el intento para una recuperación segura.
      if (!alive.current) return
      clearOrderAttempt(window.sessionStorage,session.idUsuario,attempt.id)
      setRecovery({attempt:null,error:''})
      setConfirmedEstimate(pending?null:quote.total)
      setConfirmacion(pedido)
      onOrdered(attempt.productos)
    } catch(err) {
      if (!alive.current) return
      if(attempt && definitiveOrderRejection(err.status)) {
        clearOrderAttempt(window.sessionStorage,session.idUsuario,attempt.id)
        setRecovery({attempt:null,error:''})
        reload()
      }
      setError(err.message || 'No se pudo registrar el pedido.')
    } finally {
      busy.current=false
      if(alive.current) setEnviando(false)
    }
  }

  return <section>
    <div className="cart-page-heading"><h1>Mi carrito {cart.length>0&&<span className="small">({cart.length} productos)</span>}</h1>{cart.length>0&&!confirmacion&&!pending&&!recovery.error&&<Link className="text-link" to="/productos">Seguir comprando →</Link>}</div>
    {confirmacion ? <section className="panel cart-confirm" role="status">
      <h2>Pedido #{confirmacion.id} confirmado</h2>
      <p>Dirección: {confirmacion.direccionEntrega} · Estado: {confirmacion.estado==='PENDIENTE'?'Pendiente':confirmacion.estado}</p>
      <p>Total registrado: <strong>{formatCLP(confirmacion.total)}</strong></p>
      {confirmedEstimate!==null&&Number(confirmacion.total)!==confirmedEstimate&&<p className="text-warning" role="status">El total cambió al registrar el pedido. Estimación anterior: {formatCLP(confirmedEstimate)}. El importe registrado por el servidor es {formatCLP(confirmacion.total)}.</p>}
      <p className="small">La entrega queda pendiente; no se ha realizado ningún pago.</p>
      <div className="product-actions"><Link className="button button-primary" to={'/pedidos/'+confirmacion.id}>Ver pedido</Link>{cart.length>0?<button className="button button-quiet" onClick={()=>setConfirmacion(null)} type="button">Volver al carrito</button>:<Link className="text-link" to="/productos">Seguir comprando</Link>}</div>
    </section> : pending ? <section className="panel">
      <h2>Pedido pendiente de confirmación</h2>
      <p>No recibimos la confirmación. Comprueba tu pedido sin duplicar la compra.</p>
      <p>Dirección: {pending.direccionEntrega}</p>
      <p>{pending.productos.reduce((sum,p)=>sum+p.cantidad,0)} unidades solicitadas.</p>
      {error && <p role="alert" className="text-warning">{error}</p>}
      <div className="product-actions"><button className="button button-primary" type="button" onClick={confirmarPedido} disabled={!canSubmit}>{enviando?'Consultando…':'Comprobar pedido'}</button><Link className="button button-quiet" to="/pedidos">Mis pedidos</Link></div>
    </section> : recovery.error ? <section className="panel error-panel" role="alert"><p>{recovery.error}</p><Link to="/pedidos">Mis pedidos</Link></section> : !cart.length ? <section className="panel empty-state"><h2>Tu carrito está vacío</h2><Link className="button button-primary" to="/productos">Ver productos</Link></section> : <div className="checkout-layout">
      <div className="panel cart-list">
        {loading && <p role="status">Actualizando existencias…</p>}
        {catalogError && <p role="alert">{catalogError} <button className="button button-quiet" type="button" onClick={()=>reload()}>Reintentar</button></p>}
        {quote.lines.map(item=>{
          const product=products.find(p=>p.id===item.id)
          const disabled=enviando||loading||!!catalogError
          return <article className="market-cart-row" key={item.id}>
            <div className="cart-photo" aria-hidden="true"><ProductImage key={product?.sku||item.id} sku={product?.sku} name={item.nombre}/></div>
            <div className="cart-info"><h3><Link to={'/productos/'+item.id}>{item.nombre}</Link></h3><p className="small">{formatCLP(product?.precio)==='—'?'Precio no disponible':formatCLP(product.precio)+' / '+item.unit}</p>
              {!item.available&&!loading&&<p className="text-warning">No hay stock suficiente. Disponible: {item.stock}.</p>}
              {item.changed&&<p className="text-warning">Precio actualizado: {formatCLP(item.precio)} → {formatCLP(item.price)}</p>}
              <div className="cart-quantity"><QuantityControl name={item.nombre} value={item.cantidad} stock={item.stock} disabled={disabled} onChange={qty=>changeQuantity(item.id,qty,item.stock)}/></div>
              <button className="text-button" type="button" onClick={()=>remove(item.id)} disabled={enviando} aria-label={'Quitar '+item.nombre}>Quitar</button>
            </div>
            <div className="cart-line-total">{item.available?formatCLP(item.price*item.cantidad):'—'}<small>Subtotal</small></div>
          </article>
        })}
      </div>
      <aside className="panel order-summary cart-summary"><h2>Resumen de compra</h2><p className="small">{cart.reduce((sum,p)=>sum+p.cantidad,0)} unidades</p>
        {session&&<label className="order-label">Dirección de entrega<input required maxLength={240} autoComplete="street-address" placeholder="Calle, número y comuna" value={destino} onChange={e=>setDestino(e.target.value)} disabled={enviando}/></label>}
        <div className="summary-row"><span>Total estimado</span><strong>{quote.valid?formatCLP(quote.total):'—'}</strong></div>
        {cart.length>30&&<p role="alert">El pedido admite hasta 30 productos diferentes.</p>}
        {quote.changed && <label className="price-accept"><input type="checkbox" checked={accepted===signature} onChange={e=>setAccepted(e.target.checked?signature:'')}/> Acepto los precios actualizados.</label>}
        <p className="small">Se comprobarán el precio y las existencias al confirmar.</p>
        {!session && <p className="small">Inicia sesión para continuar.</p>}
        {error && <p role="alert" className="text-warning">{error}</p>}
        {!session?<Link className="button button-primary" to="/acceso?volver=carrito">Continuar con mi cuenta</Link>:<><button type="button" className="button button-primary" onClick={confirmarPedido} disabled={!canSubmit}>{enviando?'Confirmando…':'Confirmar pedido'}</button>{!enviando&&!canSubmit&&!error&&<p className="small">{loading?'Comprobando existencias…':catalogError?'Reintenta la carga del catálogo.':!quote.valid?'Revisa los productos sin disponibilidad.':!destino.trim()?'Completa la dirección de entrega.':quote.changed&&accepted!==signature?'Acepta los precios actualizados.':'Revisa los datos de tu pedido.'}</p>}</>}
      </aside>
    </div>}
  </section>
}
