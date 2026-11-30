import FormField from '../components/ui/FormField.jsx'
import {useDraftGuard} from '../hooks/useDraftGuard.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { listarUsuarios, crearUsuarioAdmin, actualizarUsuarioAdmin, desactivarUsuarioAdmin } from '../lib/client.js'
import {useSearchParams} from 'react-router-dom'
import {filterUsers} from '../lib/operations.js'
import './admin.css'

const EMPTY = { nombreUsuario:'', rutUsuario:'', emailUsuario:'', direccionUsuario:'', contrasena:'', rolUsuario:'CLIENTE', activo:true }
const ROLES = ['CLIENTE','VENDEDOR','ADMINISTRADOR']

export default function AdministracionUsuarios({ session }) {
  const [formOpen,setFormOpen]=useState(false)
  const [listError,setListError]=useState('')
  const [users,setUsers] = useState([])
  const [params,setParams]=useSearchParams()
  const [query,setQuery]=useState('')
  const [roleFilter,setRoleFilter]=useState('todos')
  const stateFilter=['activos','inactivos'].includes(params.get('estado'))?params.get('estado'):'todos'
  const visible=filterUsers(users,query,roleFilter,stateFilter)
  const [draft,setDraft] = useState({...EMPTY})
  const [id,setId] = useState(null)
  const [busy,setBusy] = useState(false)
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const requestVersion = useRef(0)
  const mutation = useRef(false)
  const token = session.accessToken
  const own = id !== null && String(id) === String(session.idUsuario)

  const reload = useCallback(async () => {
    const version = ++requestVersion.current
    setLoading(true)
    setListError('')
    try {
      const list = await listarUsuarios(token)
      if (version === requestVersion.current) setUsers(list)
    } catch (cause) {
      if (version === requestVersion.current) {
        setListError(cause.message || 'No se pudieron consultar los usuarios.')
      }
    } finally {
      if (version === requestVersion.current) setLoading(false)
    }
  }, [token])
  useEffect(() => {
    reload()
    return () => { ++requestVersion.current }
  }, [reload])

  function reset() { setFormOpen(false);setId(null);setDraft({...EMPTY});setError('') }
  const formRef=useRef(null)
  const newButton=useRef(null)
  const opener=useRef(null)
  const original=useRef(JSON.stringify(EMPTY))
  const dirty=formOpen&&JSON.stringify(draft)!==original.current
  useDraftGuard(dirty)
  useEffect(()=>{if(formOpen){formRef.current?.scrollIntoView({block:'start'});formRef.current?.querySelector('input')?.focus({preventScroll:true})}},[formOpen,id])
  function create(){reset();opener.current=null;original.current=JSON.stringify(EMPTY);setNotice('');setFormOpen(true)}
  function cancel(){
    if(dirty&&!window.confirm('¿Descartar los cambios sin guardar?'))return
    const trigger=opener.current
    reset()
    requestAnimationFrame(()=>{(trigger?.isConnected?trigger:newButton.current)?.focus()})
  }
  function edit(u,event) {
    opener.current=event.currentTarget
    setFormOpen(true)
    setId(u.idUsuario)
    const initial={...EMPTY,nombreUsuario:u.nombreUsuario,emailUsuario:u.emailUsuario,direccionUsuario:u.direccionUsuario,rolUsuario:u.rolUsuario,activo:u.activo}
    original.current=JSON.stringify(initial)
    setDraft(initial)
    setNotice(''); setError('')
  }
  const field = key => event => setDraft(d=>({...d,[key]:event.target.value}))

  async function submit(event) {
    event.preventDefault()
    if (mutation.current) return
    mutation.current = true
    setBusy(true); setError(''); setNotice('')
    try {
      const common = {nombreUsuario:draft.nombreUsuario.trim(),emailUsuario:draft.emailUsuario.trim(),direccionUsuario:draft.direccionUsuario.trim()}
      if (id === null) {
        if (new TextEncoder().encode(draft.contrasena).length > 72) throw new Error('La contraseña admite hasta 72 bytes.')
        await crearUsuarioAdmin({usuario:{...common,rutUsuario:draft.rutUsuario.trim(),contrasena:draft.contrasena},rolUsuario:draft.rolUsuario},token)
        setNotice('Usuario creado.')
      } else {
        await actualizarUsuarioAdmin(id,{...common,rolUsuario:draft.rolUsuario,activo:draft.activo},token)
        setNotice('Usuario actualizado.')
      }
      reset()
      await reload()
    } catch (cause) {
      setError(cause.message || 'No se pudo guardar. Actualiza la lista antes de reintentar.')
    } finally {
      setDraft(d=>({...d,contrasena:''}))
      mutation.current = false; setBusy(false)
    }
  }

  async function deactivate(u) {
    if (mutation.current || !window.confirm('¿Desactivar esta cuenta? Se conservarán sus registros y se revocará la renovación de sesión.')) return
    mutation.current = true
    setBusy(true); setError(''); setNotice('')
    try {
      await desactivarUsuarioAdmin(u.idUsuario,token)
      if (id === u.idUsuario) reset()
      setNotice('Cuenta desactivada. No podrá iniciar sesión ni renovar tokens.')
      await reload()
    } catch (cause) {
      setError(cause.message || 'No se pudo desactivar. Actualiza antes de reintentar.')
    } finally {
      mutation.current = false; setBusy(false)
    }
  }

  return <section className="admin-page">
    <div className="admin-heading"><h1>Usuarios</h1>{!formOpen&&<button ref={newButton} className="button button-primary" type="button" disabled={busy} onClick={create}>Nuevo usuario</button>}</div>
    {notice && <div className="notice" role="status">{notice}</div>}
    {error&&!formOpen&&<div className="panel error-panel" role="alert">{error}</div>}
    <div className={formOpen?"admin-layout":"admin-layout list-only"}>
      <div className="panel admin-list">
        <div className="admin-list-top"><h2>Usuarios registrados</h2><button type="button" className="button button-quiet" disabled={busy || loading} onClick={reload}>Actualizar</button></div>
        {loading && <p role="status">Consultando usuarios…</p>}{listError&&<p role="alert">{listError}</p>}
        {!loading && !listError && !users.length && <p>No hay usuarios disponibles para mostrar.</p>}
        {!loading&&!listError&&<div className="ops-filter"><label>Buscar usuarios<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nombre o correo" disabled={formOpen||busy}/></label><label>Rol<select value={roleFilter} onChange={e=>setRoleFilter(e.target.value)} disabled={formOpen||busy}><option value="todos">Todos</option>{ROLES.map(r=><option key={r} value={r}>{r}</option>)}</select></label><label>Estado<select value={stateFilter} onChange={e=>setParams(e.target.value==='todos'?{}:{estado:e.target.value},{replace:true})} disabled={formOpen||busy}><option value="todos">Todas</option><option value="activos">Activas</option><option value="inactivos">Inactivas</option></select></label><p className="small ops-result" role="status">{visible.length} de {users.length} usuarios</p></div>}
        {!loading&&!listError&&users.length>0&&!visible.length&&<p>No hay usuarios que coincidan con los filtros.</p>}
        {!loading && !listError && visible.map(u=><article className="admin-product-row" key={u.idUsuario}>
          <div className="admin-product-main"><strong>{u.nombreUsuario}</strong><small>{({CLIENTE:'Cliente',VENDEDOR:'Vendedor',ADMINISTRADOR:'Administrador'})[u.rolUsuario]} · {u.activo ? 'Activa' : 'Inactiva'}</small><span>{u.emailUsuario}</span></div>
          <div className="admin-row-actions">
            <button type="button" className="button button-quiet" disabled={busy||formOpen} onClick={event=>edit(u,event)}>Editar</button>
            {u.activo&&String(u.idUsuario)!==String(session.idUsuario)&&<button type="button" className="button button-danger" disabled={busy||formOpen} onClick={()=>deactivate(u)}>Desactivar</button>}
          </div>
        </article>)}
      </div>
      {formOpen&&<form ref={formRef} className="panel admin-form" onSubmit={submit}>
        <h2>{id===null ? 'Nuevo usuario' : 'Editar '+(users.find(u=>u.idUsuario===id)?.nombreUsuario||'usuario')}</h2>
        <FormField label="Nombre"><input required maxLength={120} value={draft.nombreUsuario} onChange={field('nombreUsuario')} disabled={busy}/></FormField>
        {id===null && <FormField label="RUT"><input required maxLength={12} value={draft.rutUsuario} onChange={field('rutUsuario')} disabled={busy}/></FormField>}
        <FormField label="Correo"><input required type="email" maxLength={180} value={draft.emailUsuario} onChange={field('emailUsuario')} disabled={busy || own}/></FormField>
        <FormField label="Dirección"><input required maxLength={240} value={draft.direccionUsuario} onChange={field('direccionUsuario')} disabled={busy}/></FormField>
        {id===null && <FormField label="Contraseña inicial"><input required type="password" autoComplete="new-password" minLength={8} maxLength={72} value={draft.contrasena} onChange={field('contrasena')} disabled={busy}/></FormField>}
        <FormField label="Rol"><select value={draft.rolUsuario} onChange={field('rolUsuario')} disabled={busy || own}>{ROLES.map(r=><option key={r} value={r}>{({CLIENTE:"Cliente",VENDEDOR:"Vendedor",ADMINISTRADOR:"Administrador"})[r]}</option>)}</select></FormField>
        {id!==null && <FormField label="Estado"><select value={String(draft.activo)} disabled={busy || own} onChange={e=>setDraft(d=>({...d,activo:e.target.value==='true'}))}><option value="true">Activa</option><option value="false">Inactiva</option></select></FormField>}
        {own && <p className="small">No puedes cambiar tu propio rol, correo ni estado.</p>}
        {error&&<p className="text-warning" role="alert">{error}</p>}
        <div className="admin-form-actions"><button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Guardando…' : id===null?'Crear usuario':'Guardar cambios'}</button><button type="button" className="button button-quiet" disabled={busy} onClick={cancel}>Cancelar</button></div>
        {id!==null&&!own&&<p className="small">Cambiar el rol o estado afecta el acceso de esta cuenta.</p>}
      </form>}
    </div>
  </section>
}
