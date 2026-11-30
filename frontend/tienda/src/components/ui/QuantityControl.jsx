import {useState} from 'react'
import StoreIcon from './StoreIcon.jsx'

export default function QuantityControl({name,value,stock,disabled,onChange}) {
 const max=Math.min(stock,999)
 const [draft,setDraft]=useState(null)
 const [error,setError]=useState('')
 const apply=()=>{
   if(draft===null)return
   const next=Number(draft)
   if(!/^\d+$/.test(draft)||!Number.isInteger(next)||next<1||next>max){setError(max>0?'Cantidad entre 1 y '+max+'.':'Producto sin existencias.');setDraft(null);return}
   setDraft(null);setError('');if(next!==value)onChange(next)
 }
 const change=next=>{setDraft(null);setError('');onChange(next)}
 return <div>
   <div className="quantity-control" role="group" aria-label={'Cantidad de '+name}>
     <button type="button" aria-label={'Reducir cantidad de '+name} disabled={disabled||value<=1||max===0} onClick={()=>change(Math.min(value-1,max))}><StoreIcon name="minus" size={18}/></button>
     <input type="text" inputMode="numeric" aria-label={'Cantidad de '+name} aria-invalid={!!error} value={draft??String(value)} disabled={disabled||max===0} onChange={e=>{setDraft(e.target.value);setError('')}} onBlur={apply} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}if(e.key==='Escape'){setDraft(null);setError('')}}}/>
     <button type="button" aria-label={'Aumentar cantidad de '+name} disabled={disabled||value>=max} onClick={()=>change(value+1)}><StoreIcon name="plus" size={18}/></button>
   </div>
   {error&&<p className="small text-warning" role="alert">{error}</p>}
 </div>
}
