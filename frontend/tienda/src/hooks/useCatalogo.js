import {useCallback,useEffect,useRef,useState} from 'react'
import {fetchProductos} from '../lib/client.js'

export function useCatalogo() {
  const [products,setProducts]=useState([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const controller=useRef(null)
  const reload=useCallback(async()=>{
    controller.current?.abort()
    const next=new AbortController()
    controller.current=next
    setLoading(true);setError('')
    try {
      const data=await fetchProductos({signal:next.signal})
      if(next.signal.aborted)return null
      setProducts(data)
      return data
    } catch(err) {
      if(!next.signal.aborted)setError(err.message||'No se pudo cargar el catálogo.')
      return null
    } finally {
      if(!next.signal.aborted)setLoading(false)
    }
  },[])
  useEffect(()=>{reload();return()=>controller.current?.abort()},[reload])
  return {products,loading,error,reload}
}
