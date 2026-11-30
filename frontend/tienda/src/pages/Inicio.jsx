import {useState} from 'react'
import {Link} from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import ProductRail from '../components/ui/ProductRail.jsx'
import AsyncState from '../components/ui/AsyncState.jsx'
import {CATEGORIES,homeCollections} from '../lib/catalog.js'
import {catalogPath} from '../lib/store-navigation.js'

import {CategoryArt} from '../components/ui/BrandArt.jsx'
export default function Inicio({products,loading,error,add,changeQuantity,retry,cart=[]}) {
 const [imageFailed,setImageFailed]=useState(false)
 const collections=homeCollections(products)
 function card(product,variant) {
   return <ProductCard key={product.id} product={product} add={add} changeQuantity={changeQuantity} quantity={cart.find(item=>item.id===product.id)?.cantidad||0} variant={variant}/>
 }
 return <>
  <section className="market-hero">
    <div><h1>Productos frescos para tu hogar</h1><p>Frutas, verduras y alimentos del campo.</p><Link className="button button-primary" to="/productos">Ver catálogo</Link></div>
    <div className="market-hero-photo">{!imageFailed&&<img src="/img/huerto.webp" alt="Huerto y productos agrícolas" decoding="async" fetchPriority="high" onError={()=>setImageFailed(true)}/>}</div>
  </section>
  <section className="market-section"><h2>Compra por categoría</h2><div className="category-tiles">{CATEGORIES.map(category=><Link key={category} to={catalogPath('',category)} className="category-tile"><CategoryArt category={category}/><strong>{category}</strong></Link>)}</div></section>
  {(loading||error||!collections.length)?<section className="market-section"><h2>Productos disponibles</h2><AsyncState loading={loading} error={error} empty={!collections.length} onRetry={retry} emptyText="No hay productos con existencias disponibles."/><Link className="text-link" to="/productos">Ver catálogo completo</Link></section>:collections.map(({category,products:items},index)=><section className="market-section home-collection" key={category||'sin-categoria'} aria-labelledby={'collection-'+index}>
    <ProductRail label={category||'Otros productos'} headingId={'collection-'+index} allHref={category?catalogPath('',category):'/productos'} variant={index===0?'featured':index%2===0?'compact':'standard'}>
      {items.map(p=>card(p,'visual'))}
    </ProductRail>
  </section>)}
 </>
}
