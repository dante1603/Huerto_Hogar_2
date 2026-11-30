import {Link,useParams,useLocation} from 'react-router-dom'
import ProductImage from '../components/ui/ProductImage.jsx'
import CartStepper from '../components/ui/CartStepper.jsx'
import AsyncState from '../components/ui/AsyncState.jsx'
import StoreIcon from '../components/ui/StoreIcon.jsx'
import {formatCLP} from '../lib/money.js'
import {catalogPath,catalogFilters} from '../lib/store-navigation.js'

export default function ProductoDetalle({products,loading,error,retry,add,changeQuantity,cart=[]}) {
 const {id}=useParams()
 const location=useLocation()
 const {query,category}=catalogFilters(location.search)
 const back=catalogPath(query,category)
 const backState=location.state?.catalogReturn?{restoreCatalog:location.state.catalogReturn}:undefined
 const product=products.find(p=>String(p.id)===id)
 const quantity=cart.find(p=>p.id===product?.id)?.cantidad||0
 if(loading||error||!product)return <section><Link className="text-link" to={back} state={backState}>← Volver a productos</Link><AsyncState loading={loading} error={error} empty={!product} emptyText="Este producto ya no está disponible." onRetry={retry}/></section>
 const available=product.stock>0
 const unit=product.unidad||'unidad'
 const canBuy=typeof add==='function'&&(available||quantity>0)
 return <section className="detail-page">
   <nav className="breadcrumbs" aria-label="Ruta del producto"><Link to={back} state={backState}>← Volver a productos</Link><span aria-hidden="true">/</span><span>{product.categoria}</span></nav>
   <article className="panel detail-layout">
     <div className="detail-photo"><ProductImage key={product.sku} sku={product.sku} name={product.nombre}/></div>
     <div className="detail-info">
       <header className="detail-heading"><span className="detail-category">{product.categoria}</span><h1>{product.nombre}</h1></header>
       <div className="detail-purchase">
         <div className="detail-price">{formatCLP(product.precio)} <small>/ {unit}</small></div>
         <p className={'detail-stock availability'+(available?'':' unavailable')}><span className="detail-stock-dot" aria-hidden="true"/>{available?product.stock+' '+unit+' disponibles':'Agotado'}</p>
         {canBuy&&<div className="detail-buy"><CartStepper product={product} quantity={quantity} add={add} changeQuantity={changeQuantity}/>{quantity>0&&<Link className="button button-quiet" to="/carrito"><StoreIcon name="cart" size={19}/> Ir al carrito</Link>}</div>}
       </div>
       <section className="detail-description"><h2>Sobre el producto</h2><p>{product.descripcion||'Sin descripción adicional.'}</p>
         <dl className="detail-facts"><div><dt>Origen</dt><dd>{product.origen||'No informado'}</dd></div><div><dt>Código</dt><dd>{product.sku}</dd></div></dl>
       </section>
     </div>
   </article>
 </section>
}
