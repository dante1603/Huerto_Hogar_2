import StoreIcon from './StoreIcon.jsx'
const categoryIcons={'Frutas Frescas':'fruit','Verduras Orgánicas':'vegetables','Productos Orgánicos':'organic','Productos Lácteos':'dairy'}
export function BrandMark(){return <span className="brand-mark" aria-hidden="true"><StoreIcon name="brand" size={24}/></span>}
export function CategoryArt({category}){return <span className="category-art" aria-hidden="true"><StoreIcon name={categoryIcons[category]||'vegetables'} size={24}/></span>}
