# Manual de usuario — HuertoHogar EP3

Versión de revisión · 28-11-2026. Para instalar y arrancar, consultar la [guía técnica](GUIA_EJECUCION.md). El propietario aceptó el diseño y las capturas nuevas del catálogo. Las figuras actuales corresponden al laboratorio monolítico 5304be0, no a AWS. Las capturas de otros recorridos siguen pendientes de obtención.

## 1. Cliente

1. Abrir Inicio o Productos; buscar o filtrar, seleccionar un producto para consultar precio, unidad, stock y descripción.
2. Agregar al carrito; ajustar unidades con los controles de cantidad. Si el producto está agotado no se debe añadir.
3. Registrarse o ingresar con una cuenta cliente real. Revisar el carrito y la dirección de entrega.
4. Confirmar el pedido. El servidor calcula el importe; si hay discrepancias, revisar el resultado. No repetir una compra ante un fallo ambiguo sin usar la recuperación prevista.
5. En Mis pedidos, abrir el pedido y consultar el comprobante y sus líneas. Se trata de un documento académico sin valor tributario, no se realiza pago real.

![Catálogo escritorio claro](evidencia-monolito/capturas/catalogo-1280-light.png)

*Figura 1. Catálogo del monolito con datos de laboratorio.*

[Comprobante histórico, referencia del sistema anterior](https://github.com/dante1603/HuertoHogar-3/tree/archive/ep3-distribuido-2026-11-28/docs/evidencia-v4/capturas/boleta-laboratorio.png). No acredita la imagen de la versión actual.

## 2. Vendedor

1. Iniciar sesión con una cuenta autorizada de vendedor.
2. En su área de trabajo, consultar inventario y detalle de productos.
3. Abrir Órdenes y revisar pedidos. No puede crear/editar/eliminar productos, comprar ni administrar usuarios. Si una URL directa requiere otro rol, debe aparecer acceso restringido.

[Inventario vendedor histórico](https://github.com/dante1603/HuertoHogar-3/tree/archive/ep3-distribuido-2026-11-28/docs/evidencia-v4/capturas/inventario-vendedor-360-dark.png).

## 3. Administrador

1. Iniciar sesión con una cuenta autorizada y abrir Panel.
2. En Inventario, usar el formulario para crear o editar SKU, nombre, descripción, precio, stock, origen, categoría, unidad y umbral crítico; guardar y comprobar el listado.
3. Para dar de baja un producto, usar la acción disponible y atender restricciones de stock reservado/historial.
4. En Usuarios, crear cuentas, modificar datos y roles permitidos, desactivar o reactivar. No se puede modificar el propio rol, estado o correo.
5. Consultar pedidos y volver al panel; verificar que las modificaciones se reflejen en los listados.

[Administración histórica](https://github.com/dante1603/HuertoHogar-3/tree/archive/ep3-distribuido-2026-11-28/docs/evidencia-v4/capturas/administracion-1280.png).

## 4. Cuenta, navegación y preferencias

Desde Mi cuenta, revisar identidad y cerrar sesión. La recarga de la misma pestaña conserva la sesión mientras sea válida. Usar Accesibilidad y apariencia para elegir tema claro, oscuro o del dispositivo, aumentar el texto y reducir movimiento. Los ajustes no cambian el rol ni requieren cuenta. El selector de cuentas de prueba aparece exclusivamente en modo demo; no utilizarlo como prueba de autenticación real.

[Catálogo móvil claro](evidencia-monolito/capturas/catalogo-360-light.png) · [Catálogo móvil oscuro](evidencia-monolito/capturas/catalogo-360-dark.png).

## 5. Capturas finales por incorporar

Obtener con datos sintéticos, sin contraseñas, tokens ni información personal real. Identificar fecha, SHA, ambiente y perfil. Conservar las siete capturas históricas sin sobrescribir sus hashes.

| Recorrido | Captura final requerida |
|---|---|
| Visitante/cliente | Inicio, catálogo, detalle, registro/login, carrito, pedido y comprobante |
| Vendedor | Menú, inventario, órdenes y restricción de una URL no permitida |
| Administrador | Panel, alta/edición/baja de producto y usuario, estado tras recarga |
| Preferencias | Tema claro/oscuro, vista móvil, texto aumentado |
| Integración | Swagger único y resultado de operación; se adjunta al informe técnico |
| AWS | URL HTTPS y recorrido real; registrar entorno sin secretos |

El catálogo ya tiene cuatro capturas actuales; las restantes figuras de los recorridos se obtendrán para la entrega si se requieren. [Evidencia monolítica](evidencia-monolito/README.md) · [Checklist](ENTREGA_EP3_CHECKLIST.md).
