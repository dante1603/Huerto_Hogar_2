# Contratos REST — índice canónico

La referencia única de las 24 operaciones es [ENDPOINTS.md](ENDPOINTS.md), con método, ruta, controlador, permisos, entrada, respuesta y códigos. [OpenAPI 3.1 generado](evidencia-monolito/openapi.json) es evidencia del SHA probado. Swagger local: http://localhost:8080/swagger-ui.html; JSON: http://localhost:8080/v3/api-docs. AWS: túnel SSH autorizado, no exposición pública.

El prefijo /api/v1 es común. Vite/Nginx reescriben /usuarios-api para autenticación y usuarios. JWT Bearer salvo seis operaciones públicas; la propiedad se verifica además en servidor. No exigir CRUD artificial a comprobantes inmutables.

Demostrar CRUD de producto y usuario con administrador, escritura sin JWT (401), con vendedor (403), registro CLIENTE, compra idempotente, lectura de comprobante propio y denegación de acceso ajeno. No publicar tokens. Los DTO y OpenAPI determinan forma de los JSON. Véase [integración](INFORME_INTEGRACION_EP3.md).
