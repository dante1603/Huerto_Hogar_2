import {useState} from 'react'
import {Link,NavLink,useLocation,useNavigate} from 'react-router-dom'
import {activeRole,homeForRole,canAccessRoute,ROLE_CLIENTE,ROLE_ADMIN} from '../../lib/roles.js'
import {catalogPath,catalogFilters} from '../../lib/store-navigation.js'
import StoreIcon from '../ui/StoreIcon.jsx'
import {BrandMark} from '../ui/BrandArt.jsx'
import {roleLabels} from '../account/AccountOverview.jsx'

function SearchBar({initialQuery}) {
 const [query,setQuery]=useState(initialQuery)
 const navigate=useNavigate()
 return <form className="store-search" role="search" onSubmit={e=>{e.preventDefault();navigate(catalogPath(query))}}>
   <input type="search" aria-label="Buscar productos" placeholder="Buscar frutas, verduras y más…" value={query} onChange={e=>setQuery(e.target.value)}/>
   <button type="submit" aria-label="Buscar"><StoreIcon name="search"/></button>
 </form>
}

export default function SiteHeader({session,cartCount}) {
 const role=activeRole(session)
 const name=session?.profile?.nombreUsuario?.trim().split(/\s+/)[0] || roleLabels[role]
 const location=useLocation()
 const [openAt,setOpenAt]=useState(null)
 const open=openAt===location.key
 const shop=canAccessRoute(role,'/productos')
 const cart=canAccessRoute(role,'/carrito')
 const query=location.pathname.startsWith('/productos')?catalogFilters(location.search).query:''
 const items=[
  ['/gestion','Panel'],['/productos','Productos'],
  ['/consulta','Inventario'],['/administracion','Inventario'],['/administracion/usuarios','Usuarios'],
  ['/pedidos',role===ROLE_CLIENTE?'Mis pedidos':'Pedidos']
 ].filter(([path])=>canAccessRoute(role,path)&&!(role===ROLE_ADMIN&&path==='/consulta'))
 if(role===ROLE_ADMIN)items.sort((a,b)=>['/gestion','/administracion','/pedidos','/administracion/usuarios','/productos'].indexOf(a[0])-['/gestion','/administracion','/pedidos','/administracion/usuarios','/productos'].indexOf(b[0]))
 return <header className="site-header store-header">
  <div className="shell store-top">
    <Link className="brand" to={homeForRole(role)} aria-label="HuertoHogar, inicio"><BrandMark/><span><strong>HuertoHogar</strong></span></Link>
    {shop&&<SearchBar key={location.key} initialQuery={query}/>}
    <div className="store-shortcuts">
      <NavLink className={'store-shortcut account-shortcut'+(role?' is-signed-in':'')} to="/acceso" aria-label={role?'Mi cuenta, '+name+', '+roleLabels[role]:'Iniciar sesión'}><span className="shortcut-avatar"><StoreIcon name="account"/>{role&&<i aria-hidden="true"/>}</span><span className="shortcut-account-copy"><strong>{role?name:'Ingresar'}</strong><small>{role?'Mi cuenta':'Iniciar sesión'}</small></span></NavLink>
      {cart&&<NavLink className="store-shortcut cart-shortcut" to="/carrito" aria-label={'Carrito, '+cartCount+' unidades'}><StoreIcon name="cart"/><span>Carrito</span><b className="count">{cartCount}</b></NavLink>}
      <button className="store-menu" type="button" aria-controls="main-nav" aria-expanded={open} aria-label={open?'Cerrar menú':'Abrir menú'} onClick={()=>setOpenAt(open?null:location.key)}><StoreIcon name={open?'close':'menu'}/></button>
    </div>
  </div>
  <div className="store-nav-wrap"><div className="shell store-nav-row"><nav id="main-nav" className={'nav-links store-nav'+(open?' is-open':'')} aria-label="Navegación principal">
    {items.map(([path,label])=><NavLink key={path} to={path} end={path==='/'||path==='/administracion'} onClick={()=>setOpenAt(null)}>{role===ROLE_ADMIN&&path==='/productos'?'Ver tienda':label}</NavLink>)}
  <NavLink to="/preferencias" onClick={()=>setOpenAt(null)}>Accesibilidad y apariencia</NavLink>
  </nav></div></div>
 </header>
}
