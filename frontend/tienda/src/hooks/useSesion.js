import {useCallback,useEffect,useRef,useState} from 'react'
import {renovarSesion,revocarSesion,verificarSesion} from '../lib/client.js'
import {subscribeAuthFailure} from '../lib/auth-events.js'
import {clearSession,readSession,saveSession,hasRefresh,matchesIdentity} from '../lib/session.js'

export function useSesion() {
  const [session,setSession]=useState(()=>readSession())
  const [status,setStatus]=useState(()=>session?'checking':'ready')
  const [message,setMessage]=useState('')
  const [profile,setProfile]=useState(null)
  const [retry,setRetry]=useState(0)
  const current=useRef(session)
  const flight=useRef(null)
  const change=useCallback((next,nextStatus='ready')=>{
    if(!next || current.current?.idUsuario!==next.idUsuario || current.current?.rolUsuario!==next.rolUsuario)setProfile(null)
    current.current=next;setSession(next);setStatus(nextStatus);setMessage('')
  },[])
  const onAuthenticated=useCallback(data=>change(saveSession(data)),[change])
  const logout=useCallback(()=>{
    const refresh=current.current?.refreshToken
    clearSession();change(null)
    if(refresh)revocarSesion(refresh).catch(()=>{})
  },[change])
  // Una sola comprobación o rotación por sesión, incluso bajo StrictMode.
  const verify=useCallback((snapshot,renew=false,force=false)=>{
    if(!snapshot||current.current!==snapshot)return Promise.resolve()
    if(flight.current?.snapshot===snapshot)return flight.current.promise
    if(force)setStatus('checking')
    const promise=(async()=>{
      try{
        if(renew||snapshot.expiresAt<=Date.now()){
          if(!hasRefresh(snapshot)){logout();return}
          const updated=await renovarSesion(snapshot.refreshToken)
          if(current.current!==snapshot)return
          if(updated?.idUsuario!==snapshot.idUsuario){logout();return}
          change(saveSession(updated))
        }else{
          const profile=await verificarSesion(snapshot.idUsuario,snapshot.accessToken)
          if(current.current!==snapshot)return
          if(!matchesIdentity(snapshot,profile)){logout();return}
          setProfile({idUsuario:profile.idUsuario,rolUsuario:profile.rolUsuario,nombreUsuario:typeof profile.nombreUsuario==='string'?profile.nombreUsuario:'',emailUsuario:typeof profile.emailUsuario==='string'?profile.emailUsuario:''})
          setStatus('ready');setMessage('')
        }
      }catch(err){
        if(current.current!==snapshot)return
        if([400,401,403,404].includes(err.status)){logout();return}
        // No confundir caída de red con una cuenta revocada. No mostrar datos privados sin verificar.
        setStatus('blocked');setMessage('No se pudo comprobar tu sesión. Revisa la conexión y reintenta.')
      }finally{
        if(flight.current?.snapshot===snapshot)flight.current=null
      }
    })()
    flight.current={snapshot,promise}
    return promise
  },[change,logout])
  useEffect(()=>{
    if(!session)return
    // Una sesión restaurada se contrasta con Usuarios antes de montar páginas privadas.
    const needsRenewal=hasRefresh(session)&&session.expiresAt-Date.now()<=45000
    verify(session,needsRenewal,false)
    let timer, cancelled=false
    const schedule=()=>{
      if(cancelled||current.current!==session)return
      if(!hasRefresh(session)){
        timer=window.setTimeout(()=>{if(current.current===session)logout()},Math.max(0,session.expiresAt-Date.now()))
        return
      }
      timer=window.setTimeout(async()=>{
        if(flight.current?.snapshot===session){
          await flight.current.promise
          if(!cancelled&&current.current===session)schedule()
          return
        }
        await verify(session,true,session.expiresAt<=Date.now())
        // Un error transitorio queda en pantalla de reintento; no hacer un bucle de rotación.
      },Math.max(1000,session.expiresAt-Date.now()-45000))
    }
    schedule()
    return()=>{cancelled=true;window.clearTimeout(timer)}
  },[session,retry,verify,logout])
  useEffect(()=>{
    const unsubscribe=subscribeAuthFailure(({token,status:code})=>{
      const snapshot=current.current
      if(snapshot?.accessToken!==token)return
      if(code===401&&flight.current?.snapshot!==snapshot){
        if(hasRefresh(snapshot))verify(snapshot,true,snapshot.expiresAt<=Date.now())
        else logout()
      }else if(code===403)verify(snapshot,false,false)
    })
    const focus=()=>{const snapshot=current.current;if(snapshot)verify(snapshot,hasRefresh(snapshot)&&snapshot.expiresAt-Date.now()<=45000,false)}
    window.addEventListener('focus',focus)
    return()=>{unsubscribe();window.removeEventListener('focus',focus)}
  },[verify,logout])
  const retrySession=useCallback(()=>{setStatus('checking');setRetry(n=>n+1)},[])
  const verifiedProfile=matchesIdentity(session,profile)?profile:null
  return {session,profile:verifiedProfile,onAuthenticated,logout,status,message,retrySession}
}
