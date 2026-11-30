# Catálogo de endpoints — HuertoHogar monolítico EP3

Fuente: los siete controladores REST y SecurityConfig del monolito. 24 operaciones HTTP; no confundir rutas distintas con operaciones (GET y POST pueden compartir ruta). Inventario estático, pendiente de comprobar contra OpenAPI y ejecución real. No incluye rutas de infraestructura, errores o Swagger.

## Cómo abrir y explicar la API

Con el backend levantado siguiendo [MONOLITO_EP3.md](MONOLITO_EP3.md), abrir `http://localhost:8080/swagger-ui.html`; JSON en `http://localhost:8080/v3/api-docs`. En AWS Swagger queda privado (túnel autorizado). Las rutas de esta tabla son las internas de Spring y las que muestra Swagger; desde React las tres familias auth, usuarios y admin/usuarios llevan prefijo adicional `/usuarios-api`, reescrito por Vite/Nginx. Las demás se usan directamente. El `Location` de creación de usuarios expresa la ruta interna Spring; no es una URL pública garantizada por Nginx. React consume el cuerpo y no depende de ese encabezado.

## Inventario completo

| Método | Ruta Spring | Controlador.método | Acceso | Entrada | Respuesta | Éxito |
|---|---|---|---|---|---|---|
| GET | /api/v1/productos | ProductoController.listar | Público | — | Lista ProductoResponse | 200 |
| GET | /api/v1/productos/{id} | ProductoController.obtener | Público | id | ProductoResponse | 200 |
| POST | /api/v1/productos | ProductoController.crear | ADMINISTRADOR | ProductoMutationRequest | ProductoResponse | 201 |
| PUT | /api/v1/productos/{id} | ProductoController.actualizar | ADMINISTRADOR | id, ProductoMutationRequest | ProductoResponse | 200 |
| DELETE | /api/v1/productos/{id} | ProductoController.eliminar | ADMINISTRADOR | id | Sin cuerpo; rechaza historial | 204 |
| POST | /api/v1/auth/login | AuthController.login | Público | LoginRequest | LoginResponse | 200 |
| POST | /api/v1/auth/refresh | AuthController.refrescar | Público | RefreshRequest | LoginResponse | 200 |
| POST | /api/v1/auth/logout | AuthController.cerrar | Público | RefreshRequest | Sin cuerpo | 204 |
| POST | /api/v1/usuarios | UsuarioController.crear | Público | CrearUsuarioRequest | UsuarioRespuesta | 201 |
| GET | /api/v1/usuarios/{id} | UsuarioController.obtener | JWT; propietario o ADMINISTRADOR | id | UsuarioRespuesta | 200 |
| GET | /api/v1/admin/usuarios | AdminUsuarioController.listar | ADMINISTRADOR | — | Lista AdminUsuarioRespuesta | 200 |
| GET | /api/v1/admin/usuarios/{id} | AdminUsuarioController.obtener | ADMINISTRADOR | id | AdminUsuarioRespuesta | 200 |
| POST | /api/v1/admin/usuarios | AdminUsuarioController.crear | ADMINISTRADOR | AdminCrearUsuarioRequest | AdminUsuarioRespuesta | 201 |
| PUT | /api/v1/admin/usuarios/{id} | AdminUsuarioController.actualizar | ADMINISTRADOR | id, AdminActualizarUsuarioRequest | AdminUsuarioRespuesta | 200 |
| DELETE | /api/v1/admin/usuarios/{id} | AdminUsuarioController.desactivar | ADMINISTRADOR | id | Sin cuerpo; desactiva | 204 |
| POST | /api/v1/pedidos | PedidoController.crear | CLIENTE | CrearPedidoRequest, Idempotency-Key UUID | PedidoResponse | 201 / 200 reintento |
| GET | /api/v1/pedidos/mios | PedidoController.mios | CLIENTE | — | Lista PedidoResponse | 200 |
| GET | /api/v1/pedidos/pendientes | PedidoController.pendientes | VENDEDOR / ADMINISTRADOR | — | Lista PedidoResponse | 200 |
| GET | /api/v1/pedidos/{id} | PedidoController.detalle | JWT; CLIENTE solo propio | id | PedidoResponse | 200 |
| POST | /api/v1/boletas | BoletaController.emitir | CLIENTE; pedido propio | EmitirBoletaRequest | BoletaResponse | 201 / 200 reintento |
| GET | /api/v1/boletas/{id} | BoletaController.obtener | JWT; CLIENTE solo propia | id | BoletaResponse | 200 |
| POST | /api/v1/detalles-boleta | DetalleBoletaController.generar | CLIENTE; boleta propia | GenerarDetalleRequest | Lista DetalleResponse | 201 / 200 reintento |
| GET | /api/v1/detalles-boleta/boleta/{boletaId} | DetalleBoletaController.porBoleta | JWT; CLIENTE solo propia | boletaId | Lista DetalleResponse | 200 |
| GET | /api/v1/detalles-boleta/{id} | DetalleBoletaController.porId | JWT; CLIENTE solo propio | id | DetalleResponse | 200 |

JWT = Bearer token vigente con rol CLIENTE, VENDEDOR o ADMINISTRADOR, y las restricciones de propiedad indicadas. Público no significa que refresh/logout carezcan de validación de su token. Vendedor y administrador pueden consultar pedidos, boletas y detalles; no pueden crear compras como clientes. Los permisos de ruta están en `usuarios/config/SecurityConfig.java`, la propiedad se valida en controlador/servicio. HTTP 400 datos inválidos, 401 autenticación, 403 permiso, 404 recurso no encontrado o no accesible, 409 conflicto según operación. No se promete que todos devuelvan todos estos códigos.

## Ejemplos de estudio (datos sintéticos)

- `GET /api/v1/productos/1`: `ProductoController.obtener` recibe id, llama a ProductoService y convierte entidad a ProductoResponse. Respuesta ilustrativa: `{"id":1,"sku":"DEMO-001","nombre":"Manzana","descripcion":"Ejemplo","precio":1500,"stock":10,"origen":"Chile","categoria":"Frutas","unidad":"kg","stockCritico":2}`. No representa stock real.
- `POST /api/v1/pedidos`: cuerpo `{"direccionEntrega":"Dirección de prueba","productos":[{"productoId":1,"cantidad":2}]}`; JWT CLIENTE y `Idempotency-Key` UUID canónico. El backend calcula el precio y descuenta stock en una transacción; no se envía el total calculado por React como fuente de verdad.
- `POST /api/v1/boletas`: cuerpo `{"pedidoId":1}`; devuelve comprobante académico no tributario. `POST /api/v1/detalles-boleta` recibe `{"boletaId":1}` y obtiene las líneas del snapshot.

## Dónde está cada responsabilidad

- `frontend/tienda/src/lib/client.js`: peticiones del navegador, JSON, errores y credenciales.
- `backend/monolito/src/main/java/cl/huertohogar/<dominio>/controller`: anotaciones que registran rutas, validación de entrada, respuesta.
- `service`, `repository`, `model`, `dto`: negocio, datos, entidades y contratos respectivamente.
- `usuarios/config/SecurityConfig.java`: política global; `OpenApiConfig.java`: documentación global de Swagger. Permanecen en su ubicación actual para evitar cambios de configuración innecesarios antes del gate.
- `backend/monolito/deploy/nginx.conf`: exposición pública; no registra controladores.

El gate compara esta tabla con todos los métodos y rutas OpenAPI, y comprueba bearerAuth en las operaciones protegidas. Esto no sustituye las pruebas de autorización y propiedad reales.
