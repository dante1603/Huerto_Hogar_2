# Ejecución local — HuertoHogar EP3

Java 21, Maven, Node 22, Docker Compose, Python 3, OpenSSL y Bash (Linux/WSL). Repositorio privado, acceso autorizado. Para un gate reproducible y efímero, seguir [validación](VALIDACION_PREDEPLOY_EP3.md). Para uso manual persistente:

```bash
git clone https://github.com/dante1603/HuertoHogar-3.git
cd HuertoHogar-3
git switch main
# Terminal de backend, desde raíz. Elegir valores privados nuevos.
export DB_PASSWORD="$(openssl rand -hex 24)"
export DB_ROOT_PASSWORD="$(openssl rand -hex 24)"
export JWT_SECRET_BASE64="$(openssl rand -base64 32)"
export DB_URL=jdbc:mysql://127.0.0.1:3307/huertohogar_monolito
export DB_USER=huerto_monolito
export MONOLITO_LAB_RUN="$(openssl rand -hex 4)"
export MONOLITO_LAB_PASSWORD="$(openssl rand -hex 18)"
docker compose -f backend/monolito/compose.yaml up -d --wait
mvn -f backend/monolito/pom.xml spring-boot:run -Dspring-boot.run.profiles=lab-seed
```

**Solo primera ejecución con volumen vacío.** Guardar valores localmente de manera segura para retomar la misma base; no regenerar contraseñas de volumen existente. Las cuentas sintéticas son cliente.<RUN>@huertohogar.test, vendedor.<RUN>@huertohogar.test y admin.<RUN>@huertohogar.test con MONOLITO_LAB_PASSWORD; consultar las variables en privado, no subirlas. En reinicios usar las mismas variables DB/JWT y ejecutar sin perfil lab-seed: `mvn -f backend/monolito/pom.xml spring-boot:run`. No borrar volumen para solucionar un error. Cerrar Java con Ctrl+C y detener Compose con down (sin -v).

En otra terminal:
```bash
cd frontend/tienda
npm ci
npm run dev
```

Abrir http://127.0.0.1:5173 y Swagger http://127.0.0.1:8080/swagger-ui.html. Vite redirige al puerto 8080; no configurar cinco hosts. Usar build normal en producción, nunca demo ni lab-seed. En Windows, usar WSL para estos comandos y gate.

## Recorrido de evaluación
Catálogo → registro/login CLIENTE → carrito → pedido/boleta → vendedor lectura → administrador CRUD → recarga/logout → Swagger (24 operaciones) → reinicio y persistencia. [Manual](MANUAL_EP3.md) · [Endpoints](ENDPOINTS.md) · [AWS](DESPLIEGUE_AWS_EP3.md).
