import {Link} from 'react-router-dom'
import {activeRole,canAccessRoute} from '../../lib/roles.js'
import {BrandMark} from '../ui/BrandArt.jsx'

export default function SiteFooter({session}) {
 return <footer className="site-footer"><div className="shell footer-inner">
   <span className="footer-brand"><BrandMark/> HuertoHogar</span>
   {canAccessRoute(activeRole(session),'/nosotros')&&<Link className="text-link" to="/nosotros">Acerca de la tienda</Link>}
   <Link className="text-link" to="/preferencias">Accesibilidad y apariencia</Link>
   <a className="text-link" href="/licenses/catalog-lab.html">Créditos del catálogo ampliado</a>
   <span>Proyecto académico · Desarrollo Fullstack II</span>
 </div></footer>
}
