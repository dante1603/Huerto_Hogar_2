import { useEffect, useRef, useState } from 'react'
import { fetchProducto } from '../lib/client.js'
import { formatCLP } from '../lib/money.js'
import {useSearchParams} from 'react-router-dom'
import {filterInventory} from '../lib/operations.js'
import {InventoryFilters,StockLabel} from '../components/ui/ManagementFilters.jsx'
import './admin.css'

/** Consulta de solo lectura para VENDEDOR y ADMINISTRADOR. */
export default function ConsultaProductos({ products, loading, error, retry }) {
  const [params,setParams]=useSearchParams()
  const [query,setQuery]=useState('')
  const status=['critico','agotado','disponible'].includes(params.get('stock'))?params.get('stock'):'todos'
  const setStatus=value=>setParams(value==='todos'?{}:{stock:value},{replace:true})
  const visible=filterInventory(products,query,status)
  const [selected, setSelected] = useState(null)
  const [pendingId, setPendingId] = useState(null)
  const [detailError, setDetailError] = useState(null)

  const version=useRef(0)
  useEffect(()=>()=>{++version.current},[])
  useEffect(()=>{
    ++version.current
    setSelected(null);setPendingId(null);setDetailError(null)
  },[products,loading,error])

  function refresh(){
    ++version.current
    setSelected(null);setPendingId(null);setDetailError(null)
    retry()
  }

  async function inspect(id) {
    if (pendingId !== null) return
    const request=++version.current
    setPendingId(id)
    setDetailError(null)
    setSelected(null)
    try {
      const detail = await fetchProducto(id)
      if(request===version.current)setSelected(detail)
    } catch (err) {
      if(request!==version.current)return
      setDetailError({id,message:err.message || 'No se pudo consultar el detalle.'})
      setSelected(null)
    } finally {
      if(request===version.current)setPendingId(null)
    }
  }

  return <section className="admin-page">
    <div className="admin-heading"><h1>Inventario</h1>{!loading&&!error&&<button className="text-button" type="button" onClick={refresh}>Actualizar</button>}</div>
    {loading && <div className="panel" role="status">Cargando productos…</div>}
    {error && <div className="panel error-panel" role="alert"><p>{error}</p><button className="button button-quiet" type="button" onClick={refresh}>Reintentar</button></div>}
    {!loading && !error && <div className="panel">
      {products.length === 0 && <p>Sin productos registrados.</p>}
      <InventoryFilters query={query} setQuery={setQuery} status={status} setStatus={setStatus} shown={visible.length} total={products.length}/>
      {products.length>0&&!visible.length&&<p>No hay productos que coincidan con los filtros.</p>}
      <div className="admin-product-list">
        {visible.map(product => <div key={product.id} className="inventory-entry"><article className="admin-product-row">
          <div className="admin-product-main">
            <strong>{product.nombre}</strong>
            <small>{product.sku} · Origen: {product.origen}</small>
            <span>{formatCLP(product.precio)} / {product.unidad} · Stock: {product.stock} {product.unidad}</span><StockLabel product={product}/>
          </div>
          <button type="button" className="button button-quiet" onClick={()=>selected?.id===product.id?setSelected(null):inspect(product.id)} aria-expanded={selected?.id===product.id} disabled={pendingId !== null}>{pendingId===product.id?'Consultando…':selected?.id===product.id?'Cerrar detalle':'Ver detalle'}</button>
        </article>
        {detailError?.id===product.id&&<p role="alert" className="text-warning">{detailError.message}</p>}
        {selected?.id===product.id&&<section className="inventory-detail" aria-live="polite"><h2>{selected.nombre}</h2><dl className="detail-facts"><div><dt>Categoría</dt><dd>{selected.categoria}</dd></div><div><dt>Stock crítico</dt><dd>{selected.stockCritico}</dd></div></dl><p>{selected.descripcion}</p></section>}
        </div>)}
      </div>
    </div>}

  </section>
}
