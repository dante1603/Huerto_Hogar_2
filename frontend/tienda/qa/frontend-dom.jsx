import React,{act} from 'react'
import {createRoot} from 'react-dom/client'
import {MemoryRouter,useNavigate,createMemoryRouter,RouterProvider} from 'react-router-dom'
import AppRoutes from '../src/app/AppRoutes.jsx'
import App from '../src/App.jsx'
import ConsultaProductos from '../src/pages/ConsultaProductos.jsx'
import {useCarrito} from '../src/hooks/useCarrito.js'
import {cartKey} from '../src/lib/cart.js'
import SiteHeader from '../src/components/layout/SiteHeader.jsx'
import AccessibilityPreferences from '../src/components/layout/AccessibilityPreferences.jsx'
import {updateBrowserPreferences,browserPreferences} from '../src/lib/preferences.js'
import Inicio from '../src/pages/Inicio.jsx'
import ProductCard from '../src/components/ProductCard.jsx'
import Carrito from '../src/pages/Carrito.jsx'
import Acceso from '../src/pages/Acceso.jsx'
import Comprobante from '../src/components/orders/Comprobante.jsx'
import {prepareOrderAttempt,readOrderAttempt} from '../src/lib/order.js'
import 'bootstrap/dist/css/bootstrap-grid.min.css'
import '../src/styles/tokens.css'
import '../src/styles.css'
import '../src/styles/store.css'

globalThis.IS_REACT_ACT_ENVIRONMENT=true
const fixture=document.getElementById('fixture')
const result=document.getElementById('result')
const initialFetch=globalThis.fetch
const client={idUsuario:7,rolUsuario:'CLIENTE',accessToken:'jwt-test',expiresAt:Date.now()+600000}
const product={id:1,sku:'FR001',nombre:'Manzanas Fuji',descripcion:'Fruta fresca',precio:1200,stock:3,origen:'Maule',categoria:'Frutas Frescas',unidad:'kg'}
const cart=[{id:1,nombre:product.nombre,cantidad:1,precio:1200}]
const json=(value,status=200)=>{
  const body=JSON.stringify(value)
  return {ok:status>=200&&status<300,status,json:async()=>JSON.parse(body)}
}
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {resolve,promise}}
const assert=(value,message)=>{if(!value)throw new Error(message)}
const click=async element=>{assert(element,'Elemento no encontrado');await act(async()=>{element.click()})}
const button=text=>[...fixture.querySelectorAll('button')].find(b=>b.textContent.includes(text))
const mount=async element=>{const root=createRoot(fixture);await act(async()=>root.render(element));return async()=>act(async()=>root.unmount())}
const props={products:[product],loading:false,error:'',reload:()=>{},cart,add:()=>{},remove:()=>{},changeQuantity:()=>{},total:1200,onOrdered:()=>{},onAuthenticated:()=>{},onLogout:()=>{}}
const dataRoute=(path,element)=> <RouterProvider router={createMemoryRouter([{path:'*',element}],{initialEntries:[path]})}/>
const order=id=>({id,clienteId:7,direccionEntrega:'Calle de prueba',estado:'PENDIENTE',total:1200,productos:[{productoId:1,nombreProducto:'Manzanas',cantidad:1,precioUnitario:1200,subtotal:1200}]})
function Navigation({session}) { const navigate=useNavigate();return <><button type="button" onClick={()=>navigate('/pedidos/2')}>Ir a pedido 2</button><AppRoutes {...props} session={session}/></> }
function StorageProbe(){
  const {cart,add,storageFailed,retryStorage}=useCarrito(()=>{},987654)
  return <><button onClick={()=>add(product)}>Añadir prueba</button><button onClick={retryStorage}>Reintentar guardado</button><p>{storageFailed?'Guardado fallido':'Guardado correcto'} · {cart.length}</p></>
}
const setInput=async(input,value)=>act(async()=>{
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value)
  input.dispatchEvent(new Event('input',{bubbles:true}))
  input.dispatchEvent(new Event('change',{bubbles:true}))
})
const tests=[
  ['preferencias: opciones visibles, tema, texto, movimiento y persistencia',async()=>{
    const key='huertohogar.preferences.v1'
    const prior=localStorage.getItem(key)
    const previous=browserPreferences()
    updateBrowserPreferences({theme:'light',textSize:100,reducedMotion:false})
    let dispose=await mount(<MemoryRouter><AccessibilityPreferences/></MemoryRouter>)
    try{
      const prefs=fixture.querySelector('.accessibility-preferences')
      assert(prefs&&prefs.querySelectorAll('input[type=radio]').length===6&&!prefs.querySelector('select'),'Preferencias no integradas')
      const root=document.documentElement
      await click(prefs.querySelectorAll('input[name=store-theme]')[1])
      assert(root.dataset.theme==='dark'&&getComputedStyle(root).colorScheme==='dark','Tema oscuro no aplicado')
      await click(prefs.querySelectorAll('input[name=store-text-size]')[1])
      assert(root.style.fontSize==='125%','Texto no ampliado')
      await click(prefs.querySelector('input[type=checkbox]'))
      assert(root.dataset.motion==='reduce','Movimiento no reducido')
      assert(JSON.parse(localStorage.getItem(key)).theme==='dark','Preferencia no persistida')
      await dispose()
      dispose=await mount(<MemoryRouter><AccessibilityPreferences/></MemoryRouter>)
      assert(fixture.querySelectorAll('input[name=store-theme]')[1].checked,'No recuperó preferencias')
      await click(button('Restablecer preferencias'))
      assert(root.dataset.theme==='light'&&root.style.fontSize==='100%'&&root.dataset.motion==='system','No restableció')
    }finally{
      await dispose()
      updateBrowserPreferences(previous)
      if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior)
    }
  }],
  ['carrito: miniatura sin marco y recorte consistente',async()=>{
    const dispose=await mount(<MemoryRouter><Carrito {...props} session={null}/></MemoryRouter>)
    try{
      const photo=fixture.querySelector('.cart-photo')
      const img=photo?.querySelector('img')
      assert(photo&&img,'No hay miniatura')
      assert(getComputedStyle(photo).paddingTop==='0px','Miniatura conserva relleno')
      assert(getComputedStyle(img).objectFit==='cover','Miniatura no ocupa su contenedor')
    }finally{await dispose()}
  }],
  ['acceso: selector exclusivo de demo, rellena sin autenticar y respeta registro', async()=>{
    let calls=0, submitted=null
    globalThis.fetch=async(_url, options)=>{calls++;submitted=JSON.parse(options.body);return json(client)}
    const dispose=await mount(<MemoryRouter><Acceso session={null} onAuthenticated={()=>{}} onLogout={()=>{}}/></MemoryRouter>)
    try{
      const panel=fixture.querySelector('.demo-accounts')
      if(import.meta.env.MODE!=='demo'){
        assert(!panel,'Selector visible fuera de modo demo')
        return
      }
      assert(panel,'Falta selector en modo demo')
      const toggle=button('Cuentas de prueba')
      assert(panel.hidden&&toggle.getAttribute('aria-expanded')==='false','El selector debe comenzar plegado')
      const email=fixture.querySelector('input[type=email]')
      const password=fixture.querySelector('input[type=password]')
      for(const [label,address] of [['Cliente','cliente@huerto.test'],['Vendedor','vendedor@huerto.test'],['Administrador','admin@huerto.test']]){
        await click(toggle)
        assert(!panel.hidden,'No abrió selector')
        const choice=[...panel.querySelectorAll('button')].find(b=>b.textContent===label)
        await click(choice)
        assert(email.value===address&&password.value==='HuertoDemo123','Campos incorrectos para '+label)
        assert(choice.getAttribute('aria-pressed')==='true','Falta selección visible')
        assert(calls===0,'Seleccionar un rol envió una petición')
        assert(panel.hidden&&toggle.getAttribute('aria-expanded')==='false','El selector no se cerró')
      }
      await click(button('Crear cuenta'))
      assert(!fixture.querySelector('.demo-accounts'),'Selector visible en registro')
      await click(button('Iniciar sesión'))
      await click(button('Cuentas de prueba'))
      await click(button('Cliente'))
      await click(button('Ingresar'))
      assert(calls===1&&submitted.email==='cliente@huerto.test'&&submitted.contrasena==='HuertoDemo123','No conservó el flujo de login')
    }finally{await dispose();globalThis.fetch=initialFetch}
  }],
  ['carrito: fallo de persistencia conserva memoria y permite reintentar',async()=>{
    const key=cartKey(987654)
    localStorage.removeItem(key)
    const original=Storage.prototype.setItem
    let fail=true
    Storage.prototype.setItem=function(k,v){if(k===key&&fail)throw Error('Cuota de prueba');return original.call(this,k,v)}
    const dispose=await mount(<StorageProbe/>)
    try{
      await click(button('Añadir prueba'))
      assert(fixture.textContent.includes('Guardado fallido · 1'),'No informó el fallo o perdió el carrito')
      fail=false
      await click(button('Reintentar guardado'))
      assert(fixture.textContent.includes('Guardado correcto · 1')&&JSON.parse(localStorage.getItem(key)).length===1,'No recuperó persistencia')
    }finally{Storage.prototype.setItem=original;await dispose();localStorage.removeItem(key)}
  }],
  ['carrito: diferencia del importe registrado queda explícita',async()=>{
    sessionStorage.removeItem('huertohogar-v4-intento-pedido-v2:7')
    globalThis.fetch=async()=>json({...order(1),total:1300},201)
    const dispose=await mount(<MemoryRouter><Carrito {...props} session={client} reload={async()=>[product]}/></MemoryRouter>)
    try{
      await setInput(fixture.querySelector('input[placeholder="Calle, número y comuna"]'),'Calle 123')
      await click(button('Confirmar pedido'))
      assert(fixture.textContent.includes('El total cambió')&&fixture.textContent.includes('$1.200')&&fixture.textContent.includes('$1.300'),'No explicó la diferencia')
    }finally{await dispose();globalThis.fetch=initialFetch;sessionStorage.removeItem('huertohogar-v4-intento-pedido-v2:7')}
  }],
  ['inventario: actualizar invalida detalle y respuesta tardía',async()=>{
    const old=deferred()
    globalThis.fetch=async()=>old.promise
    let refreshes=0
    const dispose=await mount(<MemoryRouter><ConsultaProductos products={[product]} loading={false} error="" retry={()=>refreshes++}/></MemoryRouter>)
    try{
      await click(button('Ver detalle'))
      await click(button('Actualizar'))
      await act(async()=>old.resolve(json(product)))
      assert(refreshes===1&&!fixture.querySelector('.inventory-detail')&&!button('Consultando…'),'Detalle obsoleto o carga bloqueada')
    }finally{await dispose();globalThis.fetch=initialFetch}
  }],
  ['catálogo: volver desde detalle recupera foco sin perder filtros',async()=>{
    globalThis.fetch=async()=>json([product])
    const dispose=await mount(dataRoute('/productos?q=Manzanas',<App/>))
    try{
      assert(fixture.querySelector('.card-catalog .market-photo'),'Catálogo sin tratamiento visual compartido')
      const link=fixture.querySelector('a.product-link')
      assert(link,'No cargó tarjeta del catálogo: '+fixture.textContent)
      await click(link)
      assert(fixture.textContent.includes('Fruta fresca'),'No abrió detalle')
      await click([...fixture.querySelectorAll('a')].find(a=>a.textContent.includes('Volver a productos')))
      assert(document.activeElement===fixture.querySelector('a.product-link'),'No recuperó foco del producto')
      assert(fixture.textContent.includes('Resultados para'),'Perdió búsqueda')
    }finally{await dispose();globalThis.fetch=initialFetch}
  }],
  ['detalle: fotografía sin marco y acciones coherentes con stock y rol',async()=>{
    for(const [session,stock,sku] of [[null,3,'FR001'],[null,0,'FR001'],[{...client,rolUsuario:'ADMINISTRADOR'},3,'FR001'],[null,3,'NO-PHOTO']]){
      const item={...product,stock,sku}
      const dispose=await mount(dataRoute('/productos/1',<AppRoutes {...props} products={[item]} cart={[]} session={session}/>))
      try{
        const photo=fixture.querySelector('.detail-photo'), layout=fixture.querySelector('.detail-layout')
        assert(photo&&layout,'Falta composición de detalle')
        assert(getComputedStyle(photo).padding==='0px'&&getComputedStyle(layout).padding==='0px','Marco o relleno en fotografía')
        const img=photo.querySelector('img')
        if(sku==='FR001')assert(img&&getComputedStyle(img).objectFit==='cover','Fotografía no cubre el espacio')
        else assert(photo.querySelector('[role="img"]'),'Falta estado sin foto')
        assert(fixture.querySelector('.detail-info h1').textContent===item.nombre,'Falta nombre')
        assert(fixture.querySelector('.detail-description').textContent.includes(item.descripcion),'Falta descripción')
        assert(!!fixture.querySelector('.detail-buy .card-buy')===(!session&&stock>0),'Acción de compra incorrecta')
        assert(fixture.querySelector('.detail-stock').textContent.includes(stock>0?'disponibles':'Agotado'),'Stock incorrecto')
      }finally{await dispose()}
    }
  }],
  ['administración: navegar fuera del borrador requiere autorización',async()=>{
    const originalConfirm=window.confirm
    let allow=false
    window.confirm=()=>allow
    const admin={...client,rolUsuario:'ADMINISTRADOR'}
    const dispose=await mount(dataRoute('/administracion',<><SiteHeader session={admin} cartCount={0}/><AppRoutes {...props} session={admin}/></>))
    try{
      await click(button('Nuevo producto'))
      await setInput(fixture.querySelector('form.admin-form input'),'TEST-123')
      const account=fixture.querySelector('a[href="/acceso"]')
      await click(account)
      assert(fixture.querySelector('form.admin-form'),'Navegó sin autorización')
      allow=true
      await click(account)
      assert(fixture.textContent.includes('Mi cuenta')&&!fixture.querySelector('form.admin-form'),'No permitió salir')
    }finally{window.confirm=originalConfirm;await dispose()}
  }],
  ['tarjeta: al llegar al límite mantiene acción visible pero inactiva',async()=>{
    const dispose=await mount(<MemoryRouter><ProductCard product={product} add={()=>{throw Error('No debe añadir')}} changeQuantity={()=>{throw Error('No debe cambiar')}} quantity={3}/></MemoryRouter>)
    try{const b=button('Límite alcanzado');assert(b?.disabled,'Falta estado estable de límite');assert(fixture.textContent.includes('3 en tu carrito'),'Falta cantidad')}finally{await dispose()}
  }],
  ['administración: cancelar protege un borrador y permite descartarlo',async()=>{
    const originalConfirm=window.confirm
    let confirmations=0
    window.confirm=()=>++confirmations>1
    const dispose=await mount(dataRoute('/administracion',<AppRoutes {...props} session={{...client,rolUsuario:'ADMINISTRADOR'}}/>))
    try{
      await click(button('Nuevo producto'))
      const input=fixture.querySelector('form.admin-form input')
      await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'TEST-123');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))})
      await click(button('Cancelar'))
      assert(fixture.querySelector('form.admin-form'),'Descartó sin permiso')
      await click(button('Cancelar'))
      assert(!fixture.querySelector('form.admin-form'),'No descartó con permiso')
    }finally{window.confirm=originalConfirm;await dispose()}
  }],
  ['portada: colecciones reales, tarjetas visuales sin duplicados y controles accesibles',async()=>{
    const dispose=await mount(<MemoryRouter><Inicio products={[product,{...product,id:2,nombre:'Peras',sku:'OT002'},{...product,id:3,nombre:'Agotado',stock:0}]} loading={false} error="" add={()=>{}} cart={[]}/></MemoryRouter>)
    try{
      assert(fixture.querySelector('.rail-featured .market-photo'),'Falta colección destacada')
      assert(fixture.querySelector('.home-rail .card-visual'),'Falta carrusel visual')
      assert(fixture.querySelectorAll('.home-rail').length===1,'Carrusel con desplazamiento duplicado')
      const rail=fixture.querySelector('.home-rail')
      const arrows=fixture.querySelector('.rail-tools')
      assert(arrows.querySelector('.rail-arrow[aria-controls]')&&arrows.closest('.market-section-heading'),'Flechas fuera del encabezado')
      assert(getComputedStyle(rail).alignItems==='start','Carrusel estira todas las tarjetas')
      assert(getComputedStyle(fixture.querySelector('.market-card .product-link')).flexGrow==='0','Enlace de producto genera espacio sobrante')
      assert(!fixture.querySelector('.card-atmosphere'),'Imagen decorativa redundante')
      assert(fixture.querySelector('.rail-featured .market-card').querySelectorAll('img').length===1,'Fotografía duplicada')
      const widths=[...rail.querySelectorAll('.market-card')].map(card=>card.getBoundingClientRect().width)
      assert(Math.max(...widths)-Math.min(...widths)<2,'Tarjetas de una colección tienen anchos distintos')
      if(matchMedia('(max-width: 700px)').matches)assert(getComputedStyle(arrows).display==='none','Flechas visibles en móvil')
      if(rail.scrollWidth>rail.clientWidth+2)assert(rail.tabIndex===0,'Carrusel con overflow no accesible por teclado')
      assert(fixture.querySelectorAll('.market-card').length===2,'Productos duplicados o agotados en portada')
      const link=fixture.querySelector('.product-link')
      assert(link.getAttribute('aria-label')==='Ver detalle de '+product.nombre&&link.querySelector('.card-info-icon svg'),'Detalle sin nombre o icono')
      assert(fixture.querySelector('button[aria-label^="Añadir "] svg'),'Compra sin icono accesible')
      assert(fixture.querySelector('.product-price').textContent.includes('$1.200'),'Falta precio')
      assert(fixture.querySelector('.category-art svg.bi-basket2')&&fixture.querySelector('.category-art svg.bi-leaf'),'Categorías sin Bootstrap Icons')
      assert(fixture.querySelector('button[aria-label^="Añadir "] svg.bi-cart-plus'),'Compra sin Bootstrap Icons')
    }finally{await dispose()}
  }],
  ['tarjeta: detalle navegable, añadir y agotado',async()=>{
    let count=0
    const dispose=await mount(<MemoryRouter initialEntries={['/productos?q=Manzanas']}><AppRoutes {...props} cart={[]} add={()=>count++} session={client}/></MemoryRouter>)
    try{
      await click(button('Añadir al carrito'));assert(count===1,'No añadió')
      const link=fixture.querySelector('a.product-link')
      assert(link&&link.getAttribute('href').includes('q=Manzanas'),'No conserva búsqueda')
      await click(link)
      assert(fixture.textContent.includes('Fruta fresca'),'No muestra descripción')
      const back=[...fixture.querySelectorAll('a')].find(a=>a.textContent.includes('Volver a productos'))
      await click(back)
      assert(fixture.textContent.includes('Resultados para'),'No conserva filtros')
    }finally{await dispose()}
    const unmount=await mount(<MemoryRouter><ProductCard product={{...product,stock:0}} add={()=>count++}/></MemoryRouter>)
    try{assert(!button('Añadir al carrito')&&fixture.textContent.includes('Agotado'),'Agotado no debe ofrecer acción de compra')}finally{await unmount()}
  }],
  ['tarjeta: selector sincronizado, límite, quitar última unidad y permisos',async()=>{
    function Probe(){
      const [items,setItems]=React.useState([])
      const add=p=>setItems([{id:p.id,cantidad:1}])
      const changeQuantity=(id,cantidad)=>setItems(cantidad?[{id,cantidad}]:[])
      return <><ProductCard product={product} add={add} changeQuantity={changeQuantity} quantity={items[0]?.cantidad||0}/><output>{items[0]?.cantidad||0}</output></>
    }
    const dispose=await mount(<MemoryRouter><Probe/></MemoryRouter>)
    const find=prefix=>fixture.querySelector('button[aria-label^="'+prefix+'"]')
    try{
      await click(find('Añadir '))
      assert(fixture.querySelector('.card-stepper')&&fixture.querySelector('output').textContent==='1','No se transformó al añadir')
      await click(find('Aumentar '));await click(find('Aumentar '))
      assert(find('Límite alcanzado')?.disabled&&fixture.querySelector('output').textContent==='3','No respetó stock')
      await click(find('Reducir '));await click(find('Reducir '));await click(find('Reducir '))
      assert(find('Añadir ')&&fixture.querySelector('output').textContent==='0','No volvió al botón al quitar última unidad')
    }finally{await dispose()}
    const denied=await mount(<MemoryRouter><ProductCard product={product} quantity={1} add={null}/></MemoryRouter>)
    try{assert(!fixture.querySelector('.card-cart-control'),'Perfil sin permiso ve acciones')}finally{await denied()}
  }],
  ['cabecera: búsqueda disponible y carrito visible fuera del menú',async()=>{
    const dispose=await mount(<MemoryRouter initialEntries={['/']}><SiteHeader session={null} cartCount={2}/><AppRoutes {...props} session={null}/></MemoryRouter>)
    try{
      const input=fixture.querySelector('form[role="search"] input')
      assert(input,'Falta buscador')
      assert(fixture.querySelector('.store-shortcuts a[href="/carrito"]'),'Carrito oculto en menú')
      await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Manzanas');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))})
      await act(async()=>{input.form.requestSubmit()})
      assert(fixture.textContent.includes('Resultados para'),'No navegó al catálogo')
    }finally{await dispose()}
  }],
  ['carrito: modificar cantidades con controles visibles y continuar a login',async()=>{
    let qty
    const dispose=await mount(<MemoryRouter><Carrito {...props} session={null} changeQuantity={(id,value)=>qty=value}/></MemoryRouter>)
    try{
      await click(fixture.querySelector('button[aria-label^="Aumentar cantidad"]'))
      assert(qty===2,'No aumenta cantidad')
      assert(fixture.querySelector('a[href="/acceso?volver=carrito"]'),'No permite continuar con cuenta')
    }finally{await dispose()}
  }],
  ['cuenta activa: identidad y acciones según rol',async()=>{
    for(const role of ['CLIENTE','VENDEDOR','ADMINISTRADOR']){
      let loggedOut=false
      const session={...client,rolUsuario:role,profile:{idUsuario:7,rolUsuario:role,nombreUsuario:'Persona Prueba',emailUsuario:'persona@example.test'}}
      const dispose=await mount(<MemoryRouter><SiteHeader session={session} cartCount={0}/><Acceso session={session} onAuthenticated={()=>{}} onLogout={()=>{loggedOut=true}}/></MemoryRouter>)
      try{assert(fixture.querySelector('h1')?.textContent==='Persona Prueba','No muestra identidad');assert(fixture.textContent.includes('persona@example.test'),'No muestra correo verificado');assert(fixture.querySelector('a[href="/acceso"]').getAttribute('aria-label').includes('Persona'),'Cabecera sin identidad');assert(!!fixture.querySelector('.account-actions a[href="/carrito"]')===(role==='CLIENTE'),'Carrito fuera de rol');assert(!!fixture.querySelector('.account-actions a[href="/administracion/usuarios"]')===(role==='ADMINISTRADOR'),'Usuarios fuera de rol');assert(!fixture.querySelector('.demo-picker'),'Selector en sesión activa');await click(button('Cerrar sesión'));assert(loggedOut,'No llamó al cierre de sesión')}finally{await dispose()}
    }
  }],
  ['cuenta: una acción principal y registro contextual',async()=>{
    const dispose=await mount(<MemoryRouter><Acceso session={null} onAuthenticated={()=>{}} onLogout={()=>{}}/></MemoryRouter>)
    try{
      assert(fixture.querySelectorAll('button[type="submit"]').length===1,'Hay varias acciones principales')
      assert(!fixture.querySelector('input[autocomplete="name"]'),'Campos de registro visibles en login')
      await click(button('Crear cuenta'))
      assert(fixture.querySelector('input[autocomplete="name"]'),'Registro inaccesible')
      await click(button('Iniciar sesión'))
      assert(!fixture.querySelector('input[autocomplete="name"]'),'No volvió a login')
    }finally{await dispose()}
  }],
  ['administrador: crear y editar solo abre formulario a demanda',async()=>{
    const dispose=await mount(dataRoute('/administracion',<AppRoutes {...props} session={{...client,rolUsuario:'ADMINISTRADOR'}}/>))
    try{
      assert(!fixture.querySelector('form.admin-form'),'Formulario abierto al entrar')
      await click(button('Nuevo producto'))
      assert(fixture.querySelector('form.admin-form'),'No permite crear')
      await click(button('Cancelar'))
      assert(!fixture.querySelector('form.admin-form'),'Cancelar no cierra')
      await click(button('Editar'))
      assert(fixture.querySelector('form.admin-form')&&fixture.textContent.includes('Editar Manzanas Fuji'),'No abrió edición')
      assert(fixture.querySelector('.admin-products-page.is-editing')&&fixture.querySelectorAll('.admin-edit-group').length===2,'Edición sin estado y grupos')
      await click(button('Cancelar'))
    }finally{await dispose()}
  }],
  ['administrador: cuenta propia e inactiva no ofrecen desactivar',async()=>{
    const users=[{idUsuario:7,nombreUsuario:'Admin',emailUsuario:'admin@example.test',direccionUsuario:'Calle 1',rolUsuario:'ADMINISTRADOR',activo:true},{idUsuario:8,nombreUsuario:'Cliente inactivo',emailUsuario:'inactivo@example.test',direccionUsuario:'Calle 2',rolUsuario:'CLIENTE',activo:false},{idUsuario:9,nombreUsuario:'Vendedor activo',emailUsuario:'vendedor@example.test',direccionUsuario:'Calle 3',rolUsuario:'VENDEDOR',activo:true}]
    globalThis.fetch=async()=>json(users)
    const dispose=await mount(dataRoute('/administracion/usuarios',<AppRoutes {...props} session={{...client,rolUsuario:'ADMINISTRADOR'}}/>))
    try{
      assert(!fixture.querySelector('form.admin-form'),'Formulario abierto al entrar')
      const destructive=[...fixture.querySelectorAll('.admin-row-actions .button-danger')]
      assert(destructive.length===1&&destructive[0].closest('article').textContent.includes('Vendedor activo'),'Acción destructiva fuera de contexto')
      await click(button('Nuevo usuario'))
      assert(fixture.querySelector('form.admin-form'),'No permite crear usuario')
      await click(button('Cancelar'))
      assert(!fixture.querySelector('form.admin-form'),'Cancelar no cierra usuario')
      await click([...fixture.querySelectorAll('.admin-row-actions button')].find(b=>b.closest('article').textContent.includes('Cliente inactivo')&&b.textContent==='Editar'))
      assert(fixture.querySelector('form select option[value="true"]'),'No permite reactivar cuenta')
    }finally{await dispose();globalThis.fetch=initialFetch}
  }],
  ['vendedor: menú y URL directa de administración bloqueados',async()=>{
    const session={...client,rolUsuario:'VENDEDOR'}
    const dispose=await mount(<MemoryRouter initialEntries={['/administracion/usuarios']}><SiteHeader session={session} cartCount={1}/><AppRoutes {...props} session={session}/></MemoryRouter>)
    try{assert(fixture.textContent.includes('Acceso restringido'),'Ruta privada abierta');assert(!fixture.querySelector('a[href="/carrito"]'),'Vendedor ve carrito');assert(!fixture.querySelector('nav a[href="/administracion"]'),'Vendedor ve administración')}
    finally{await dispose()}
  }],
  ['recuperar compra con stock agotado conserva UUID y dirección',async()=>{
    const attempt=prepareOrderAttempt(sessionStorage,7,cart,'Calle 123',()=>crypto.randomUUID())
    let body,key,ordered=0
    globalThis.fetch=async(url,options)=>{body=JSON.parse(options.body);key=options.headers['Idempotency-Key'];return json(order(1),200)}
    const dispose=await mount(<MemoryRouter><Carrito {...props} products={[{...product,stock:0}]} session={client} onOrdered={()=>ordered++}/></MemoryRouter>)
    try{const b=button('Comprobar pedido');assert(b&&!b.disabled,'Stock bloquea recuperación');await click(b);assert(key===attempt.id&&body.direccionEntrega==='Calle 123','Cambió identidad de intento');assert(ordered===1,'No confirmó');assert(readOrderAttempt(sessionStorage,7)===null,'Intento no cerrado');assert(fixture.textContent.includes('Pedido #1 confirmado'),'No muestra confirmación');assert(fixture.querySelector('a[href="/pedidos/1"]'),'No lleva al pedido confirmado')}
    finally{await dispose();sessionStorage.removeItem('huertohogar-v4-intento-pedido-v2:7');globalThis.fetch=initialFetch}
  }],
  ['cotización nueva impide confirmar un precio que cambió',async()=>{
    let mutations=0
    globalThis.fetch=async()=>{mutations++;return json(order(1),201)}
    const dispose=await mount(<MemoryRouter><Carrito {...props} session={client} reload={async()=>[{...product,precio:1300}]}/></MemoryRouter>)
    try{
      const address=fixture.querySelector('input[placeholder="Calle, número y comuna"]')
      await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(address,'Calle 123');address.dispatchEvent(new Event('input',{bubbles:true}));address.dispatchEvent(new Event('change',{bubbles:true}))})
      const confirm=button('Confirmar pedido')
      assert(confirm&&!confirm.disabled,'No habilitó confirmación')
      await click(confirm)
      assert(mutations===0,'Envió compra con cotización desactualizada')
      assert(fixture.textContent.includes('El catálogo cambió'),'No informó cambio')
      assert(readOrderAttempt(sessionStorage,7)===null,'Persistió intento sin confirmar')
    }finally{await dispose();globalThis.fetch=initialFetch}
  }],
  ['comprobante completo no ofrece una actualización redundante',async()=>{
    globalThis.fetch=async(url)=>url.endsWith('/boletas')?json({id:99,pedidoId:1,total:1200,moneda:'CLP'},201):json([{id:1,boletaId:99,nombreProducto:'Manzanas',cantidadProducto:1,totalVenta:1200}],201)
    const dispose=await mount(<Comprobante pedidoId={1} token="jwt-test"/>)
    try{await click(button('Obtener comprobante'));assert(fixture.textContent.includes('Boleta #99'),'No se mostró boleta');assert(!fixture.querySelector('.receipt button'),'Acción redundante tras completar')}finally{await dispose();globalThis.fetch=initialFetch}
  }],
  ['boleta tardía del pedido A nunca aparece en pedido B',async()=>{
    const old=deferred();let detailCalls=0
    globalThis.fetch=async(url)=>{
      if(url.endsWith('/pedidos/1'))return json(order(1))
      if(url.endsWith('/pedidos/2'))return json(order(2))
      if(url.endsWith('/boletas'))return old.promise
      if(url.endsWith('/detalles-boleta')){detailCalls++;return json([])}
      throw new Error('Ruta inesperada '+url)
    }
    const dispose=await mount(<MemoryRouter initialEntries={['/pedidos/1']}><Navigation session={client}/></MemoryRouter>)
    try{await click(button('Obtener comprobante'));await click(button('Ir a pedido 2'));await act(async()=>old.resolve(json({id:99,pedidoId:1,total:1200,moneda:'CLP'},201)));assert(fixture.textContent.includes('Pedido #2'),'Navegación incorrecta');assert(!fixture.textContent.includes('Boleta #99'),'Boleta obsoleta visible');assert(detailCalls===0,'Continuó operación después de desmontar')}
    finally{await dispose();globalThis.fetch=initialFetch}
  }],
]
const lines=[]
for(const [name,run] of tests) {
  try{await run();lines.push('PASS '+name)}
  catch(err){lines.push('FAIL '+name+': '+err.message);break}
}
result.textContent=lines.join('\n')
result.dataset.status=lines.length===tests.length&&lines.every(l=>l.startsWith('PASS'))?'pass':'fail'
