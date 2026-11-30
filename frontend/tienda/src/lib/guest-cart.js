// Solo combina la cesta anónima con la cuenta que acaba de autenticarse.
// Los excedentes quedan como invitado: nunca borrar cantidades que no se trasladaron.
export function mergeGuestCart(account,guest) {
 const merged=account.map(item=>({...item}))
 const remaining=[]
 for(const item of guest) {
   const existing=merged.find(p=>p.id===item.id)
   const capacity=existing?Math.max(0,999-existing.cantidad):merged.length<30?999:0
   const moved=Math.min(capacity,item.cantidad)
   if(moved>0){
     if(existing)existing.cantidad+=moved
     else merged.push({...item,cantidad:moved})
   }
   if(item.cantidad>moved)remaining.push({...item,cantidad:item.cantidad-moved})
 }
 return {merged,remaining}
}
