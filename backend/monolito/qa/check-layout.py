"""Static checks for the experimental branch; no dependencies, network or DB."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
src = root / "src/main/java"
files = list(src.rglob("*.java")) + list((root / "src/test/java").rglob("*.java"))
classes = {str(p.relative_to(src)).replace("/", ".").removesuffix(".java")
           for p in src.rglob("*.java")}
texts = [(p, p.read_text()) for p in files]
for p, text in texts:
    source_root = src if p.is_relative_to(src) else root / "src/test/java"
    expected = ".".join(p.relative_to(source_root).parts[:-1])
    assert re.search(r"(?m)^package\s+" + re.escape(expected) + r";", text), (p, expected)
    if p.is_relative_to(src):
        assert not set(p.relative_to(src).parts) & {"api", "domain", "persistence", "remote", "services", "repositories", "models"}, p
        if re.search(r"(?m)^@RestController\b", text):
            assert p.parent.name == "controller", p
    assert not re.search(r"cl\.huertohogar\.(?:catalogo|usuarios|pedidos|boleta|detalleboleta)\.(?:api|domain|persistence|remote|services|repositories|models)\.", text), p
    for name in re.findall(r"import (cl\.huertohogar\.[\w.]+);", text):
        assert name in classes or name.rsplit(".", 1)[0] in classes, (p, name)
    assert not re.search(r"\b(?:ReservaRemota|ReservaStockService|ReservaStockRepository|EstadoReserva|LineaReserva|ProductoReservaGateway|RestClient|ReconciliacionExpiradas)\b", text), p
assert sum("@SpringBootApplication" in t for _, t in texts) == 1
assert sum("SecurityFilterChain securityFilterChain" in t for _, t in texts) == 1
assert sum(bool(re.search(r"(?m)^@Entity\b", t)) for _, t in texts) == 7
pom = ET.parse(root / "pom.xml")
ns = {"m": "http://maven.apache.org/POM/4.0.0"}
assert pom.find("m:artifactId", ns).text == "huertohogar-monolito"
front = root.parents[1] / "frontend/tienda"
assert (front / "src/lib/client.js").is_file()
assert (front / "src/lib/client.test.js").is_file()
assert not (front / "src/lib/api.js").exists()
assert not (front / "src/lib/api.test.js").exists()
for folder in (front / "src", front / "qa"):
    for p in folder.rglob("*"):
        if p.suffix in {".js", ".jsx", ".mjs", ".ts", ".tsx"} and p.is_file():
            assert not re.search(r"[\x27\x22][^\x27\x22\n]*/api(?:\.test)?\.js[\x27\x22]", p.read_text()), p
assert {p.name for p in (src / "cl/huertohogar").iterdir() if p.is_dir()} == {"catalogo", "usuarios", "pedidos", "boleta", "detalleboleta"}
vite = (front / "vite.config.js").read_text()
assert set(re.findall(r"http://127\.0\.0\.1:(808[0-9])", vite)) == {"8080"}
nginx = (root / "deploy/nginx.conf").read_text()
assert set(re.findall(r"proxy_pass http://127\.0\.0\.1:(\d+)", nginx)) == {"8080"}
assert "auth_request" not in nginx
assert "huertohogar_monolito" in (root / "compose.yaml").read_text()
print(f"PASS estático: {len(classes)} clases Java principales, 7 entidades, 1 app, 1 política, rutas y dependencias locales")
