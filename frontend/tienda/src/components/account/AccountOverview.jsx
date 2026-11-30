import {Link} from 'react-router-dom'
import {activeRole,canAccessRoute,ROLE_CLIENTE,ROLE_ADMIN} from '../../lib/roles.js'
import StoreIcon from '../ui/StoreIcon.jsx'

export const roleLabels={CLIENTE:'Cliente',VENDEDOR:'Vendedor',ADMINISTRADOR:'Administrador'}
export default function AccountOverview({session,onLogout}) {
  const role=activeRole(session)
  const profile=session.profile
  const name=profile?.nombreUsuario?.trim() || roleLabels[role]
  const email=profile?.emailUsuario?.trim()
  const actions=[
    ['/pedidos',role===ROLE_CLIENTE?'Mis pedidos':'Pedidos','Consulta tus pedidos y comprobantes.', 'cart'],
    ['/carrito','Mi carrito','Revisa tus productos antes de comprar.','cart-plus'],
    ['/productos','Explorar tienda','Consulta el catálogo de productos.','fruit'],
    ['/gestion','Panel de trabajo','Accede a tus herramientas de gestión.','menu'],
    [role===ROLE_ADMIN?'/administracion':'/consulta','Inventario','Consulta los productos disponibles.','vegetables'],
    ['/administracion/usuarios','Usuarios','Administra las cuentas y permisos.','account']
  ].filter(([path])=>canAccessRoute(role,path))
  return <section className="account-page">
    <header className="account-hero">
      <span className="account-avatar"><StoreIcon name="account" size={38}/></span>
      <div><p className="account-kicker">Mi cuenta · Sesión activa</p><h1>{name}</h1><p className="account-role">{roleLabels[role]}</p></div>
    </header>
    <div className="account-grid">
      <section className="panel account-profile"><h2>Datos de mi cuenta</h2>
        <dl className="account-facts"><div><dt>Nombre</dt><dd>{profile?.nombreUsuario || 'No disponible'}</dd></div><div><dt>Correo electrónico</dt><dd>{email || 'No disponible'}</dd></div><div><dt>Tipo de cuenta</dt><dd>{roleLabels[role]}</dd></div></dl>
        <button type="button" className="button button-quiet account-logout" onClick={onLogout}>Cerrar sesión</button>
      </section>
      <section className="panel account-actions"><h2>{role===ROLE_CLIENTE?'Mi actividad':'Herramientas de trabajo'}</h2>
        <div className="account-action-list">{actions.map(([path,label,description,icon])=><Link className="account-action" key={path} to={path}><span className="account-action-icon"><StoreIcon name={icon}/></span><span><strong>{label}</strong><small>{description}</small></span><span aria-hidden="true" className="account-arrow">›</span></Link>)}</div>
      </section>
    </div>
  </section>
}
