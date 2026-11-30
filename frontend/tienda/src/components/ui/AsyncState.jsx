export default function AsyncState({ loading, error, empty, emptyText='No hay datos para mostrar.', onRetry }) {
  if(loading) return <div className="panel" role="status">Cargando…</div>
  if(error) return <div className="panel error-panel" role="alert"><p>{error}</p>{onRetry&&<button type="button" className="button button-quiet" onClick={onRetry}>Reintentar</button>}</div>
  if(empty) return <div className="panel empty-state"><p>{emptyText}</p></div>
  return null
}
