import {useEffect,useRef,useState} from 'react'
import {emitirBoleta,generarDetalleBoleta} from '../../lib/client.js'
import {formatCLP} from '../../lib/money.js'

export default function Comprobante({pedidoId,token}) {
  const [boleta,setBoleta]=useState(null)
  const [lineas,setLineas]=useState([])
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  const busy=useRef(false)
  const alive=useRef(false)
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
  async function generate(){
    if(busy.current) return
    busy.current=true;setLoading(true);setError('')
    try{
      const doc=boleta||await emitirBoleta(pedidoId,token)
      if(!alive.current) return
      if(!doc?.id||String(doc.pedidoId)!==String(pedidoId)||doc.moneda!=='CLP') throw new Error('El comprobante no corresponde al pedido.')
      setBoleta(doc)
      const data=await generarDetalleBoleta(doc.id,token)
      if(!alive.current) return
      if(!Array.isArray(data)||!data.length||data.some(l=>String(l.boletaId)!==String(doc.id))) throw new Error('El detalle del comprobante no es válido.')
      setLineas(data)
    }catch(err){if(alive.current) setError(err.message||'No se pudo obtener el comprobante.')}
    finally{busy.current=false;if(alive.current)setLoading(false)}
  }
  return <section className="panel receipt">
    <h2>Comprobante de compra</h2><p className="small">Documento académico, sin validez tributaria ni acreditación de pago.</p>
    {error&&<p role="alert" className="text-warning">{error}</p>}
    {boleta&&<div className="receipt-content">
      <div className="receipt-heading"><div><h3>Boleta #{boleta.id}</h3><p className="small">Pedido #{boleta.pedidoId}</p></div><strong>{formatCLP(boleta.total)}</strong></div>
      {lineas.length?<ul className="order-items">{lineas.map(l=><li key={l.id||l.numeroLinea}>{l.nombreProducto} × {l.cantidadProducto} — <strong>{formatCLP(l.totalVenta)}</strong></li>)}</ul>:<p className="text-warning" role="status">El comprobante está registrado; falta recuperar sus líneas.</p>}
    </div>}
    {!lineas.length&&<button type="button" className="button button-primary" onClick={generate} disabled={loading}>{loading?'Consultando…':!boleta?'Obtener comprobante':'Recuperar detalle'}</button>}
  </section>
}
