# Validación integral del monolito modular EP3

**Resultado PASS.** El gate completo terminó con salida 0 en un checkout limpio de `experiment/monolito-modular-ep3`. El código probado es [`5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f`](https://github.com/dante1603/HuertoHogar-3/commit/5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f). El punto de partida fue `b6d52537da0228d981e69025e98ec1b18b91cf32`.

```bash
bash backend/monolito/qa/gate.sh
```

Ejecución local en Codex Cloud el 28 de noviembre de 2026 UTC. Maven usó el proxy y el almacén de certificados del entorno. Java 21, Maven, Node 22, Docker, Python, OpenSSL, Chromium, Playwright y el digest de MySQL figuran en [entorno.txt](entorno.txt).

## Resultados

| Comprobación | Resultado |
|---|---|
| Estructura e imports | 71 clases Java principales, 7 entidades, 5 dominios funcionales, 1 aplicación y 1 política de seguridad. Capas convencionales y cliente HTTP centralizado en `src/lib/client.js`. |
| Maven | 19/19 casos Java, sin errores ni omitidos. Compilación y empaquetado correctos. |
| Frontend | 57/57 pruebas unitarias, 51 archivos de imagen verificados y compilación React/Vite correcta. |
| DOM de escritorio y móvil | 100/100 comprobaciones. 25 por cada combinación de escritorio/móvil y normal/demo. El viewport móvil efectivo de la suite DOM fue de 390 px. |
| Chromium con Spring Boot y MySQL reales | 12 combinaciones de anchos y temas para el catálogo y 4 recorridos funcionales (registro móvil, cliente, vendedor y administrador). Sin excepciones JavaScript. |
| HTTP y transacciones | Registro, inicio y cierre de sesión, rotación de refresh, permisos y propiedad de datos, CRUD de usuarios y productos, compra, stock, rollback, carreras, idempotencia, emisión y consulta de boletas y detalles. |
| Persistencia | Tras reiniciar la JVM con la misma base MySQL se recuperaron el pedido, el stock, la boleta y sus detalles. |
| Operaciones REST y JWT | Las 24 operaciones documentadas se ejercitaron por HTTP y coinciden con OpenAPI. Las 18 protegidas declaran `bearerAuth` y devolvieron HTTP 401 sin JWT. |
| SQL y arranque | MySQL 8.4.13, un esquema `huertohogar_monolito` y una instancia de Spring Boot en el puerto 8080. [Conteos SQL](mysql-conteos.tsv) y [arranques](backend-saneado.log). |
| Administrador inicial | El perfil offline creó una cuenta administradora y siete productos en un volumen vacío. Un segundo intento fue rechazado. Se comprobó inicio de sesión y acceso con JWT de administrador. |
| Release local | Se empaquetaron un JAR ejecutable, el frontend y las plantillas de despliegue. `sha256sum -c SHA256SUMS` verificó los 64 archivos del release. |

[Log saneado del gate](gate-saneado.log) · [OpenAPI generado](openapi.json) · [Manifiesto SHA-256](SHA256SUMS) · [SHA probado](COMMIT)

## Defectos y correcciones

- `AdminUsuarioService` conservaba dos imports comodín de paquetes retirados durante la reorganización. El chequeo de estructura lo reprodujo en el SHA base. Se reemplazaron por los cuatro imports explícitos de `model` y `repository`. [Corrección](https://github.com/dante1603/HuertoHogar-3/commit/751c7246549789ca3b021561a6ee3639055d5630)
- La expresión regular del gate tenía escapes duplicados y reconocía 54 líneas del documento como filas REST. Se corrigió el patrón y se verificaron las 24 filas y los 18 requisitos JWT, incluidos los rechazos HTTP anónimos. Se añadieron consultas autenticadas para completar la cobertura de lectura y se capturó el catálogo móvil completo. [Corrección y comprobaciones](https://github.com/dante1603/HuertoHogar-3/commit/5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f)

## Capturas del catálogo con datos de laboratorio

| Vista | Claro | Oscuro |
|---|---|---|
| Escritorio · 1280 px | [PNG](capturas/catalogo-1280-light.png) | [PNG](capturas/catalogo-1280-dark.png) |
| Móvil · 360 px, página completa | [PNG](capturas/catalogo-360-light.png) | [PNG](capturas/catalogo-360-dark.png) |

Se revisaron los siete productos oficiales, sus fotos, la ausencia de placeholders y el estado de foco tras cargar el catálogo. Para la publicación se eligieron las cuatro capturas del catálogo público. Los logs son extractos de las etapas verificadas y omiten rutas del entorno, identificadores de laboratorio y trazas sin relevancia para el resultado.

## Límites de esta validación

El PASS corresponde al gate monolítico. La comprobación de las plantillas Nginx y systemd se limitó a la revisión estática y a su inclusión en el release. Nginx no estaba instalado en el entorno y `systemd-analyze verify` quedó bloqueado al intentar crear `/run/systemd` en un sistema de archivos de solo lectura. El gate comprobó las rutas mediante Vite y el arranque mediante Java. AWS y la revisión final de la entrega académica quedan fuera de este resultado.
