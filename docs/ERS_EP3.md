# ERS — HuertoHogar EP3
Versión de revisión académica, 28-11-2026. Arquitectura final monolítica autorizada por el propietario; PASS de laboratorio en 5304be0; AWS pendiente. El docente admite cinco módulos en una aplicación. Fuentes: [Forma A original](https://drive.google.com/file/d/1McH1k9AFlStwkY42rQfcTKwVsRFdor24/view), [rúbrica](https://drive.google.com/file/d/18kJBae2l4Ah65LWYEkW6U33tCqwFIUOw/view), [Anexo 1](https://drive.google.com/file/d/1U7bZVSOMwfoYaYly6IcSZ_BvYIgEn4lO/view). Caso indica validar con docente qué requisitos se realizan. Esta revisión adopta el núcleo EP3, sin ampliaciones no aprobadas.

| RF | Requisito | Aceptación |
|---|---|---|
| 01 | Registro y autenticación | RUT válido, nombre, correo único, dirección, BCrypt; registro público CLIENTE |
| 02 | Autorización | JWT firmado, roles, 401/403, dueño de recursos |
| 03 | Sesión | Recarga misma pestaña, refresh rotativo, logout, caducidad |
| 04 | Catálogo | Precio CLP, descripción, origen, stock, categoría, unidad; lectura y filtro |
| 05 | Carrito | Agregar/quitar/editar cantidades, total y control de stock |
| 06 | Gestión de productos | Administrador crea/lista/consulta/edita/elimina sin romper historial |
| 07 | Gestión de usuarios | Administrador crea/lista/consulta/edita/roles/desactiva/reactiva; no auto-bloqueo |
| 08 | Pedidos | Cliente envía dirección y cantidades; servidor obtiene precios, descuenta stock en transacción, idempotencia; lectura propia |
| 09 | Órdenes | Vendedor/administrador lectura; vendedor no puede escribir ni usar carrito |
| 10 | Boleta y detalle | Comprobante académico único, total y líneas verificables |
| 11 | REST | Cinco dominios REST, DTOs, validación y Swagger único (24 operaciones) |
| 12 | Datos | Un esquema MySQL con siete entidades, persistencia y consistencia tras reinicio |
| 13 | Despliegue | EC2, RDS, TLS, Nginx y evidencia funcional |

Fuera del núcleo EP3 salvo confirmación docente: edición de perfil propio con teléfono, requisitos adicionales de registro de EP1 (apellidos, fecha nacimiento, región/comuna), contacto/blog/video de entregas previas, fechas de entrega, notificaciones, seguimiento real, reseñas, fidelización, mapa y pagos. No presentarlos como implementados; revisar alcance acumulativo con docente. La prioridad es validar el núcleo completo, sin nuevas funciones. Las preferencias de apariencia (claro/oscuro/dispositivo, texto y movimiento) son mejoras de usabilidad existentes, no un indicador adicional de la rúbrica.

Catálogo inicial (caso págs. 6, 8–10): FR001 Manzanas Fuji 1200/150 kg, FR002 Naranjas Valencia 1000/200 kg, FR003 Plátanos Cavendish 800/250 kg, VR001 Zanahorias Orgánicas 900/100 kg, VR002 Espinacas Frescas 700/80 bolsas 500 g, VR003 Pimientos Tricolores 1500/120 kg, PO001 Miel Orgánica 5000/50 frascos 500 g. PO003 Quinua Orgánica y PL001 Leche Entera enumerados sin precio/stock detallado; admin los incorpora con datos aprobados. Categorías: Frutas Frescas, Verduras Orgánicas, Productos Orgánicos, Productos Lácteos. Orígenes explícitos del caso: Valle del Maule y O'Higgins; restantes no informados. Stock crítico inicial 5 (decisión de fixture, no cifra del enunciado).

RNF: sin secretos en Git; validación server-side, DTO, transacciones, idempotencia, logs sin datos sensibles, interfaces responsivas legibles. Precios CLP enteros y unidades enteras de venta; no fracciones de kg en este MVP. No cobrar ni simular pago. Revalidar antes de entregar.

Trazabilidad: IE3.1.1 RF01,06–10,12; IE3.2.1 RF06,07,11; IE3.2.2 RF04–11; IE3.3.1 RF01,02,07; IE3.3.2 RF03; IE3.3.3 RF02,06,07,09. La evidencia técnica de RF01–RF12 está registrada para el monolito en [evidencia-monolito](evidencia-monolito/README.md). RF13 queda pendiente de comprobación en AWS. [Validación previa al despliegue](VALIDACION_PREDEPLOY_EP3.md)

## Alcance, actores y restricciones

El sistema permite operar una tienda agrícola de demostración: visitante consulta y registra cuenta; cliente compra y consulta sus propios comprobantes; vendedor consulta productos y órdenes; administrador mantiene productos y cuentas. Las ventas son académicas, no hay cobro ni documento tributario. El panel de vendedor solo agrega vistas de lectura de información autorizada; no amplía sus permisos. El administrador no compra porque Pedidos restringe la operación al rol CLIENTE.

### Interfaces y entorno

React 19, Vite, Bootstrap 5; una aplicación Spring Boot/Java 21 con cinco módulos, REST versionada /api/v1 y Swagger; MySQL 8.4 con un esquema; proxy Vite en local, Nginx y TLS en EC2/RDS en destino. No incluir secretos, dependencias o bases de datos en el ZIP. El modo demo del Site y el catálogo fotográfico de laboratorio son independientes de la ejecución oficial.

### Criterios de verificación

| Indicador | Prueba de aceptación que debe quedar registrada |
|---|---|
| IE3.1.1 | Cinco módulos en una aplicación conectada a MySQL; pedido, stock, comprobante y persistencia al reiniciar |
| IE3.2.1 | CRUD de productos y usuarios con Swagger, códigos HTTP y validación |
| IE3.2.2 | Cliente real React → REST → servicio → SQL; respuesta visible; fallo y reintento |
| IE3.3.1 | JWT firmado, roles, token vencido/inválido y rotación; 401/403 y aislamiento por propietario |
| IE3.3.2 | Recarga, renovación, expiración y cierre; sin mostrar datos de otra cuenta |
| IE3.3.3 | Tres perfiles, navegación directa y acciones no permitidas; servidor rechaza intento |
| AWS (docente) | Arranque, un proceso Java, RDS privada, TLS, smoke y recorrido externo |

Fuentes de aceptación: [rúbrica y checklist](ENTREGA_EP3_CHECKLIST.md), [contratos](CONTRATOS_API.md), [modelo](BD_MODELO_EP3.md) y [registro de pruebas](VALIDACION_PREDEPLOY_EP3.md). El PASS de laboratorio no certifica AWS; el alcance acumulativo, el formato final de entrega y la alternativa de tests deben confirmarse con el docente antes de dar la ERS por aprobada.
