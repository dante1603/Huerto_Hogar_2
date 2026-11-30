export default function PageTitle({title,description,children}) {
  return <div className="page-title"><h1>{title}</h1>{description&&<p>{description}</p>}{children}</div>
}
