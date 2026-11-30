import {useEffect} from 'react'
import {useBlocker} from 'react-router-dom'

export function useDraftGuard(dirty) {
  const blocker=useBlocker(({currentLocation,nextLocation})=>dirty&&(
    currentLocation.pathname!==nextLocation.pathname||currentLocation.search!==nextLocation.search))
  useEffect(()=>{
    if(blocker.state!=='blocked')return
    if(window.confirm('Tienes cambios sin guardar. ¿Salir y descartarlos?'))blocker.proceed()
    else blocker.reset()
  },[blocker])
  useEffect(()=>{
    if(!dirty)return
    const warn=event=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return()=>window.removeEventListener('beforeunload',warn)
  },[dirty])
}
