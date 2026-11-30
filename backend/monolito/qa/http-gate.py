"""Only for an isolated, freshly seeded monolith on the Vite proxy."""
import concurrent.futures
import json
import os
import pathlib
import sys
import urllib.request
import urllib.error
import uuid

BASE = "http://127.0.0.1:5173"
if not __debug__: raise SystemExit('No ejecutar sin asserts')
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))
RUN = os.environ["MONOLITO_LAB_RUN"]
PASSWORD = os.environ["MONOLITO_LAB_PASSWORD"]
STATE = pathlib.Path(sys.argv[2])
def call(method, path, body=None, token=None, key=None, expected=(200,), base=BASE):
    headers = {"Accept": "application/json"}
    if token: headers["Authorization"] = "Bearer " + token
    if key: headers["Idempotency-Key"] = key
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode()
    request = urllib.request.Request(base+path, data=data, headers=headers, method=method)
    try:
        with OPENER.open(request, timeout=20) as response:
            code, raw = response.status, response.read()
    except urllib.error.HTTPError as error:
        code, raw = error.code, error.read()
    assert code in expected, f"{method} {path}: HTTP {code}, esperado {expected}"
    return (code, json.loads(raw) if raw and code < 400 else None)
U = "/usuarios-api/api/v1"
A = "/api/v1"
def login(role, expected=(200,)):
    return call("POST",U+"/auth/login",{"email":f"{role}.{RUN}@huertohogar.test","contrasena":PASSWORD},expected=expected)[1]
def get(path, token=None, expected=(200,)):
    return call("GET",path,token=token,expected=expected)[1]
def rut(num):
    total=sum(int(d)*(2+i%6) for i,d in enumerate(reversed(str(num))))
    dv=11-total%11
    return f"{num}-"+("0" if dv==11 else "K" if dv==10 else str(dv))
def order(token, key, items, expected=(201,)):
    return call("POST",A+"/pedidos",{"direccionEntrega":"Dirección sintética","productos":[{"productoId":i,"cantidad":n} for i,n in items]},token,key,expected)
def product(sku, stock):
    return {"sku":sku,"nombre":"Producto prueba "+sku,"descripcion":"Fixture","precio":150,"stock":stock,"origen":"Laboratorio","categoria":"Frutas Frescas","unidad":"kg","stockCritico":1}

if sys.argv[1]=="verify-restart":
    state=json.loads(STATE.read_text())
    customer=login("cliente")["accessToken"]
    assert get(A+"/pedidos/"+str(state["order"]),customer)["total"]==state["total"]
    assert get(A+"/productos/"+str(state["product"]))["stock"]==state["stock"]
    assert get(A+"/boletas/"+str(state["receipt"]),customer)["total"]==state["total"]
    assert get(A+"/detalles-boleta/boleta/"+str(state["receipt"]),customer)
    print("PASS persistencia tras reiniciar la JVM con MySQL")
    sys.exit(0)

customer=login("cliente")
client=customer["accessToken"]
admin=login("admin")["accessToken"]
seller=login("vendedor")["accessToken"]
assert customer["rolUsuario"]=="CLIENTE"
assert get(A+"/productos")
get(A+"/pedidos/mios",expected=(401,))
get(A+"/pedidos/mios",client[:-8]+"AAAAAAAA",expected=(401,))
get(U+"/admin/usuarios",seller,expected=(403,))
get(A+"/pedidos/pendientes",client,expected=(403,))
get(A+"/pedidos/pendientes",seller)
call("GET",A+"/interno/identidad",token=client,expected=(403,),base="http://127.0.0.1:8080")
new=call("POST",U+"/auth/refresh",{"refreshToken":customer["refreshToken"]})[1]
call("POST",U+"/auth/refresh",{"refreshToken":customer["refreshToken"]},expected=(401,))
call("POST",U+"/auth/logout",{"refreshToken":new["refreshToken"]},expected=(204,))
call("POST",U+"/auth/refresh",{"refreshToken":new["refreshToken"]},expected=(401,))
client=new["accessToken"]
print("PASS JWT, roles, refresh rotativo, logout y rutas internas")

email=f"otro.{RUN}@huertohogar.test"
registration={"nombreUsuario":"Otro cliente","rutUsuario":rut(21000000+int(RUN,16)%500000),"direccionUsuario":"Santiago","emailUsuario":email,"contrasena":PASSWORD}
other=call("POST",U+"/usuarios",registration,expected=(201,))[1]
assert other["rolUsuario"]=="CLIENTE"
other_token=login("otro")["accessToken"]
other_path=U+"/usuarios/"+str(other["idUsuario"])
assert get(other_path,other_token)["idUsuario"]==other["idUsuario"]
get(other_path,client,expected=(403,))
staff_data={"nombreUsuario":"Staff temporal","rutUsuario":rut(22000000+int(RUN,16)%500000),"direccionUsuario":"Santiago","emailUsuario":f"staff.{RUN}@huertohogar.test","contrasena":PASSWORD}
staff=call("POST",U+"/admin/usuarios",{"usuario":staff_data,"rolUsuario":"VENDEDOR"},admin,expected=(201,))[1]
staff_id=staff["idUsuario"]
assert any(user["idUsuario"]==staff_id for user in get(U+"/admin/usuarios",admin))
assert get(U+"/admin/usuarios/"+str(staff_id),admin)["idUsuario"]==staff_id
staff_token=login("staff")["accessToken"]
call("PUT",U+"/admin/usuarios/"+str(staff_id),{"nombreUsuario":"Staff actualizado","emailUsuario":staff_data["emailUsuario"],"direccionUsuario":"Santiago","rolUsuario":"VENDEDOR","activo":True},admin)
call("DELETE",U+"/admin/usuarios/"+str(staff_id),token=admin,expected=(204,))
get(A+"/pedidos/pendientes",staff_token,expected=(403,))
login("staff",expected=(401,))
print("PASS registro y CRUD usuarios, revocación inmediata")

call("POST",A+"/productos",product("NEG-"+RUN,1),seller,expected=(403,))
pid=call("POST",A+"/productos",product("QA-A-"+RUN,4),admin,expected=(201,))[1]["id"]
pid2=call("POST",A+"/productos",product("QA-B-"+RUN,1),admin,expected=(201,))[1]["id"]
temporary=call("POST",A+"/productos",product("QA-C-"+RUN,1),admin,expected=(201,))[1]["id"]
call("PUT",A+"/productos/"+str(temporary),product("QA-C-"+RUN,8),admin)
call("DELETE",A+"/productos/"+str(temporary),token=admin,expected=(204,))
get(A+"/productos/"+str(temporary),expected=(404,))
key=str(uuid.uuid4())
before=len(get(A+"/pedidos/mios",client))
order(client,key,[(pid,1),(pid2,2)],(409,))
assert get(A+"/productos/"+str(pid))["stock"]==4
assert len(get(A+"/pedidos/mios",client))==before
# Same key, concurrent valid request: exactly one creation and one replay.
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    results=list(pool.map(lambda _: order(client,key,[(pid,2)],(200,201)),range(2)))
assert sorted(x[0] for x in results)==[200,201]
assert results[0][1]["id"]==results[1][1]["id"]
oid=results[0][1]["id"]
assert get(A+"/productos/"+str(pid))["stock"]==2
order(client,key,[(pid,1)],(409,))
get(A+"/pedidos/"+str(oid),other_token,expected=(403,))
# Two distinct actors competing for the last unit: one success only.
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    races=list(pool.map(lambda token: order(token,str(uuid.uuid4()),[(pid2,1)],(201,409)),[client,other_token]))
assert sorted(x[0] for x in races)==[201,409]
assert get(A+"/productos/"+str(pid2))["stock"]==0
call("PUT",A+"/productos/"+str(pid),product("QA-A-"+RUN,6),admin)
assert get(A+"/productos/"+str(pid))["stock"]==6
call("DELETE",A+"/productos/"+str(pid),token=admin,expected=(409,))
print("PASS CRUD catálogo, rollback después del descuento, carreras, idempotencia y reposición")

receipt=call("POST",A+"/boletas",{"pedidoId":oid},client,expected=(201,))[1]
rid=receipt["id"]
assert receipt["total"]==300
assert get(A+"/pedidos/"+str(oid),client)["id"]==oid
assert call("POST",A+"/boletas",{"pedidoId":oid},client)[1]["id"]==rid
get(A+"/boletas/"+str(rid),other_token,expected=(404,))
lines=call("POST",A+"/detalles-boleta",{"boletaId":rid},client,expected=(201,))[1]
assert len(lines)==1
assert get(A+"/detalles-boleta/boleta/"+str(rid),client)==lines
assert get(A+"/detalles-boleta/"+str(lines[0]["id"]),client)==lines[0]
assert call("POST",A+"/detalles-boleta",{"boletaId":rid},client)[1]==lines
get(A+"/detalles-boleta/boleta/"+str(rid),other_token,expected=(404,))
STATE.write_text(json.dumps({"order":oid,"receipt":rid,"product":pid,"stock":6,"total":300}))
print("PASS boleta, detalle, aislamiento y reintentos")
