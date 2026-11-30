export const CATEGORIES=Object.freeze(['Frutas Frescas','Verduras Orgánicas','Productos Orgánicos','Productos Lácteos'])
const normal=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function filterProducts(products,category,query) {
  const term=normal(query)
  return products.filter(p=>(category==='Todos'||p.categoria===category)&&
    [p.nombre,p.sku,p.descripcion].some(value=>normal(value).includes(term)))
}
export function productCategories(products) {
  return ['Todos',...new Set([...CATEGORIES,...products.map(p=>p.categoria).filter(Boolean)])]
}

// Curaduría descriptiva: categorías reales y disponibilidad, nunca popularidad inventada.
export function homeCollections(products) {
  const available=products.filter(p=>p.stock>0)
  const categories=productCategories(available).filter(c=>c!=='Todos')
  const groups=categories.map(category=>({category,products:available.filter(p=>p.categoria===category)})).filter(g=>g.products.length)
  const uncategorized=available.filter(p=>!p.categoria)
  if(uncategorized.length)groups.push({category:null,products:uncategorized})
  return groups
}
