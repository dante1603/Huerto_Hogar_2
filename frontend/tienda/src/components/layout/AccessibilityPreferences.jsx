import {useState} from 'react'
import {Link} from 'react-router-dom'
import {browserPreferences,defaults,updateBrowserPreferences} from '../../lib/preferences.js'

function Choices({legend,name,options,value,onChange}) {
  return <fieldset className="preference-group">
    <legend>{legend}</legend>
    <div className="preference-options">{options.map(([key,label])=>
      <label className="preference-option" key={key}>
        <input type="radio" name={name} checked={value===key} onChange={()=>onChange(key)} />
        <span>{label}</span>
      </label>
    )}</div>
  </fieldset>
}
export default function AccessibilityPreferences() {
  const [prefs,setPrefs]=useState(browserPreferences)
  const [saved,setSaved]=useState(true)
  function change(patch) {
    const next={...prefs,...patch}
    setPrefs(next)
    setSaved(updateBrowserPreferences(next))
  }
  return <section className="settings-page accessibility-preferences">
    <div className="page-title"><h1>Accesibilidad y apariencia</h1><p>Personaliza cómo ves y utilizas HuertoHogar. Los cambios se aplican inmediatamente.</p></div>
    <div className="panel preferences-panel">
      <Choices legend="Tema de la tienda" name="store-theme" options={[['light','Claro'],['dark','Oscuro'],['system','Dispositivo']]} value={prefs.theme} onChange={theme=>change({theme})}/>
      <Choices legend="Tamaño de texto" name="store-text-size" options={[[100,'100 %'],[125,'125 %'],[150,'150 %']]} value={prefs.textSize} onChange={textSize=>change({textSize})}/>
      <label className="preferences-check"><input type="checkbox" checked={prefs.reducedMotion} onChange={e=>change({reducedMotion:e.target.checked})}/> <span>Reducir movimiento<small>También se respeta la configuración del dispositivo.</small></span></label>
      <button type="button" className="button button-quiet" onClick={()=>change(defaults)}>Restablecer preferencias</button>
      {!saved&&<p role="status">Preferencias aplicadas, pero no se pudieron guardar en este navegador.</p>}
    </div>
    <p><Link className="text-link" to="/acceso">Ir a mi cuenta</Link></p>
  </section>
}
