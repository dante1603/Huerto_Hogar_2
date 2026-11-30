# Arquitectura monolítica — HuertoHogar EP3

**Arquitectura final, única línea activa: main.** PASS técnico en [5304be0](https://github.com/dante1603/HuertoHogar-3/commit/5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f); despliegue pendiente. El 28-11-2026 el docente confirmó que la ejecución modular es preferible y que aplicaciones separadas también eran válidas; pidió conocer el código y señaló client.js y controller. El propietario eligió una aplicación modular y aprobó la consolidación. No se dispone del ejemplo docente completo. El antecedente de cinco procesos se conserva en [rama histórica](https://github.com/dante1603/HuertoHogar-3/tree/archive/ep3-distribuido-2026-11-28).

## Componentes e invariantes
- React/Vite y Nginx, un Spring Boot/Java 21, una JVM, Tomcat, Hikari, esquema MySQL huertohogar_monolito y puerto loopback 8080.
- Cinco dominios: catálogo, usuarios, pedidos, boleta y detalleboleta. Capas controller/service/repository/model/dto; config y gateway donde corresponde. Los gateways locales no usan HTTP interno. SecurityConfig y OpenApiConfig están en usuarios/config y afectan a toda la aplicación.
- Frontend src/lib/client.js: 22 funciones públicas, un transporte fetch, timeout 15 s, JSON, errores, JWT, idempotencia. Rutas relativas y prefijo compatible /usuarios-api reescrito por el proxy. No Axios, ni hosts separados.
- Pedido: bloqueo del cliente, verificación de identidad/version JWT, clave idempotente y huella de solicitud, bloqueo de productos en orden de ID, descuento y snapshot de líneas en una transacción SQL. Rollback revierte cambios; reintento devuelve el mismo pedido. No reservas distribuidas ni saga.
- Boleta académica única por pedido; detalle único por boleta/línea. Precios CLP enteros, no pagos ni documento tributario. Propiedad y roles verificados en servidor.
- Deuda aceptada: Catálogo consulta LineaPedidoRepository para impedir borrar historial; no rediseñar para la entrega. Los nombres de paquetes se normalizaron; no se cambian contratos ni diseño por estética.

## Navegación
[Guía de ejecución](GUIA_EJECUCION.md) · [Catálogo REST](ENDPOINTS.md) · [Modelo](BD_MODELO_EP3.md) · [Integración](INFORME_INTEGRACION_EP3.md) · [AWS](DESPLIEGUE_AWS_EP3.md) · [Evidencia](evidencia-monolito/README.md).

## Defensa
| Acción | Frontend | Backend |
|---|---|---|
| Catálogo | useCatalogo → client.js | ProductoController → ProductoService → ProductoRepository → Producto |
| Login | Acceso → client.js | AuthController → LoginService → repositorios de usuarios |
| Compra | Carrito → client.js | PedidoController → PedidoOrquestador/PedidoPersistencia → repositorios de pedido y catálogo |
| CRUD | AdministracionProductos / AdministracionUsuarios → client.js | controlador → servicio → repositorio |

Explicar HTTP, DTO, códigos, JWT, roles, transacción, idempotencia, persistencia y Swagger. No confundir una captura con prueba de integración.
