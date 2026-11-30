import {useEffect,useRef,useState} from 'react'

export default function DemoAccountPicker({accounts,busy,selectedEmail,selectedPassword,onSelect}) {
  const [open,setOpen]=useState(false)
  const trigger=useRef(null)
  const root=useRef(null)
  useEffect(()=>{
    if(!open)return
    const key=e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}
    const outside=e=>{if(!root.current?.contains(e.target))setOpen(false)}
    document.addEventListener('keydown',key)
    document.addEventListener('pointerdown',outside)
    return()=>{document.removeEventListener('keydown',key);document.removeEventListener('pointerdown',outside)}
  },[open])
  return <aside className="demo-picker" ref={root} aria-label="Herramientas de prueba">
    <button ref={trigger} type="button" className="button demo-toggle" aria-expanded={open} aria-controls="demo-accounts-panel" disabled={busy} onClick={()=>setOpen(v=>!v)}>
      Cuentas de prueba <span aria-hidden="true">{open?'⌄':'⌃'}</span>
    </button>
    <fieldset id="demo-accounts-panel" className="demo-accounts" hidden={!open} aria-describedby="demo-accounts-help">
      <legend>Solo demo</legend>
      <p id="demo-accounts-help">Rellena los campos sin iniciar sesión automáticamente.</p>
      <div className="demo-account-options">{accounts.map(account=><button key={account.role} type="button" className="button button-quiet demo-account-option" aria-pressed={selectedEmail===account.email&&selectedPassword===account.contrasena} disabled={busy} onClick={()=>{onSelect(account);setOpen(false);trigger.current?.focus()}}>{account.label}</button>)}</div>
    </fieldset>
  </aside>
}
