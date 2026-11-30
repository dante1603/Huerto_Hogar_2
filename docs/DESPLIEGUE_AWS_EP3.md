# Despliegue AWS — HuertoHogar EP3

**Preparado, no desplegado.** Main monolítico, código de aplicación probado en 5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f. En Codex no se verificaron Nginx/systemd. Una auditoría posterior verificó Nginx real con upstream sintético y la unidad con systemd-analyze verify; ver [preflight local](PREFLIGHT_INFRA_EP3.md). No crear recursos ni asumir costos sin autorización. Operador debe confirmar EC2, RDS, región, DNS, certificados y acceso SSH antes de ejecutar. No usar datos o credenciales de la arquitectura anterior.

## 0. Arquitectura
Una EC2 Ubuntu 24.04 con Java 21 y Nginx; un servicio huertohogar-monolito, puerto 8080 solo loopback, frontend estático en HTTPS 443; RDS MySQL 8.4 (o versión 8.x compatible comprobada) privado, esquema nuevo huertohogar_monolito. SG EC2: SSH 22 solo IP autorizada, 80/443 según demo. SG RDS: TCP 3306 solo desde SG EC2; no publicar 8080/3306. Sin MySQL Docker en EC2 si RDS es la base. Confirmar disco, memoria disponible y que no estén ocupados los puertos por la versión anterior; no exigir benchmark comparativo. No detener servicios ajenos.

## 1. Generar release
Desde checkout limpio de main, en Linux/WSL/Codex con herramientas del gate:
```bash
git status --short
git rev-parse HEAD
bash backend/monolito/qa/gate.sh
```
Seguir [validación](VALIDACION_PREDEPLOY_EP3.md). El gate genera un directorio temporal privado; tomar únicamente su subcarpeta release después de salida 0. Transferir el directorio completo por SCP/SSH autorizado (no transferir .env ni logs con secretos). En EC2, dentro de la carpeta recibida:
```bash
sha256sum -c SHA256SUMS
cat COMMIT
```
Contrastar con el SHA aprobado de main. No reutilizar el manifiesto histórico para un build nuevo. Si falta archivo, hash o PASS, STOP.

## 2. EC2 y RDS
Instalar herramientas mediante operador, en una EC2 Ubuntu autorizada:
```bash
sudo apt update
sudo apt install openjdk-21-jre-headless nginx mysql-client ca-certificates curl openssl
java -version
```
Comprobar RDS privada y resolución DNS de su endpoint. Descargar CA oficial de RDS desde https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html y verificar certificados raíz antes de importarlos; no desactivar TLS ni usar IP en JDBC. Conectar como operador RDS con contraseña interactiva:
```bash
mysql --host=ENDPOINT_RDS_REAL --port=3306 --ssl-mode=VERIFY_IDENTITY --ssl-ca=/ruta/ca-rds.pem -u ADMIN_RDS -p
```
En SQL, comprobar primero:
```sql
SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA
 WHERE SCHEMA_NAME='huertohogar_monolito';
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
 WHERE TABLE_SCHEMA='huertohogar_monolito';
```
Si esquema/cuenta existen, STOP y verificar con responsable; no borrar ni reciclar datos. Primera instalación autorizada en esquema nuevo:
```sql
CREATE DATABASE huertohogar_monolito CHARACTER SET utf8mb4;
CREATE USER 'huerto_monolito'@'%' IDENTIFIED BY RANDOM PASSWORD REQUIRE SSL;
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
 ON huertohogar_monolito.* TO 'huerto_monolito'@'%';
```
Guardar la contraseña generada en privado, no capturar salida. El '%' no abre acceso de red: limitar SG y no publicar RDS. Hibernate usa ddl-auto=update; no ampliar permisos a ciegas si falla. Para futuras actualizaciones, snapshot/backup autorizado y revisión DDL; no volver a inicializar.

## 3. Instalar release y configurar secretos
Desde carpeta release verificada:
```bash
release="$(pwd -P)"
sha="$(cat COMMIT)"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || exit 1
sudo install -d -m 0755 /opt/huertohogar-monolito/releases /var/www/huertohogar-monolito/releases /etc/huertohogar-monolito
id huerto-monolito >/dev/null 2>&1 || sudo useradd --system --user-group --no-create-home --shell /usr/sbin/nologin huerto-monolito
sudo test ! -e "/opt/huertohogar-monolito/releases/$sha" || exit 1
sudo test ! -e "/var/www/huertohogar-monolito/releases/$sha" || exit 1
sudo install -d -m 0755 "/opt/huertohogar-monolito/releases/$sha" "/var/www/huertohogar-monolito/releases/$sha"
sudo install -m 0644 "$release/app.jar" "/opt/huertohogar-monolito/releases/$sha/app.jar"
sudo cp -a "$release/frontend/." "/var/www/huertohogar-monolito/releases/$sha/"
sudo chown -R root:root "/opt/huertohogar-monolito/releases/$sha" "/var/www/huertohogar-monolito/releases/$sha"
sudo install -m 0644 "$release/deploy/huertohogar-monolito.service" /etc/systemd/system/
sudo install -d -m 0755 /etc/nginx/snippets
sudo install -m 0644 "$release/deploy/proxy-headers.conf" /etc/nginx/snippets/huertohogar-monolito-proxy.conf
if ! sudo test -e /etc/huertohogar-monolito/app.env; then
  sudo install -o root -g root -m 0600 "$release/deploy/app.env.example" /etc/huertohogar-monolito/app.env
fi
sudoedit /etc/huertohogar-monolito/app.env
```
El nombre correcto del snippet es huertohogar-monolito-proxy.conf, tal como lo incluye Nginx; el comentario de la plantilla histórica dice otro nombre, no seguirlo. Completar DB_URL, DB_PASSWORD, JWT_SECRET_BASE64 (openssl rand -base64 32, en privado), APP_ALLOWED_ORIGINS=https://DOMINIO_REAL. Mantener DB_USER=huerto_monolito, SERVER_ADDRESS=127.0.0.1, SERVER_PORT=8080. No copiar .env local ni activar demo/lab-seed. Crear truststore PKCS12 dedicado desde raíces RDS oficiales, por ejemplo para cada raíz verificada:
```bash
keytool -importcert -alias rds-root-1 -file /ruta/raiz-rds-verificada.pem -storetype PKCS12 -keystore /tmp/rds-truststore.p12 -storepass changeit
sudo install -o root -g root -m 0644 /tmp/rds-truststore.p12 /etc/huertohogar-monolito/rds-truststore.p12
```
Repetir importación con alias distinto si hay varias raíces; instalar después de completarlas. changeit protege certificados públicos, no secretos privados. URL JDBC de plantilla usa VERIFY_IDENTITY; no debilitarlo. Validar que los archivos existan y permisos del env sean 0600.

## 4. Inicialización offline (solo primer arranque)
Antes de apuntar current, registrar destinos previos con readlink si existen, y asegurar que current no sea un directorio real. Con servicio detenido, activar symlinks al release:
```bash
sudo ln -sfn "releases/$sha" /opt/huertohogar-monolito/current
sudo ln -sfn "releases/$sha" /var/www/huertohogar-monolito/current
sudo systemctl daemon-reload
sudo systemd-analyze verify /etc/systemd/system/huertohogar-monolito.service
```
Si la instancia ya tiene datos o un servicio existente, no ejecutar el siguiente bootstrap. Solo primera instalación, esquema confirmado vacío y sin servicio web: copiar temporalmente app.env como root con 0600; editar con sudoedit y añadir MONOLITO_BOOTSTRAP_CONFIRM=INITIALIZE_EMPTY_MONOLITH, MONOLITO_ADMIN_NAME, MONOLITO_ADMIN_RUT (válido), MONOLITO_ADMIN_EMAIL, MONOLITO_ADMIN_ADDRESS, MONOLITO_ADMIN_PASSWORD (12–72 bytes). Valores autorizados y privados. No guardar en Git ni pasar contraseñas por argumentos.
```bash
sudo systemctl stop huertohogar-monolito
sudo install -o root -g root -m 0600 /etc/huertohogar-monolito/app.env /etc/huertohogar-monolito/bootstrap.env
sudoedit /etc/huertohogar-monolito/bootstrap.env
sudo systemd-run --unit=huertohogar-bootstrap --wait --collect \
  --property=User=huerto-monolito --property=Group=huerto-monolito \
  --property=EnvironmentFile=/etc/huertohogar-monolito/bootstrap.env \
  /usr/bin/java -jar /opt/huertohogar-monolito/current/app.jar \
  --spring.profiles.active=bootstrap-admin --spring.main.web-application-type=none
```
Comprobar salida y journal del bootstrap (sin compartir secretos). Eliminar bootstrap.env aun si falla. No repetir sobre base con datos. Crea administrador y siete productos; un segundo intento fue rechazado en laboratorio. Si falla, detener y revisar; no abrir el sitio. Luego:
```bash
sudo rm /etc/huertohogar-monolito/bootstrap.env
sudo systemctl enable --now huertohogar-monolito
sudo systemctl status huertohogar-monolito --no-pager
curl --fail --silent http://127.0.0.1:8080/api/v1/productos
```
Verificar siete productos en base nueva. Si hay error, revisar journal local; no desactivar TLS ni cambiar permisos sin diagnóstico.

## 5. Nginx y HTTPS
Confirmar DNS real hacia EC2 y certificado válido para el dominio. Si se usa Certbot, provisionar primero un vhost HTTP temporal para ACME webroot /var/www/acme (sin exponer API/login); obtener certificado según procedimiento institucional. La plantilla final requiere /etc/letsencrypt/live/DOMINIO/fullchain.pem y privkey.pem; adaptar rutas si el certificado autorizado reside en otro lugar. No habilitar el vhost HTTPS con rutas inexistentes.

Copiar release/deploy/nginx.conf a /etc/nginx/sites-available/huertohogar-monolito, sustituir HUERTO_DOMAIN por FQDN real, habilitar symlink en sites-enabled; revisar conflictos del vhost anterior, no borrar configuración ajena.
```bash
sudo nginx -t
sudo systemctl reload nginx
```
El proxy sirve React y las rutas API permitidas; /usuarios-api se reescribe; Swagger no se expone. Probar desde un cliente externo con DNS y HTTPS válidos:
```bash
curl -fI https://DOMINIO_REAL/
curl -f https://DOMINIO_REAL/api/v1/productos
curl -s -o /dev/null -w '%{http_code}\n' https://DOMINIO_REAL/api/v1/pedidos/mios
curl -s -o /dev/null -w '%{http_code}\n' https://DOMINIO_REAL/v3/api-docs
```
Esperar 200 catálogo, 401 pedidos sin JWT y 404 OpenAPI. Probar también /usuarios-api/api/v1/auth/login con cuenta autorizada mediante navegador, no exponer token. Para Swagger, desde equipo local con SSH autorizado (backend solo loopback):
```bash
ssh -L 8080:127.0.0.1:8080 USUARIO@HOST_EC2
```
Abrir http://localhost:8080/swagger-ui.html. Si 8080 local está ocupado, elegir otro puerto local y documentar.

## 6. Smoke y reversión
- Registrar SHA, fecha, versión Java/MySQL, salida nginx -t/systemd-analyze, HTTPS, código HTTP y capturas saneadas. Comprobar cliente, vendedor y administrador; stock y comprobante propios; recarga, logout, persistencia tras reinicio autorizado. Crear sólo datos de demostración autorizados. No ejecutar gate destructivo en RDS.
- Guardar antes de cambiar current los destinos previos de ambos symlinks, configuración y backup/snapshot RDS si aplica. Para rollback: detener solo servicio monolítico, restaurar ambos symlinks al release anterior compatible y configuración previa; validar nginx -t, arrancar y repetir smoke. No restaurar DB ni eliminar datos sin autorización y evaluación de compatibilidad. En primera instalación sin versión anterior, detener servicio y retirar vhost propio si falla.
- Pendiente: preflight de Nginx/systemd en la EC2 real, arranque del JAR con RDS/TLS, ejecución AWS y evidencia de navegador externo. El preflight local no sustituye estas comprobaciones. No declarar PASS AWS por el laboratorio. [Checklist](ENTREGA_EP3_CHECKLIST.md).
