# HuertoHogar EP3 — Release final pre-AWS

**28-11-2026 · PASS de laboratorio y release verificado. AWS pendiente.**

Código probado: [0d921bee1953cc0845a98c9ccb2884ad78da25a7](https://github.com/dante1603/HuertoHogar-3/commit/0d921bee1953cc0845a98c9ccb2884ad78da25a7). El clon aislado de `main` estaba limpio y su SHA coincidía con el remoto antes de ejecutar `bash backend/monolito/qa/gate.sh`. Salida 0.

## Gate integral

| Control | Resultado observado |
|---|---|
| Arquitectura | Una aplicación Spring Boot, una JVM, cinco dominios y un esquema MySQL. Control estático de 71 clases Java y siete entidades |
| Maven | 19/19, sin fallos, errores ni omisiones. `clean verify` generó el JAR |
| React | 57/57 en Node, 100/100 escenarios DOM con backend simulado (25 por combinación de modo normal/demo y escritorio/móvil), 51 recursos validados y build Vite de producción |
| Chromium con backend real | 12 combinaciones de catálogo por ancho y tema, cuatro recorridos integrados de registro, cliente, vendedor y administrador |
| Spring Boot y MySQL 8.4.13 | JWT, roles, rotación de refresh, logout, revocación, CRUD, transacciones, rollback, concurrencia, stock e idempotencia. Boletas y líneas aisladas por propietario. Persistencia tras reiniciar la JVM |
| REST | Inventario OpenAPI cotejado con 24 operaciones, seis públicas y 18 con requisito JWT. Las 18 protegidas devolvieron 401 sin sesión. El gate ejercitó los permisos por rol en sus recorridos HTTP y Chromium |
| Bootstrap | Inicialización offline en un esquema nuevo, administrador autenticado y siete productos. Segundo intento rechazado |
| Release | 64/64 entradas verificadas por SHA-256 en el gate y nuevamente tras extraer el TAR.GZ |

Laboratorio Debian 13 x86-64 con Java Temurin 21.0.13+9, Maven 3.9.12, Node 22.23.5, npm 10.9.9, Python 3.12.14, Docker 29.9.2 y Compose 2.40.3. MySQL se ejecutó en volúmenes efímeros aislados. [Log saneado](gate-saneado.log)

## Infraestructura local

Nginx 1.30.8 real con TLS local, frontend de producción, el mismo `app.jar` y MySQL real. Se adaptaron únicamente los puertos y rutas del laboratorio, el nombre del host, el certificado y las rutas internas de trabajo del contenedor. El cliente validó el nombre `huerto.test` contra el certificado local. Pasaron 23 comprobaciones HTTP/HTTPS, incluidas SPA, JS estático, catálogo, login reescrito, 401 sin JWT, 403 de cliente en administración, acceso autenticado por rol, 404 para Swagger/OpenAPI y rutas internas, redirección 308 y excepción ACME. Se verificó la escucha de Spring Boot y la publicación de MySQL solo en loopback.

`systemd-analyze verify` devolvió 0 sobre la unidad exacta en un contenedor Debian aislado con systemd 257. El análisis fue estático y usó un ejecutable de sustitución en la ruta de Java. El sandbox directo tenía `/run` de solo lectura. El arranque de Java se comprobó en el ensayo de Nginx, fuera de systemd. [Log de infraestructura](infraestructura-saneada.log)

La revisión del [runbook AWS](../DESPLIEGUE_AWS_EP3.md) cotejó rutas de instalación, symlinks, unidad, archivo de entorno, esquema, bind y proxy. El nombre de snippet que usa la configuración y que instala el runbook es `huertohogar-monolito-proxy.conf`. El comentario dentro de `proxy-headers.conf` conserva el nombre anterior. La unidad también conserva la palabra «experimental» en su descripción. Ambos textos son informativos.

## Paquete

| Campo | Valor |
|---|---|
| Archivo | `HuertoHogar-EP3-0d921bee.tar.gz` |
| Tamaño | 66 720 988 bytes |
| SHA-256 del TAR.GZ | `77a97c624f7e8cbe2d15c101d003038c5d80606303a6ff7f8326f3544dba1620` |
| SHA-256 del manifiesto | `fb90847619bde81291c757d71c2e64137065056936e7bb67dc1143c16e89f7f2` |

El paquete contiene `app.jar`, frontend compilado, plantillas de despliegue, `COMMIT` y `SHA256SUMS`. Se conserva en los archivos compartidos del entorno de entrega. GitHub conserva el informe y los archivos de verificación. El empaquetado fijó permisos de lectura y recorrido para el frontend frente a la umask restrictiva del laboratorio. Para mantener esos modos durante la extracción:

```bash
sha256sum -c PAQUETE.SHA256
mkdir release-ep3
tar -xzpf HuertoHogar-EP3-0d921bee.tar.gz -C release-ep3
(cd release-ep3 && sha256sum -c SHA256SUMS && cat COMMIT)
```

[SHA del código](COMMIT) · [Manifiesto por archivo](SHA256SUMS) · [Hash del TAR.GZ](PAQUETE.SHA256) · [Verificación tras extraer](verificacion-archivo.txt)

## Incidencias y límites

- El checkout preexistente estaba en un SHA anterior con arquitectura distribuida. El gate se ejecutó en un clon limpio del `main` remoto.
- El primer intento se detuvo antes de compilar porque Maven rechazó el certificado de la red administrada. Se usó el almacén Java de certificados del sistema y se repitió el gate completo.
- La consulta de GitHub Releases por CLI fue rechazada por la red del entorno. El TAR.GZ se conservó como archivo del entorno. Las comprobaciones de archivos se repitieron sobre el TAR.GZ extraído.
- No se reprodujeron defectos de aplicación. Se publican cambios documentales y evidencia. AWS, RDS con TLS de destino, DNS, certificado público, arranque con systemd, smoke externo y aprobación académica siguen pendientes.

## Instalación en AWS

1. Con operador autorizado, comprobar EC2 Ubuntu/Java 21, RDS MySQL privada, grupos de seguridad, DNS, certificado y acceso SSH. Confirmar esquema nuevo o acordar backup y procedimiento con el responsable.
2. Transferir el TAR.GZ. Verificar SHA-256, extraer con permisos y comprobar `COMMIT` y `SHA256SUMS` antes de copiar archivos.
3. Preparar cuenta RDS de privilegios mínimos, CA raíz y truststore. Configurar JDBC con `VERIFY_IDENTITY` y secretos fuera de Git. Instalar el único servicio y ambos enlaces `current`. Ejecutar el bootstrap offline una sola vez sobre esquema vacío.
4. Ejecutar `systemd-analyze verify` y `nginx -t` en EC2. Arrancar el servicio, habilitar HTTPS y comprobar desde una red externa roles, sesión, pedido, comprobante, persistencia y puertos privados. Registrar resultados y preparar rollback según el runbook. [Comandos de instalación](../DESPLIEGUE_AWS_EP3.md)
