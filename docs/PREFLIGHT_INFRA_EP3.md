# Preflight de infraestructura — EP3

Fecha: 28-11-2026. Revisión sobre main af98d85f3d2707cc4f5485d11d7d282c715fd469. Resultado: PASS parcial de infraestructura local, no PASS AWS.

## Evidencia del entorno
- Nginx 1.26.3, systemd 257 (257.9-1~deb13u1), ejecución local aislada.
- Plantillas recuperadas de GitHub y reconstruidas byte a byte: git hash-object confirmó nginx.conf df17094ea9418d3fcdc0533a93c74fa8a27e165d; proxy-headers.conf 7003570eead846af270bb7ea530a6f90b06cdae5; huertohogar-monolito.service 6be23eed1623f302e914a9e1045c6300594cebe2.
- systemd-analyze verify sobre la unidad exacta: salida 0 sin diagnósticos. No se inició systemd ni el servicio Java.
- Nginx ejecutado en directorio temporal con puertos loopback libres, certificado autofirmado para huerto.test verificado por el cliente, raíz SPA sintética y upstream HTTP Python de eco. Únicas adaptaciones: dominio, puertos, rutas temporales de TLS/estáticos/snippet y destino loopback. No se tocaron las reglas de rutas, cabeceras o reescrituras.

## Salida observada

```text
nginx: configuration file syntax is ok
nginx: configuration file test is successful
PASS 24/24 REST operations routed to synthetic upstream; method, body, JWT header, idempotency and HTTPS forwarded
PASS 13/13 unknown/internal/Swagger/missing asset paths return 404
PASS 3/3 SPA and static routes
PASS HTTP redirect 308 and ACME exception; TLS hostname and local certificate verified
systemd-analyze exit=0
```

Las 24 operaciones se probaron con los métodos del catálogo y un id=1 sintético, incluyendo la reescritura /usuarios-api. Se comprobó el cuerpo JSON, Authorization, Idempotency-Key, Host, X-Forwarded-Proto y X-Content-Type-Options. Rutas negativas: /api, /api/v1/unknown, /api/v1/interno/identidad, /usuarios-api, /usuarios-api/api/v1/unknown, /api/v1/auth/login, /api/v1/admin/usuarios, /v3/api-docs, /v3/api-docs/swagger-config, /swagger-ui, /swagger-ui.html, /swagger-ui/index.html y /assets/missing.js. SPA raíz y /productos/1, archivo estático /assets/fixture.js; redirect 308 conserva query y excepción ACME devuelve 200.

## Límites y siguiente paso
El entorno no dispone de Maven ni Docker; git ls-remote falló por resolución DNS de github.com. No se pudo regenerar el JAR ni ejecutar el gate completo sobre main. La validación de API, JWT real y MySQL corresponde al corte 5304be0, acreditado por Codex. No se probaron certificados públicos, RDS ni arranque real con systemd. No se crearon recursos AWS.

La revisión también detectó instrucciones obsoletas en el README del directorio deploy; se sustituyeron por referencia al runbook de main. El nombre correcto del snippet es el que usa nginx.conf: huertohogar-monolito-proxy.conf (el comentario del snippet antiguo no coincide, no altera su ejecución). No se modificaron las plantillas ejecutables ni Java/React.

Siguiente: gate completo en Codex Cloud/PC sobre main final, guardar SHA y manifiesto, conservar subcarpeta release para transferencia; luego operador autorizado sigue [runbook AWS](DESPLIEGUE_AWS_EP3.md). No benchmarks ni GitHub Actions.
