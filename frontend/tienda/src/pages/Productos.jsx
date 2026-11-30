import {useSearchParams} from 'react-router-dom'
import ProductGrid from '../components/ProductGrid.jsx'
import {filterProducts,productCategories} from '../lib/catalog.js'
import {catalogFilters} from '../lib/store-navigation.js'

export default function Productos({products,loading,error,add,changeQuantity,retry,cart}) {
 const [params,setParams]=useSearchParams()
 const {query,category}=catalogFilters(params)
 const filtered=filterProducts(products,category,query)
 const categories=productCategories(products)
 const clear=()=>setParams({})
 const choose=value=>{const next=new URLSearchParams(params);if(value==='Todos')next.delete('categoria');else next.set('categoria',value);setParams(next)}
 return <section className="catalog-page">
   <div className="catalog-heading"><div><h1>{query?'Resultados para “'+query+'”':category==='Todos'?'Todos los productos':category}</h1>{!loading&&!error&&<p role="status" className="small">{filtered.length} {filtered.length===1?'producto':'productos'}</p>}</div>{!loading&&!error&&<button className="text-button catalog-refresh" type="button" onClick={retry}>Actualizar</button>}</div>
   <div className="catalog-layout">
     <aside className="catalog-filters" aria-label="Filtrar por categoría"><h2>Categorías</h2><div className="category-list">{categories.map(c=><button key={c} className={'category-option'+(c===category?' selected':'')} type="button" aria-pressed={c===category} onClick={()=>choose(c)}>{c}{!loading&&!error&&<span>{filterProducts(products,c,query).length}</span>}</button>)}</div></aside>
     <div className="catalog-results">
       {(category!=='Todos'||query)&&<div className="applied-filters">{category!=='Todos'&&<button className="chip" onClick={()=>choose('Todos')} type="button">{category} ×</button>}{query&&<button className="chip" type="button" onClick={()=>{const next=new URLSearchParams(params);next.delete('q');setParams(next)}}>“{query}” ×</button>}{category!=='Todos'&&query&&<button className="text-button" type="button" onClick={clear}>Limpiar filtros</button>}</div>}
       {!loading&&!error&&!filtered.length&&(category!=='Todos'||query)&&<button className="button button-quiet clear-empty" type="button" onClick={clear}>Ver todos los productos</button>}
       <ProductGrid products={filtered} filtered={category!=='Todos'||!!query} loading={loading} error={error} add={add} changeQuantity={changeQuantity} retry={retry} cart={cart}/>
     </div>
   </div>
 </section>
}
