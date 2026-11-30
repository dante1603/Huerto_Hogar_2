import {Children,useEffect,useId,useRef,useState} from 'react'
import {Link} from 'react-router-dom'

// A single native scroll surface per collection. No automatic rotation or drag emulation.
export default function ProductRail({label,headingId,allHref,variant='standard',children}) {
  const id=useId()
  const itemCount=Children.count(children)
  const rail=useRef(null)
  const [bounds,setBounds]=useState({start:true,end:true})
  useEffect(()=>{
    const node=rail.current
    if(!node)return
    const measure=()=>{
      const max=node.scrollWidth-node.clientWidth
      const next={start:node.scrollLeft<2,end:max-node.scrollLeft<2}
      setBounds(previous=>previous.start===next.start&&previous.end===next.end?previous:next)
    }
    measure()
    node.addEventListener('scroll',measure,{passive:true})
    const observer=new ResizeObserver(measure)
    observer.observe(node)
    for(const child of node.children)observer.observe(child)
    return ()=>{observer.disconnect();node.removeEventListener('scroll',measure)}
  },[itemCount])
  function move(direction) {
    const node=rail.current
    if(!node)return
    const reduced=document.documentElement.dataset.motion==='reduce'||window.matchMedia('(prefers-reduced-motion: reduce)').matches
    node.scrollBy({left:direction*Math.max(1,node.clientWidth*.8),behavior:reduced?'instant':'smooth'})
  }
  function onKeyDown(event) {
    if(event.target!==event.currentTarget)return
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault()
      move(event.key==='ArrowLeft'?-1:1)
    }
  }
  const overflow=!(bounds.start&&bounds.end)
  return <div className={'collection-rail rail-'+variant}>
    <div className="market-section-heading">
      <h2 id={headingId}>{label}</h2>
      <Link className="text-link" to={allHref}>Ver todos →</Link>
    <div className="rail-tools" aria-label={'Desplazamiento de '+label} role="group" hidden={!overflow}>
      <button type="button" className="rail-arrow" aria-label={'Anterior en '+label} aria-controls={id} aria-disabled={bounds.start} onClick={()=>{if(!bounds.start)move(-1)}}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6"/></svg></button>
      <button type="button" className="rail-arrow" aria-label={'Siguiente en '+label} aria-controls={id} aria-disabled={bounds.end} onClick={()=>{if(!bounds.end)move(1)}}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></svg></button>
    </div>
    </div>
    <div id={id} ref={rail} className="home-rail" role="group" aria-label={'Productos de '+label} tabIndex={overflow?0:-1} onKeyDown={onKeyDown}>{children}</div>
  </div>
}
