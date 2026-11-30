import FormField from '../components/ui/FormField.jsx'
import {useDraftGuard} from '../hooks/useDraftGuard.js'
import { useEffect, useRef, useState } from 'react'
import { crearProducto, actualizarProducto, eliminarProducto } from '../lib/client.js'
import { formatCLP } from '../lib/money.js'
import { CATEGORIES } from '../lib/catalog.js'
import { EMPTY_PRODUCT as EMPTY, productDraft as toDraft, productPayload as payloadOf } from '../lib/product-form.js'
import {useSearchParams} from 'react-router-dom'
import {filterInventory} from '../lib/operations.js'
import {InventoryFilters,StockLabel} from '../components/ui/ManagementFilters.jsx'
import './admin.css'

export default function AdministracionProductos({ session, products, loading, error, reload }) {
  const [params,setParams]=useSearchParams()
  const [query,setQuery]=useState('')
  const status=['critico','agotado','disponible'].includes(params.get('stock'))?params.get('stock'):'todos'
  const setStatus=value=>setParams(value==='todos'?{}:{stock:value},{replace:true})
  const visible=filterInventory(products,query,status)
  const [formOpen,setFormOpen]=useState(false)
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState({ ...EMPTY })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [failure, setFailure] = useState('')

  const mutation=useRef(false)
  const formRef=useRef(null)
  const newButton=useRef(null)
  const opener=useRef(null)
  const original=useRef(JSON.stringify(EMPTY))
  const dirty=formOpen&&JSON.stringify(draft)!==original.current
  useDraftGuard(dirty)
  useEffect(()=>{if(formOpen){formRef.current?.scrollIntoView({block:'start'});formRef.current?.querySelector('h2')?.focus({preventScroll:true})}},[formOpen,editingId])
  function reset() {
    setFormOpen(false)
    setEditingId(null)
    setDraft({ ...EMPTY })
    setFailure('')
  }

  function create(){reset();opener.current=null;original.current=JSON.stringify(EMPTY);setNotice('');setFormOpen(true)}
  function cancel(){
    if(dirty&&!window.confirm('¿Descartar los cambios sin guardar?'))return
    const trigger=opener.current
    reset()
    requestAnimationFrame(()=>{(trigger?.isConnected?trigger:newButton.current)?.focus()})
  }
  function edit(product,event) {
    opener.current=event.currentTarget
    original.current=JSON.stringify(toDraft(product))
    setFormOpen(true)
    setEditingId(product.id)
    setDraft(toDraft(product))
    setFailure('')
    setNotice('')
  }

  async function submit(event) {
    event.preventDefault()
    if (mutation.current) return
    mutation.current=true
    setBusy(true)
    setFailure('')
    setNotice('')
    try {
      const payload = payloadOf(draft)
      if (editingId === null) {
        await crearProducto(payload, session.accessToken)
        setNotice('Producto creado.')
      } else {
        await actualizarProducto(editingId, payload, session.accessToken)
        setNotice('Producto actualizado.')
      }
      const trigger=opener.current
      reset()
      await reload()
      requestAnimationFrame(()=>{(trigger?.isConnected?trigger:newButton.current)?.focus()})
    } catch (cause) {
      setFailure(cause.message || 'No se pudo guardar el producto.')
    } finally {
      mutation.current=false
      setBusy(false)
    }
  }

  async function remove(product) {
    if (mutation.current || !window.confirm('¿Eliminar ' + product.nombre + ' del catálogo? Los productos asociados a pedidos no pueden eliminarse.')) return
    mutation.current=true
    setBusy(true)
    setFailure('')
    setNotice('')
    try {
      await eliminarProducto(product.id, session.accessToken)
      setNotice('Producto eliminado del catálogo.')
      if (editingId === product.id) reset()
      await reload()
    } catch (cause) {
      setFailure(cause.message || 'No se pudo eliminar el producto.')
    } finally {
      mutation.current=false
      setBusy(false)
    }
  }

  const field = (key) => (event) => setDraft(current => ({ ...current, [key]: event.target.value }))
  return <section className={"admin-page admin-products-page"+(formOpen?" is-editing":"")}>
    <div className="admin-heading"><h1>Productos</h1>{!formOpen&&<button ref={newButton} className="button button-primary" type="button" disabled={busy} onClick={create}>Nuevo producto</button>}</div>
    {notice && <div className="notice" role="status">{notice}</div>}
    {failure&&!formOpen&&<div className="panel error-panel" role="alert">{failure}</div>}
    <div className={formOpen?"admin-layout":"admin-layout list-only"}>
      <div className="panel admin-list">
        <div className="admin-list-top">
          <h2>Inventario</h2>
          <button className="button button-quiet" type="button" disabled={busy || loading} onClick={() => reload()}>Actualizar</button>
        </div>
        {loading && <p role="status">Consultando productos…</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && !products.length && <p>No hay productos. Crea el primer registro.</p>}
        {!loading && !error && <InventoryFilters query={query} setQuery={setQuery} status={status} setStatus={setStatus} shown={visible.length} total={products.length} disabled={formOpen||busy}/>}
        {!loading&&!error&&products.length>0&&!visible.length&&<p>No hay productos que coincidan con los filtros.</p>}
        {!loading && !error && <div className="admin-product-list">
          {visible.map(product => <article key={product.id} className="admin-product-row">
            <div className="admin-product-main">
              <strong>{product.nombre}</strong>
              <small>#{product.id} · {product.sku} · {product.origen}</small>
              <span>{formatCLP(Number(product.precio))} · Stock: {product.stock} {product.unidad}</span><StockLabel product={product}/>
            </div>
            <div className="admin-row-actions">
              <button className="button button-quiet" type="button" onClick={event => edit(product,event)} disabled={busy||formOpen}>Editar</button>
              <button className="button button-danger" type="button" onClick={() => remove(product)} disabled={busy||formOpen}>Eliminar</button>
            </div>
          </article>)}
        </div>}
      </div>
      {formOpen&&<form ref={formRef} className="panel admin-form" onSubmit={submit}>
        
        <h2 tabIndex={-1}>{editingId === null ? 'Nuevo producto' : 'Editar '+(products.find(p=>p.id===editingId)?.nombre||'producto')}</h2>
        <FormField label="SKU"><input required minLength={3} maxLength={40} value={draft.sku} onChange={field('sku')} disabled={busy} />
        </FormField>
        <FormField label="Nombre"><input required maxLength={120} value={draft.nombre} onChange={field('nombre')} disabled={busy} />
        </FormField>
        <fieldset className="admin-edit-group"><legend>Precio e inventario</legend>
        <div className="admin-form-inline">
          <FormField label="Precio (CLP)"><input type="number" inputMode="numeric" required min="0" max="999999999999" step="1" value={draft.precio} onChange={field('precio')} disabled={busy} />
          </FormField>
          <FormField label="Existencias"><input type="number" inputMode="numeric" required min="0" max="2147483647" step="1" value={draft.stock} onChange={field('stock')} disabled={busy} />
          </FormField>
        </div>
        <FormField label="Stock crítico"><input required type="number" inputMode="numeric" min="0" max="2147483647" step="1" value={draft.stockCritico} onChange={field('stockCritico')} disabled={busy} /></FormField>
        </fieldset>
        <fieldset className="admin-edit-group"><legend>Información comercial</legend>
        <FormField label="Categoría"><select value={draft.categoria} onChange={field('categoria')} disabled={busy}>{[...new Set([...CATEGORIES,draft.categoria].filter(Boolean))].map(c=><option key={c}>{c}</option>)}</select>
        </FormField>
        <FormField label="Unidad de venta"><input required maxLength={40} value={draft.unidad} onChange={field('unidad')} disabled={busy} />
        </FormField>
        <FormField label="Origen"><input required maxLength={60} value={draft.origen} onChange={field('origen')} disabled={busy} />
        </FormField>
        <FormField label="Descripción"><textarea maxLength={500} value={draft.descripcion} onChange={field('descripcion')} disabled={busy} rows={3} /></FormField>
        </fieldset>
        {failure&&<p className="text-warning" role="alert">{failure}</p>}
        <div className="admin-form-actions">
          <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Guardando…' : editingId === null ? 'Crear producto' : 'Guardar cambios'}</button>
          <button type="button" className="button button-quiet" onClick={cancel} disabled={busy}>Cancelar</button>
        </div>
        
      </form>}
    </div>
  </section>
}
