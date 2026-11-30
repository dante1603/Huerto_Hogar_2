# Informe de integración — EP3

**PASS de laboratorio:** código 5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f. [Informe y logs](evidencia-monolito/README.md). La entrega AWS aún no está validada.

## Arquitectura y flujo
```mermaid
sequenceDiagram
 participant R as React/client.js
 participant A as Spring Boot
 participant DB as MySQL
 R->>A: POST auth/login
 A->>DB: Validar usuario BCrypt
 A-->>R: JWT + refresh
 R->>A: GET productos
 A->>DB: Consulta catálogo
 A-->>R: Productos
 R->>A: POST pedidos + JWT + Idempotency-Key
 A->>DB: Transacción: bloqueos, stock, snapshot, pedido
 DB-->>A: Commit o rollback
 A-->>R: Pedido y total CLP
 R->>A: POST boletas
 A->>DB: Verificar pedido, guardar comprobante
 R->>A: POST detalles-boleta
 A->>DB: Verificar snapshot, guardar líneas
 A-->>R: Detalle
```
Prefijo /api/v1 omitido por legibilidad; usuarios pasa por /usuarios-api en proxy. No HTTP entre módulos. Spring Security valida JWT y vigencia en cada solicitud. La sesión se conserva en sessionStorage en la pestaña; refresh rotativo y logout revoca refresh, no el access token individual. La seguridad real reside en servidor, no en guardas React. No afirmar protección absoluta frente a XSS.

| Indicador | Evidencia laboratorio | Estado |
|---|---|---|
| IE3.1.1 | 19 Maven, MySQL 8.4 real, transacción, persistencia tras reinicio | PASS |
| IE3.2.1 | CRUD, OpenAPI con 24 operaciones | PASS |
| IE3.2.2 | HTTP y Chromium con backend/BD reales | PASS |
| IE3.3.1 | 18 rutas sin JWT devuelven 401, roles/propiedad/refresh | PASS |
| IE3.3.2 | Recarga, renovación y logout; 57 Node y 100 DOM | PASS |
| IE3.3.3 | Recorridos cliente, vendedor y administrador, guardas y servidor | PASS |
| AWS | Plantillas y release; Nginx/systemd sin ejecución validada | Pendiente |

No son calificaciones docentes. Las pruebas DOM con mocks no sustituyen navegador integrado; el Site es demostración visual. [Contrato](ENDPOINTS.md) · [Modelo](BD_MODELO_EP3.md) · [Validación](VALIDACION_PREDEPLOY_EP3.md) · [Despliegue](DESPLIEGUE_AWS_EP3.md).
