#!/usr/bin/env bash
# Gate local/Cloud. No AWS, no GitHub Actions, no base compartida.
set -Eeuo pipefail
cd "$(git rev-parse --show-toplevel)"
root=backend/monolito
[[ -z "$(git status --porcelain)" ]] || { echo "STOP checkout no limpio"; exit 1; }
for tool in java mvn node npm python3 docker openssl git sha256sum tee; do command -v "$tool" >/dev/null; done
docker compose version
for name in $(compgen -e); do
 case "$name" in DB_*|JWT_*|SPRING_*|SERVER_*|VITE_*|MONOLITO_*|JAVA_TOOL_OPTIONS|JDK_JAVA_OPTIONS|_JAVA_OPTIONS|COMPOSE_*|PYTHONOPTIMIZE) echo "STOP variable heredada: $name"; exit 1;; esac
done
for file in .env "$root/.env" frontend/tienda/.env frontend/tienda/.env.local frontend/tienda/.env.production frontend/tienda/.env.production.local frontend/tienda/.env.development frontend/tienda/.env.development.local frontend/tienda/.env.demo frontend/tienda/.env.demo.local; do
 [[ ! -e "$file" ]] || { echo "STOP configuración local: $file"; exit 1; }
done
python3 - <<'PY'
import socket
for port in (8080,5173,5198,3307):
    with socket.socket() as s:
        try: s.bind(("127.0.0.1",port))
        except OSError: raise SystemExit(f"STOP puerto ocupado: {port}")
PY
sha="$(git rev-parse HEAD)"
out="$(mktemp -d "${TMPDIR:-/tmp}/hh-monolito-${sha:0:8}.XXXXXX")"
chmod 700 "$out"
echo "Evidencia: $out · SHA $sha"
printf '%s\n' "$sha" > "$out/COMMIT"
export NO_PROXY="127.0.0.1,localhost${NO_PROXY:+,$NO_PROXY}"
export no_proxy="$NO_PROXY"
exec > >(tee "$out/gate.log") 2>&1
{ java -version; mvn -version; node --version; npm --version; python3 --version; docker compose version; uname -a; } > "$out/entorno.txt" 2>&1
python3 "$root/qa/check-layout.py"
mvn -B -ntp -f "$root/pom.xml" clean verify
jar="$(find "$root/target" -maxdepth 1 -name 'huertohogar-monolito-*.jar' -type f)"
[[ -f "$jar" ]]
mkdir -p "$out/release" "$out/capturas"
cp "$jar" "$out/release/app.jar"
cp "$out/COMMIT" "$out/release/COMMIT"
(
 cd frontend/tienda
 npm ci --no-audit --no-fund
 npm test
 npm run check:assets
 npm run test:dom
 npm run test:dom:demo
 npm run test:dom -- --mobile
 npm run test:dom:demo -- --mobile
 npm run build
)
cp -a frontend/tienda/dist "$out/release/frontend"
cp -a "$root/deploy" "$out/release/deploy"
# Manifest is written only after all checks succeed. Do not deploy a partial release.
export DB_PASSWORD="$(openssl rand -hex 24)"
export DB_ROOT_PASSWORD="$(openssl rand -hex 24)"
export JWT_SECRET_BASE64="$(openssl rand -base64 32)"
export MONOLITO_LAB_PASSWORD="$(openssl rand -hex 18)"
export MONOLITO_LAB_RUN="$(openssl rand -hex 4)"
export DB_URL=jdbc:mysql://127.0.0.1:3307/huertohogar_monolito DB_USER=huerto_monolito
project="hh-mono-$MONOLITO_LAB_RUN"
compose=(docker compose -p "$project" -f "$root/compose.yaml")
[[ -z "$("${compose[@]}" ps -aq)" ]] || { echo "STOP proyecto existente"; exit 1; }
[[ -z "$(docker volume ls --filter "label=com.docker.compose.project=$project" -q)" ]] || { echo "STOP volumen existente"; exit 1; }
backend= vite=
cleanup() {
 code=$?
 trap - EXIT
 [[ -z "$vite" ]] || { kill "$vite" 2>/dev/null || true; wait "$vite" 2>/dev/null || true; }
 [[ -z "$backend" ]] || { kill "$backend" 2>/dev/null || true; wait "$backend" 2>/dev/null || true; }
 # Solo los recursos efímeros del proyecto aleatorio creado por este gate.
 "${compose[@]}" down -v >/dev/null 2>&1 || echo "Revisar limpieza del proyecto $project"
 echo "Gate exit=$code; evidencia: $out"
 exit "$code"
}
trap cleanup EXIT
"${compose[@]}" up -d --wait
wait_http() {
 python3 - "$1" <<'PY'
import sys,time,urllib.request
for _ in range(120):
    try:
        with urllib.request.urlopen(sys.argv[1],timeout=2) as r:
            if r.status==200: break
    except Exception: pass
    time.sleep(1)
else: raise SystemExit("Servidor no listo")
PY
}
start_backend() {
 java -Xms64m -Xmx256m -jar "$out/release/app.jar" "$@" > "$out/backend-$1-$(date +%s).log" 2>&1 &
 backend=$!
 wait_http http://127.0.0.1:8080/api/v1/productos
 kill -0 "$backend"
}
start_backend --spring.profiles.active=lab-seed
# El servidor puede aceptar conexiones antes de CommandLineRunner; esperar catálogo y usuarios.
python3 - <<'PY'
import json,time,urllib.request
for _ in range(60):
    try:
        with urllib.request.urlopen("http://127.0.0.1:8080/api/v1/productos",timeout=2) as r:
            if len(json.load(r))==7: break
    except Exception: pass
    time.sleep(1)
else: raise SystemExit("Seed no disponible")
PY
wc -c "$out/release/app.jar" > "$out/tamano-jar.txt"
(cd frontend/tienda && exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort) > "$out/vite.log" 2>&1 &
vite=$!
wait_http http://127.0.0.1:5173/api/v1/productos
npm install --prefix "$out/browser" --no-audit --no-fund playwright-core@1.65.1
export HH_PLAYWRIGHT="$out/browser/node_modules/playwright-core/index.mjs"
export HH_UI_PASSWORD="$MONOLITO_LAB_PASSWORD" HH_UI_RUN="$MONOLITO_LAB_RUN" HH_SCREENSHOTS="$out/capturas"
node "$root/qa/browser-real.mjs"
python3 "$root/qa/http-gate.py" run "$out/persistencia.json"
# Evidencia SQL directa antes de destruir el volumen efímero.
"${compose[@]}" exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -h 127.0.0.1 -u "$MYSQL_USER" "$MYSQL_DATABASE" -N -e "SELECT VERSION(); SELECT COUNT(*) FROM pedido; SELECT COUNT(*) FROM linea_pedido; SELECT COUNT(*) FROM producto; SELECT COUNT(*) FROM usuario; SELECT COUNT(*) FROM boleta; SELECT COUNT(*) FROM detalle_boleta;"' > "$out/mysql-conteos.txt"
kill "$backend"
wait "$backend" || [[ $? == 143 ]]
backend=
start_backend --spring.profiles.active=default
python3 "$root/qa/http-gate.py" verify-restart "$out/persistencia.json"
python3 - "$out" <<'PY'
import json, pathlib,sys,urllib.error,urllib.request
out=pathlib.Path(sys.argv[1])
with urllib.request.urlopen("http://127.0.0.1:8080/v3/api-docs") as r: data=json.load(r)
# Catálogo revisado contra controladores: comprobar todas las operaciones y JWT.
import re
catalog = pathlib.Path("docs/ENDPOINTS.md").read_text()
expected = {}
for line in catalog.splitlines():
    match = re.match(r"^\| (GET|POST|PUT|DELETE|PATCH) \| (\S+) \| [^|]+ \| ([^|]+) \|", line)
    if match:
        method, path, access = match.groups()
        key = (method.lower(), path)
        assert key not in expected, key
        expected[key] = access.strip() != "Público"
assert len(expected) == 24, len(expected)
assert sum(expected.values()) == 18, sum(expected.values())
verbs = {"get", "post", "put", "delete", "patch", "head", "options", "trace"}
actual = {(method, path): operation for path, item in data["paths"].items()
          for method, operation in item.items() if method in verbs and path.startswith("/api/v1/")}
assert actual.keys() == expected.keys(), (sorted(expected.keys()-actual.keys()), sorted(actual.keys()-expected.keys()))
assert data["components"]["securitySchemes"]["bearerAuth"]["scheme"] == "bearer"
for key, protected in expected.items():
    requirements = actual[key].get("security", data.get("security", []))
    has_bearer = any("bearerAuth" in req for req in requirements)
    assert has_bearer == protected, (key, requirements)
for method, path in expected:
    if not expected[method, path]:
        continue
    url = "http://127.0.0.1:8080" + re.sub(r"\{[^}]+\}", "1", path)
    request = urllib.request.Request(url, method=method.upper())
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            status = response.status
    except urllib.error.HTTPError as error:
        status = error.code
    assert status == 401, (method, path, status)
print(f"PASS HTTP sin JWT: {sum(expected.values())} operaciones protegidas devuelven 401")
print(f"PASS OpenAPI: {len(expected)} operaciones, rutas y {sum(expected.values())} requisitos JWT")
(out/"openapi.json").write_text(json.dumps(data,indent=2))
PY
# Probar el bootstrap offline en otro esquema vacío, conservando evidencia previa.
kill "$backend"
wait "$backend" || [[ $? == 143 ]]
backend=
"${compose[@]}" down -v
# Es el mismo proyecto efímero, sin datos del usuario.
"${compose[@]}" up -d --wait
export MONOLITO_BOOTSTRAP_CONFIRM=INITIALIZE_EMPTY_MONOLITH
export MONOLITO_ADMIN_NAME="Admin inicial laboratorio"
export MONOLITO_ADMIN_RUT=12345678-5
export MONOLITO_ADMIN_EMAIL=bootstrap@huertohogar.test
export MONOLITO_ADMIN_ADDRESS="Dirección sintética"
export MONOLITO_ADMIN_PASSWORD="$(openssl rand -hex 18)"
java -Xms64m -Xmx256m -jar "$out/release/app.jar" --spring.profiles.active=bootstrap-admin --spring.main.web-application-type=none > "$out/bootstrap.log" 2>&1
if java -Xms64m -Xmx256m -jar "$out/release/app.jar" --spring.profiles.active=bootstrap-admin --spring.main.web-application-type=none > "$out/bootstrap-repetido.log" 2>&1; then
 echo "STOP bootstrap permitió repetir sobre datos existentes"; exit 1
fi
grep -q 'Inicialización solo permitida en base vacía' "$out/bootstrap-repetido.log"
start_backend --spring.profiles.active=default --spring.application.name=huertohogar-monolito-bootstrap-check
python3 - <<'PY'
import json, os, urllib.request
base="http://127.0.0.1:8080/api/v1"
payload=json.dumps({"email":os.environ["MONOLITO_ADMIN_EMAIL"],"contrasena":os.environ["MONOLITO_ADMIN_PASSWORD"]}).encode()
request=urllib.request.Request(base+"/auth/login",data=payload,headers={"Content-Type":"application/json"})
with urllib.request.urlopen(request,timeout=10) as r: result=json.load(r)
assert result["rolUsuario"]=="ADMINISTRADOR"
request=urllib.request.Request(base+"/admin/usuarios",headers={"Authorization":"Bearer "+result["accessToken"]})
with urllib.request.urlopen(request,timeout=10) as r: assert len(json.load(r))==1
with urllib.request.urlopen(base+"/productos",timeout=10) as r: assert len(json.load(r))==7
print("PASS bootstrap offline único, administrador real y siete productos")
PY
unset MONOLITO_BOOTSTRAP_CONFIRM MONOLITO_ADMIN_NAME MONOLITO_ADMIN_RUT MONOLITO_ADMIN_EMAIL MONOLITO_ADMIN_ADDRESS MONOLITO_ADMIN_PASSWORD
[[ "$(git rev-parse HEAD)" == "$sha" && -z "$(git status --porcelain)" ]]
(cd "$out/release" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS && sha256sum -c SHA256SUMS)
echo "PASS laboratorio monolítico; AWS y revisión final de entrega pendientes."
