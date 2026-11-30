import { Link, Navigate, Route, Routes, useParams } from 'react-router-dom'
import Gestion from '../pages/Gestion.jsx'
import Inicio from '../pages/Inicio.jsx'
import Productos from '../pages/Productos.jsx'
import ProductoDetalle from '../pages/ProductoDetalle.jsx'
import Carrito from '../pages/Carrito.jsx'
import MisPedidos from '../pages/MisPedidos.jsx'
import PedidoDetalle from '../pages/PedidoDetalle.jsx'
import Nosotros from '../pages/Nosotros.jsx'
import Acceso from '../pages/Acceso.jsx'
import AccessibilityPreferences from '../components/layout/AccessibilityPreferences.jsx'
import ConsultaProductos from '../pages/ConsultaProductos.jsx'
import AdministracionProductos from '../pages/AdministracionProductos.jsx'
import AdministracionUsuarios from '../pages/AdministracionUsuarios.jsx'
import { activeRole, canAccessRoute, canAddToCart, homeForRole, ROLE_ADMIN, ROLE_VENDEDOR } from '../lib/roles.js'

function OrderRoute({session}) {
  const {id}=useParams()
  return <PedidoDetalle key={id} session={session}/>
}

function Restricted({ role, path, children }) {
  if (canAccessRoute(role, path)) return children
  return <section className="panel" role="alert">
    <h1>Acceso restringido</h1>
    <p>Esta función no está disponible para tu perfil. No se ejecutó ninguna operación.</p>
    <Link className="button button-primary" to={homeForRole(role)}>Volver a mi área</Link>
  </section>
}

export default function AppRoutes({
  products, loading, error, reload, cart, add, remove, changeQuantity,
  session, onOrdered, onAuthenticated, onLogout,
}) {
  const role = activeRole(session)
  const allowedAdd = canAddToCart(role) ? add : null
  const catalogProps = { products, loading, error, cart, add: allowedAdd, changeQuantity: allowedAdd ? changeQuantity : null, retry: () => reload() }

  return (
    <Routes>
      <Route path="/" element={role === ROLE_VENDEDOR || role === ROLE_ADMIN
        ? <Navigate replace to={homeForRole(role)} />
        : <Inicio {...catalogProps} />} />
      <Route path="/productos" element={
        <Restricted role={role} path="/productos"><Productos {...catalogProps} /></Restricted>
      } />
      <Route path="/productos/:id" element={<Restricted role={role} path="/productos"><ProductoDetalle {...catalogProps}/></Restricted>} />
      <Route path="/nosotros" element={
        <Restricted role={role} path="/nosotros"><Nosotros /></Restricted>
      } />
      <Route path="/carrito" element={
        <Restricted role={role} path="/carrito">
          <Carrito cart={cart} products={products} loading={loading} error={error} reload={reload} remove={remove} changeQuantity={changeQuantity}
            session={session} onOrdered={onOrdered} />
        </Restricted>
      } />
      <Route path="/pedidos" element={
        <Restricted role={role} path="/pedidos"><MisPedidos session={session} /></Restricted>
      } />
      <Route path="/pedidos/:id" element={
        <Restricted role={role} path="/pedidos"><OrderRoute session={session} /></Restricted>
      } />
      <Route path="/gestion" element={<Restricted role={role} path="/gestion"><Gestion session={session} products={products} loading={loading} error={error} reload={reload}/></Restricted>} />
      <Route path="/consulta" element={
        <Restricted role={role} path="/consulta">
          <ConsultaProductos products={products} loading={loading} error={error} retry={() => reload()} />
        </Restricted>
      } />
      <Route path="/administracion" element={
        <Restricted role={role} path="/administracion">
          <AdministracionProductos session={session} products={products} loading={loading}
            error={error} reload={reload} />
        </Restricted>
      } />
      <Route path="/administracion/usuarios" element={
        <Restricted role={role} path="/administracion/usuarios">
          <AdministracionUsuarios key={session?.idUsuario} session={session} />
        </Restricted>
      } />
      <Route path="/preferencias" element={<AccessibilityPreferences/>}/>
      <Route path="/acceso" element={
        <Acceso session={session} onAuthenticated={onAuthenticated} onLogout={onLogout} />
      } />
      <Route path="*" element={
        <section className="panel"><h1>Esta ruta no existe</h1>
          <Link className="button button-quiet" to={homeForRole(role)}>Volver a mi área</Link></section>
      } />
    </Routes>
  )
}
