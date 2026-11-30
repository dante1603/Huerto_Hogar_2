const clp = new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0})
export function formatCLP(value) {
  if(value === null || value === undefined || value === '' || !Number.isSafeInteger(Number(value)) || Number(value)<0) return '—'
  return clp.format(Number(value))
}
