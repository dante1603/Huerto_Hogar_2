import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {Link,useLocation,useNavigationType} from 'react-router-dom'
import {mergeGuestCart} from './lib/guest-cart.js'
import AppRoutes from './app/AppRoutes.jsx'
import SiteFooter from './components/layout/SiteFooter.jsx'
import SiteHeader from './components/layout/SiteHeader.jsx'
import { activeRole, ROLE_CLIENTE } from './lib/roles.js'
import { cartKey, readCart, writeCart } from './lib/cart.js'
import { useCarrito } from './hooks/useCarrito.js'
import { useCatalogo } from './hooks/useCatalogo.js'
import { useSesion } from './hooks/useSesion.js'

export default function App() {
  const { session, profile, onAuthenticated, logout, status, message, retrySession } = useSesion()
  const [loginNotice,setLoginNotice]=useState('')
  const authenticated = useCallback(data => {
    setLoginNotice('')
    onAuthenticated(data)
    if (data.rolUsuario === ROLE_CLIENTE) {
      let storage
      try{storage=window.localStorage}catch{setLoginNotice('No se pudo recuperar el carrito de invitado en este navegador.');return}
      const guest=readCart(storage)
      const key=cartKey(data.idUsuario)
      if(guest.length){
        const account=readCart(storage,key)
        const {merged,remaining}=mergeGuestCart(account,guest)
        if(writeCart(storage,merged,key)){
          if(!writeCart(storage,remaining)){
            const restored=writeCart(storage,account,key)
            setLoginNotice(restored?'No se pudo trasladar tu carrito. Se conservó como invitado.':'No se pudo actualizar el carrito de invitado. Revisa las cantidades.')
          }
          else if(remaining.length)setLoginNotice('Parte del carrito supera los límites de compra y quedó en el carrito de invitado.')
          else setLoginNotice('Tu carrito está listo.')
        }else setLoginNotice('No se pudo trasladar tu carrito. Se conservó como invitado.')
      }
    }
  },[onAuthenticated])
  if(session && (status!=='ready' || !activeRole(session))) return <main className="shell page" id="main-content" tabIndex={-1}><section className="panel"><h1>Comprobar sesión</h1><p role={status==='blocked'?'alert':'status'}>{message||'Comprobando sesión…'}</p><div className="product-actions">{status==='blocked'&&<button type="button" className="button button-primary" onClick={retrySession}>Reintentar</button>}<button type="button" className="button button-quiet" onClick={logout}>Cerrar sesión</button></div></section></main>
  const identity = activeRole(session) ? String(session.idUsuario)+':'+session.rolUsuario : 'guest'
  return <AppContent key={identity} session={session ? {...session, profile} : null} onAuthenticated={authenticated} logout={logout} initialNotice={session?loginNotice:''}/>
}

function AppContent({session,onAuthenticated,logout,initialNotice}) {
  const [notice, setNotice] = useState(initialNotice)
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),5000);return()=>clearTimeout(timer)},[notice])
  const location=useLocation()
  const navigationType=useNavigationType()
  const { products, loading, error, reload } = useCatalogo()
  const previousLocation=useRef(null)
  const pendingNavigation=useRef(null)
  useLayoutEffect(()=>{
    const previous=previousLocation.current
    previousLocation.current=location
    if(!previous||previous.pathname!==location.pathname){
      const restore=location.pathname==='/productos' ? (location.state?.restoreCatalog || (navigationType==='POP' ? previous?.state?.catalogReturn : null)) : null
      pendingNavigation.current=location.hash?null:{key:location.key,restore,pop:navigationType==='POP'}
    }
    const pending=pendingNavigation.current
    if(!pending||pending.key!==location.key)return
    if(location.pathname.startsWith('/productos')&&loading)return
    pendingNavigation.current=null
    const target=pending.restore&&document.getElementById('product-link-'+pending.restore.productId)
    const heading=document.querySelector('#main-content h1')||document.getElementById('main-content')
    if(target){target.focus({preventScroll:true});window.scrollTo(0,pending.restore.scrollY)}
    else if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});if(!pending.pop)window.scrollTo(0,0)}
  },[location,navigationType,loading])
  const notifyAdded = useCallback(message => setNotice(message), [])
  const { cart, add, remove, changeQuantity, clear, cartCount, storageFailed, retryStorage } = useCarrito(notifyAdded, session?.rolUsuario === ROLE_CLIENTE ? session.idUsuario : undefined)
  const ordered = useCallback(purchased => {
    clear(purchased)
    setNotice('')
    reload()
  }, [clear, reload])

  return (
    <div className="app">
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      <SiteHeader session={session} cartCount={cartCount} />
      <main className="shell page" id="main-content" tabIndex={-1}>
        {notice && <div className="notice store-toast" role="status"><span>{notice}</span>{notice==='Producto añadido al carrito'&&<Link className="text-link" to="/carrito">Ver carrito</Link>}<button type="button" onClick={() => setNotice('')} aria-label="Cerrar aviso">×</button></div>}
        {storageFailed&&<div className="notice" role="alert"><span>No se pudo guardar el carrito en este navegador. Podrías perderlo al salir o iniciar sesión.</span><button className="text-button storage-retry" type="button" onClick={retryStorage}>Reintentar guardado</button></div>}
        <AppRoutes
          products={products}
          loading={loading}
          error={error}
          reload={reload}
          cart={cart}
          add={add}
          remove={remove}
          changeQuantity={changeQuantity}
          session={session}
          onOrdered={ordered}
          onAuthenticated={onAuthenticated}
          onLogout={logout}
        />
      </main>
      <SiteFooter session={session}/>
    </div>
  )
}
