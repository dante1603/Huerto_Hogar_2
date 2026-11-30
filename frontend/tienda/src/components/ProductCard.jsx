import {Link,useLocation,useNavigate} from 'react-router-dom'
import {formatCLP} from '../lib/money.js'
import {detailPath} from '../lib/store-navigation.js'
import ProductImage from './ui/ProductImage.jsx'
import StoreIcon from './ui/StoreIcon.jsx'
import CartStepper from './ui/CartStepper.jsx'

export default function ProductCard({product,add,changeQuantity,quantity=0,variant='catalog'}) {
 const location=useLocation()
 const navigate=useNavigate()
 const rememberPosition=event=>{
   if(location.pathname!=='/productos'||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
   event.preventDefault()
   navigate(href,{state:{catalogReturn:{productId:product.id,scrollY:window.scrollY}}})
 }
 const href=detailPath(product.id,location.pathname==='/productos'?location.search:'')
 const available=product.stock>0
 const canBuy=typeof add==='function'&&(available||quantity>0)
 return <article className={'product-card market-card card-'+variant}>
   <Link id={'product-link-'+product.id} className="product-link" to={href} onClick={rememberPosition} aria-label={'Ver detalle de '+product.nombre}>
     <div className="card-photo-wrap">
       <div className="product-art market-photo"><ProductImage key={product.sku} sku={product.sku} name={product.nombre}/></div>
       <span className="card-info-icon"><StoreIcon name="info" size={20}/></span>
     </div>
     <h3>{product.nombre}</h3>
   </Link>
   <div className={'product-body'+(canBuy?' has-buy':'')}>
     <div className="product-price">{formatCLP(product.precio)} <small>/ {product.unidad||'unidad'}</small></div>
     <span className={'availability'+(available?'':' unavailable')}>{available?'Stock: '+product.stock+' '+(product.unidad||'unidades'):'Agotado'}</span>
     {canBuy&&<CartStepper product={product} quantity={quantity} add={add} changeQuantity={changeQuantity}/>}

   </div>
 </article>
}
