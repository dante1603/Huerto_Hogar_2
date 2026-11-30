import FormField from '../components/ui/FormField.jsx'
import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { activeRole, homeForRole, ROLE_CLIENTE } from '../lib/roles.js'
import { loginUsuario, registrarUsuario } from '../lib/client.js'
import { demoAccounts } from '../lib/demo-accounts.js'
import { BrandMark } from '../components/ui/BrandArt.jsx'
import StoreIcon from '../components/ui/StoreIcon.jsx'
import AccountOverview from '../components/account/AccountOverview.jsx'
import DemoAccountPicker from '../components/account/DemoAccountPicker.jsx'

const quickAccounts = demoAccounts(import.meta.env.MODE)

export default function Acceso({ session, onAuthenticated, onLogout }) {
  const navigate=useNavigate()
  const [params]=useSearchParams()
  const fromCart=params.get('volver')==='carrito'
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ email: '', contrasena: '', nombreUsuario: '', rutUsuario: '', direccionUsuario: '' })
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const submitting=useRef(false)
  async function submit(event) {
    event.preventDefault()
    if(submitting.current) return
    submitting.current=true
    setBusy(true)
    setStatus('')
    try {
      if (mode === 'registro' && new TextEncoder().encode(form.contrasena).length>72) throw new Error('La contraseña admite hasta 72 bytes.')
      if (mode === 'login') {
        const data = await loginUsuario(form.email, form.contrasena)
        onAuthenticated(data)
        navigate(fromCart&&data.rolUsuario===ROLE_CLIENTE?'/carrito':homeForRole(data.rolUsuario),{replace:true})
        setForm((v) => ({ ...v, contrasena: '' }))
      } else {
        await registrarUsuario({
          nombreUsuario: form.nombreUsuario, rutUsuario: form.rutUsuario,
          direccionUsuario: form.direccionUsuario,
          emailUsuario: form.email, contrasena: form.contrasena,
        })
        setStatus('Cuenta creada. Ya puedes iniciar sesión.')
        setMode('login')
        setForm((v) => ({ ...v, contrasena: '' }))
      }
    } catch (error) {
      setStatus(error.message || 'No se pudo completar la operación.')
    } finally {
      submitting.current=false
      setBusy(false)
    }
  }

  function fillDemoAccount(account) {
    if (submitting.current || mode !== 'login') return
    setStatus('')
    setForm(v => ({ ...v, email: account.email, contrasena: account.contrasena }))
  }

  const update = (field) => (event) => setForm((v) => ({ ...v, [field]: event.target.value }))
  if (activeRole(session)) return <AccountOverview session={session} onLogout={onLogout}/>
  return <section className="auth-layout auth-focused account-access">
    <div className="auth-identity">
      <BrandMark/>
      <span>HuertoHogar</span>
    </div>
    <div className="panel auth-panel">
        <header className="auth-heading">
          <h1>{mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</h1>
          <p>{mode === 'registro' ? 'Completa tus datos para comenzar a comprar.' : fromCart ? 'Ingresa para continuar con tu pedido.' : 'Accede a tu cuenta y continúa donde lo dejaste.'}</p>
        </header>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'registro' && <>
            <FormField label="Nombre completo"><input required maxLength={120} autoComplete="name" value={form.nombreUsuario} onChange={update('nombreUsuario')} /></FormField>
            <FormField label="RUT"><input required maxLength={12} placeholder="12345678-5" value={form.rutUsuario} onChange={update('rutUsuario')} /></FormField>
            <FormField label="Dirección"><input required maxLength={240} autoComplete="street-address" value={form.direccionUsuario} onChange={update('direccionUsuario')} /></FormField>
          </>}
          <FormField label="Correo electrónico"><input type="email" required maxLength={180} autoComplete="email" value={form.email} onChange={update('email')} /></FormField>
          <FormField label="Contraseña"><input type="password" required maxLength={72} minLength={mode === 'registro' ? 8 : undefined} autoComplete={mode === 'registro' ? 'new-password' : 'current-password'} value={form.contrasena} onChange={update('contrasena')} /></FormField>
          <button className="button button-primary auth-submit" type="submit" disabled={busy}><StoreIcon name="account" size={19}/>{busy ? 'Conectando…' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}</button>
          {status && <p role="status" className="form-status">{status}</p>}
        </form>
        <p className="auth-switch">{mode==='login'?'¿No tienes cuenta?':'¿Ya tienes cuenta?'} <button className="text-button" type="button" disabled={busy} onClick={()=>{setMode(mode==='login'?'registro':'login');setStatus('');setForm(v=>({...v,contrasena:''}))}}>{mode==='login'?'Crear cuenta':'Iniciar sesión'}</button></p>
    </div>
    {mode === 'login' && quickAccounts.length > 0 && <DemoAccountPicker accounts={quickAccounts} busy={busy} selectedEmail={form.email} selectedPassword={form.contrasena} onSelect={fillDemoAccount}/>}
  </section>
}
