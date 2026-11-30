import {stockStatus} from '../../lib/operations.js'
export function StockLabel({product}) {
 const state=stockStatus(product)
 return <span className={'ops-stock ops-stock-'+state}>{({agotado:'Agotado',critico:'Stock crítico',disponible:'Disponible'})[state]}</span>
}
export function InventoryFilters({query,setQuery,status,setStatus,shown,total,disabled=false}) {
 return <div className="ops-filter"><label>Buscar inventario<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nombre, SKU, categoría u origen" disabled={disabled}/></label><label>Existencias<select value={status} onChange={e=>setStatus(e.target.value)} disabled={disabled}><option value="todos">Todos</option><option value="critico">Stock crítico</option><option value="agotado">Agotados</option><option value="disponible">Disponibles</option></select></label><p className="small ops-result" role="status">{shown} de {total} productos</p></div>
}
