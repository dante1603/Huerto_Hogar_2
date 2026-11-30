#!/usr/bin/env python3
"""Inicialización explícita de una instalación nueva. Solo API loopback, sin secretos en argv."""
import argparse
import getpass
import json
import sys
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler
from urllib.error import HTTPError, URLError

USERS = "http://127.0.0.1:8081/api/v1"
CATALOG = "http://127.0.0.1:8080/api/v1"
ORDERS = "http://127.0.0.1:8082/api/v1"
STAFF = {"ADMINISTRADOR", "VENDEDOR"}
PRODUCTS = (
    {"sku": "FR001", "nombre": "Manzanas Fuji", "descripcion": "Manzanas rojas de campo", "precio": 1200, "stock": 150, "origen": "Valle del Maule", "categoria": "Frutas Frescas", "unidad": "kg", "stockCritico": 5},
    {"sku": "FR002", "nombre": "Naranjas Valencia", "descripcion": "Naranjas frescas", "precio": 1000, "stock": 200, "origen": "No informado", "categoria": "Frutas Frescas", "unidad": "kg", "stockCritico": 5},
    {"sku": "FR003", "nombre": "Plátanos Cavendish", "descripcion": "Plátanos frescos", "precio": 800, "stock": 250, "origen": "No informado", "categoria": "Frutas Frescas", "unidad": "kg", "stockCritico": 5},
    {"sku": "VR001", "nombre": "Zanahorias Orgánicas", "descripcion": "Zanahorias frescas", "precio": 900, "stock": 100, "origen": "Región de O'Higgins", "categoria": "Verduras Orgánicas", "unidad": "kg", "stockCritico": 5},
    {"sku": "VR002", "nombre": "Espinacas Frescas", "descripcion": "Bolsa de 500 g", "precio": 700, "stock": 80, "origen": "No informado", "categoria": "Verduras Orgánicas", "unidad": "bolsa 500 g", "stockCritico": 5},
    {"sku": "VR003", "nombre": "Pimientos Tricolores", "descripcion": "Pimientos frescos", "precio": 1500, "stock": 120, "origen": "No informado", "categoria": "Verduras Orgánicas", "unidad": "kg", "stockCritico": 5},
    {"sku": "PO001", "nombre": "Miel Orgánica", "descripcion": "Frasco de 500 g", "precio": 5000, "stock": 50, "origen": "No informado", "categoria": "Productos Orgánicos", "unidad": "frasco 500 g", "stockCritico": 5},
)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

class ApiFailure(Exception):
    pass

def request(url, method="GET", data=None, token=None, expected=(200,)):
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    body = None
    if data is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(data).encode()
    try:
        with build_opener(ProxyHandler({}), NoRedirect()).open(Request(url, data=body, headers=headers, method=method), timeout=15) as r:
            if r.status not in expected:
                raise ApiFailure("estado HTTP inesperado")
            payload = r.read()
            return json.loads(payload) if payload else None
    except HTTPError as exc:
        if exc.code in expected:
            return None
        raise ApiFailure("HTTP " + str(exc.code)) from None
    except (URLError, OSError, ValueError):
        raise ApiFailure("transporte o respuesta inválida") from None

def promotion_sql(user_id, email, role):
    if type(user_id) is not int or user_id <= 0 or role not in STAFF:
        raise ValueError("identidad o rol inválido")
    # Hex evita interpolar comillas o comandos de texto proporcionado por operador.
    email_hex = email.strip().lower().encode("utf-8").hex()
    if not email_hex:
        raise ValueError("correo ausente")
    predicate = f"id_usuario={user_id} AND email_usuario=CONVERT(UNHEX('{email_hex}') USING utf8mb4) AND rol_usuario='CLIENTE'"
    return (
        "USE huertohogar_usuarios;\nSTART TRANSACTION;\n"
        f"SELECT id_usuario, email_usuario, rol_usuario FROM usuario WHERE {predicate} FOR UPDATE;\n"
        f"UPDATE usuario SET rol_usuario='{role}' WHERE {predicate} "
        "AND NOT EXISTS (SELECT 1 FROM refresh_sesion WHERE usuario_id=usuario.id_usuario);\n"
        "SELECT ROW_COUNT() AS filas_modificadas;\n"
        f"SELECT id_usuario, email_usuario, rol_usuario FROM usuario WHERE id_usuario={user_id};\n"
        "-- COMMIT solo si identidad exacta, rol esperado y filas_modificadas=1; si no, ROLLBACK.\n"
    )

def register_staff(role):
    if input("Confirmar instalación nueva, sin tráfico público (escribir NUEVA): ") != "NUEVA":
        raise ApiFailure("cancelado")
    data = {"nombreUsuario": input("Nombre de cuenta de prueba: ").strip(),
            "rutUsuario": input("RUT de fixture autorizado: ").strip(),
            "direccionUsuario": input("Dirección sintética: ").strip(),
            "emailUsuario": input("Correo de cuenta de prueba: ").strip().lower(),
            "contrasena": getpass.getpass("Contraseña nueva (no se imprime): ")}
    if len(data["contrasena"].encode("utf-8")) > 72 or len(data["contrasena"]) < 12:
        raise ApiFailure("contraseña: 12 caracteres mínimo y 72 bytes máximo")
    if data["contrasena"] != getpass.getpass("Repetir contraseña: "):
        raise ApiFailure("contraseñas no coinciden")
    # No login antes de promoción. 409 detiene; no se eleva una identidad preexistente.
    result = request(USERS + "/usuarios", "POST", data, expected=(201,))
    if not isinstance(result, dict) or result.get("rolUsuario") != "CLIENTE" or result.get("nombreUsuario") != data["nombreUsuario"]:
        raise ApiFailure("respuesta de registro no coincide; revisar antes de promover")
    print("Registro nuevo confirmado. Ejecutar SQL en sesión administrativa privada, con tráfico cerrado.")
    print(promotion_sql(result["idUsuario"], data["emailUsuario"], role))

def login(role):
    email = input("Correo de cuenta " + role + ": ").strip()
    password = getpass.getpass("Contraseña: ")
    session = request(USERS + "/auth/login", "POST", {"email": email, "contrasena": password})
    if not isinstance(session, dict) or not session.get("accessToken") or not session.get("refreshToken"):
        raise ApiFailure("sesión inválida")
    if session.get("rolUsuario") != role:
        revoke(session)
        raise ApiFailure("rol recibido distinto del esperado")
    return session

def revoke(session):
    request(USERS + "/auth/logout", "POST", {"refreshToken": session["refreshToken"]}, expected=(200,204))

def verify_staff(role):
    s = login(role)
    try:
        token = s["accessToken"]
        result = request(ORDERS + "/pedidos/pendientes", token=token)
        if not isinstance(result, list):
            raise ApiFailure("respuesta de pedidos inválida")
        request(ORDERS + "/pedidos/mios", token=token, expected=(403,))
        print("PASS: login y permisos básicos de " + role)
    finally:
        revoke(s)

def seed_catalog():
    s = login("ADMINISTRADOR")
    try:
        token = s["accessToken"]
        existing = request(CATALOG + "/productos")
        if not isinstance(existing, list):
            raise ApiFailure("catálogo inválido")
        by_sku = {p["sku"]: p for p in existing}
        for product in PRODUCTS:
            sku = product["sku"]
            if sku in by_sku:
                # Nunca modificar inventario existente; informar discrepancias para revisión.
                mismatch = any(by_sku[sku].get(k) != v for k,v in product.items())
                print(("REVISAR existente sin modificar: " if mismatch else "OK existente: ") + sku)
                if mismatch:
                    raise ApiFailure("fixture existente distinto; no sobrescribir")
                continue
            result = request(CATALOG + "/productos", "POST", product, token, expected=(201,))
            if not isinstance(result, dict) or result.get("sku") != sku:
                raise ApiFailure("respuesta de creación inválida")
            print("Creado: " + sku)
        print("PASS: catálogo inicial presente")
    finally:
        revoke(s)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    for cmd in ("register-staff", "verify-staff"):
        p = sub.add_parser(cmd)
        p.add_argument("role", choices=sorted(STAFF))
    sub.add_parser("seed-catalog")
    args = parser.parse_args()
    if not sys.stdin.isatty():
        print("STOP: se requiere terminal interactiva", file=sys.stderr)
        return 1
    try:
        if args.command == "register-staff":
            register_staff(args.role)
        elif args.command == "verify-staff":
            verify_staff(args.role)
        else:
            seed_catalog()
    except (ApiFailure, KeyError, ValueError, KeyboardInterrupt, EOFError) as exc:
        print("STOP: " + (str(exc) if isinstance(exc, ApiFailure) else "operación incompleta; revisar sin repetir a ciegas"), file=sys.stderr)
        return 1
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
