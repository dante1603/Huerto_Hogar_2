export function catalogPath(query='',category='Todos') {
  const params=new URLSearchParams()
  if(query.trim())params.set('q',query.trim())
  if(category&&category!=='Todos')params.set('categoria',category)
  return '/productos'+(params.size?'?'+params.toString():'')
}
export function catalogFilters(search) {
  const params=new URLSearchParams(search)
  return {query:params.get('q')||'',category:params.get('categoria')||'Todos'}
}
export function detailPath(id,search='') {
  const {query,category}=catalogFilters(search)
  return '/productos/'+id+catalogPath(query,category).slice('/productos'.length)
}
