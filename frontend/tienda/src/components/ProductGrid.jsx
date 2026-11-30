import ProductCard from './ProductCard.jsx'
import AsyncState from './ui/AsyncState.jsx'

export default function ProductGrid({products,loading,error,add,changeQuantity,retry,filtered=false,cart=[]}) {
 if(loading||error||!products.length)return <AsyncState loading={loading} error={error} empty={!products.length} onRetry={retry} emptyText={filtered?'No encontramos productos con esos filtros.':'No hay productos publicados.'}/>
 return <div className="market-grid">{products.map(product=><ProductCard key={product.id} product={product} add={add} changeQuantity={changeQuantity} quantity={cart.find(item=>item.id===product.id)?.cantidad||0}/>)}</div>
}
