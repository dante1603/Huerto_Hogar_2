import {useLayoutEffect,useRef} from 'react'
import StoreIcon from './StoreIcon.jsx'

// The cart is the only source of truth; animation never owns the quantity.
export default function CartStepper({product,quantity=0,add,changeQuantity}){
 const max=Math.max(0,Math.min(Number(product.stock)||0,999))
 const active=quantity>0
 const focusAfter=useRef(false)
 const addRef=useRef(null)
 const minusRef=useRef(null)
 const plusRef=useRef(null)
 useLayoutEffect(()=>{
   if(!focusAfter.current)return
   focusAfter.current=false
   ;(active?(plusRef.current?.disabled?minusRef.current:plusRef.current):addRef.current)?.focus({preventScroll:true})
 },[active])
 if(typeof add!=='function'||(!active&&max===0))return null
 const editable=typeof changeQuantity==='function'
 const limit=quantity>=max
 const decrement=()=>{
   if(quantity===1)focusAfter.current=true
   changeQuantity(product.id,quantity-1,Math.max(0,Number(product.stock)||0))
 }
 return <div className="card-cart-control">
   {active?<div className="card-stepper" role="group" aria-label={'Cantidad de '+product.nombre}>
     <button ref={minusRef} type="button" disabled={!editable} aria-label={'Reducir cantidad de '+product.nombre} onClick={decrement}><StoreIcon name="minus" size={18}/></button>
     <span className="card-quantity" role="status" aria-label={quantity+' en tu carrito'}><span className="card-sr-only">{quantity} en tu carrito</span><span aria-hidden="true">{quantity}</span></span>
     <button ref={plusRef} type="button" disabled={limit||!editable} aria-label={limit?'Límite alcanzado de '+product.nombre:'Aumentar cantidad de '+product.nombre} onClick={()=>changeQuantity(product.id,quantity+1,Number(product.stock))}><StoreIcon name="plus" size={18}/>{limit&&<span className="card-sr-only">Límite alcanzado</span>}</button>
   </div>:<button ref={addRef} type="button" className="card-buy button button-primary" aria-label={'Añadir '+product.nombre+' al carrito'} onClick={()=>{focusAfter.current=true;add(product)}}><StoreIcon name="cart-plus" size={20}/><span>Añadir</span><span className="card-sr-only"> al carrito</span></button>}
 </div>
}
