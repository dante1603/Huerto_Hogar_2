const listeners = new Set()
export function subscribeAuthFailure(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function notifyAuthFailure(token, status) {
  if (!token || ![401,403].includes(status)) return
  for (const listener of listeners) listener({token,status})
}
