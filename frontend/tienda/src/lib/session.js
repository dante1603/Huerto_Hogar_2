import {ROLE_ADMIN,ROLE_CLIENTE,ROLE_VENDEDOR} from './roles.js'

// Tokens de acceso y renovación limitados a esta pestaña; no es almacenamiento HttpOnly.
const SESSION_KEY='huertohogar-v4-sesion-v1'
const roles=new Set([ROLE_ADMIN,ROLE_CLIENTE,ROLE_VENDEDOR])
const validId=value=>Number.isSafeInteger(value)&&value>0
const validAccess=value=>typeof value==='string'&&value.trim().length>0
const validRefresh=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value)
export function hasRefresh(session,now=Date.now()) {
  return validRefresh(session?.refreshToken)&&Number.isFinite(session.refreshExpiresAt)&&session.refreshExpiresAt>now
}
export function readSession(storage=globalThis.sessionStorage) {
  try {
    const raw=storage.getItem(SESSION_KEY)
    if(!raw)return null
    const value=JSON.parse(raw)
    if(!value||!validAccess(value.accessToken)||!validId(value.idUsuario)||!roles.has(value.rolUsuario)||
       !Number.isFinite(value.expiresAt)||(value.expiresAt<=Date.now()&&!hasRefresh(value))) {
      storage.removeItem(SESSION_KEY)
      return null
    }
    return value
  }catch{
    try{storage.removeItem(SESSION_KEY)}catch{}
    return null
  }
}
export function saveSession(data,storage=globalThis.sessionStorage) {
  if(!data||!validAccess(data.accessToken)||!validId(data.idUsuario)||!roles.has(data.rolUsuario)||
      !Number.isFinite(data.expiresInSeconds)||data.expiresInSeconds<=0)throw new Error('La respuesta de autenticación no es válida.')
  const now=Date.now()
  const refresh=validRefresh(data.refreshToken)&&Number.isFinite(data.refreshExpiresInSeconds)&&data.refreshExpiresInSeconds>0
  const session={accessToken:data.accessToken,idUsuario:data.idUsuario,rolUsuario:data.rolUsuario,expiresAt:now+data.expiresInSeconds*1000,
    ...(refresh?{refreshToken:data.refreshToken,refreshExpiresAt:now+data.refreshExpiresInSeconds*1000}:{})}
  storage.setItem(SESSION_KEY,JSON.stringify(session))
  return session
}
export function clearSession(storage=globalThis.sessionStorage) {
  try{storage.removeItem(SESSION_KEY)}catch{}
}
export function matchesIdentity(session,profile) {
  return !!session&&profile?.idUsuario===session.idUsuario&&profile.rolUsuario===session.rolUsuario
}
