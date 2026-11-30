# Modelo de datos — monolito modular

Un esquema MySQL 8.4: huertohogar_monolito. Siete entidades JPA; Hibernate ddl-auto=update sobre esquema nuevo (no es un sistema de migraciones). [Conteos de laboratorio](evidencia-monolito/mysql-conteos.tsv).

| Dominio | Tabla | Campos y restricciones principales |
|---|---|---|
| Usuarios | usuario | id_usuario, nombre_usuario, rut_usuario único, email_usuario único, direccion_usuario, contrasena_usuario (hash BCrypt), fecha_hora_creacion_usuario, rol_usuario, activo, version_seguridad |
| Usuarios | refresh_sesion | id, token_hash único, usuario_id, expira_en |
| Catálogo | producto | id, sku único, nombre, descripcion, precio DECIMAL(12,0), stock, origen, categoria, unidad, stock_critico |
| Pedidos | pedido | id, cliente_id, clave_idempotencia, huella_solicitud, direccion_entrega, estado, total DECIMAL(14,0), creado_en; cliente/clave únicos |
| Pedidos | linea_pedido | id, pedido_id (relación JPA), producto_id, nombre_producto, cantidad, precio_unitario, subtotal |
| Boleta | boleta | id_boleta, pedido_id único, id_usuario_compra, fecha_hora_boleta, total_venta |
| Detalle | detalle_boleta | id_detalle, id_boleta, numero_linea, id_producto, nombre_producto, cantidad_producto, precio_unitario, total_venta, fecha_hora_venta; boleta/línea únicos |

Las referencias de dominio son lógicas salvo la relación JPA pedido–líneas; no afirmar FK adicionales sin comprobar DDL real. Usuario conserva historial con baja lógica. Pedido guarda snapshot de precio y cantidades; bloqueo de filas y transacción local evitan sobreventa y rollback deja stock/pedido coherentes. Reintentos idempotentes y restricciones únicas previenen duplicación. No migrar ni borrar datos previos; primera instalación sobre esquema nuevo. Antes de entregar, documentar DDL real mediante INFORMATION_SCHEMA o SHOW CREATE TABLE sin datos personales.
