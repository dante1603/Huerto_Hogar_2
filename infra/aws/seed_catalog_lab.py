#!/usr/bin/env python3
"""Inventario AMPLIADO de laboratorio (40 SKU ficticios; no parte de EP3).

Desde la raíz:
  python3 infra/aws/seed_catalog_lab.py              # resumen, sin red
  python3 infra/aws/seed_catalog_lab.py --json       # 40 DTO para mock o API
  python3 infra/aws/seed_catalog_lab.py --demo-json  # 47 productos con ID ficticio para Site
  python3 infra/aws/seed_catalog_lab.py --apply      # solo MySQL/H2 LOCAL aislado, con admin

Precios, orígenes y existencias son datos sintéticos, no afirmaciones comerciales.
Nunca ejecutar --apply contra AWS, RDS compartida o un entorno de entrega.
No modifica ni elimina SKU existentes; los conflictos de datos se revisan antes de crear.
Las 40 imágenes de laboratorio están versionadas por SKU; ProductImage mantiene un placeholder accesible como fallback.
"""
import argparse
import json
import sys
from collections import Counter

import bootstrap

PRODUCTS = json.loads(r'''[
  {
    "sku": "FR101",
    "nombre": "Peras Packham",
    "descripcion": "Peras Packham · kg",
    "precio": 1590,
    "stock": 85,
    "origen": "Valle del Maule",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR102",
    "nombre": "Frutillas",
    "descripcion": "Frutillas · kg",
    "precio": 2790,
    "stock": 40,
    "origen": "Región de O'Higgins",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR103",
    "nombre": "Arándanos",
    "descripcion": "Arándanos · bolsa 250 g",
    "precio": 2490,
    "stock": 5,
    "origen": "Región del Biobío",
    "categoria": "Frutas Frescas",
    "unidad": "bolsa 250 g",
    "stockCritico": 5
  },
  {
    "sku": "FR104",
    "nombre": "Uvas Red Globe",
    "descripcion": "Uvas Red Globe · kg",
    "precio": 1990,
    "stock": 95,
    "origen": "Región de O'Higgins",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR105",
    "nombre": "Duraznos Amarillos",
    "descripcion": "Duraznos Amarillos · kg",
    "precio": 1890,
    "stock": 60,
    "origen": "Región de Valparaíso",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR106",
    "nombre": "Kiwis",
    "descripcion": "Kiwis · kg",
    "precio": 1690,
    "stock": 120,
    "origen": "Región del Maule",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR107",
    "nombre": "Limones",
    "descripcion": "Limones · kg",
    "precio": 1190,
    "stock": 140,
    "origen": "Región de Coquimbo",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR108",
    "nombre": "Paltas Hass",
    "descripcion": "Paltas Hass · kg",
    "precio": 4990,
    "stock": 1,
    "origen": "Región de Valparaíso",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR109",
    "nombre": "Ciruelas Rojas",
    "descripcion": "Ciruelas Rojas · kg",
    "precio": 1790,
    "stock": 0,
    "origen": "Región de O'Higgins",
    "categoria": "Frutas Frescas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "FR110",
    "nombre": "Melones Calameños",
    "descripcion": "Melones Calameños · unidad",
    "precio": 1990,
    "stock": 35,
    "origen": "Región Metropolitana",
    "categoria": "Frutas Frescas",
    "unidad": "unidad",
    "stockCritico": 5
  },
  {
    "sku": "VR101",
    "nombre": "Tomates Limachinos",
    "descripcion": "Tomates Limachinos · kg",
    "precio": 1890,
    "stock": 95,
    "origen": "Región de Valparaíso",
    "categoria": "Verduras Orgánicas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "VR102",
    "nombre": "Lechugas Escarolas",
    "descripcion": "Lechugas Escarolas · unidad",
    "precio": 990,
    "stock": 65,
    "origen": "Región Metropolitana",
    "categoria": "Verduras Orgánicas",
    "unidad": "unidad",
    "stockCritico": 5
  },
  {
    "sku": "VR103",
    "nombre": "Brócoli",
    "descripcion": "Brócoli · unidad",
    "precio": 1790,
    "stock": 40,
    "origen": "Región de O'Higgins",
    "categoria": "Verduras Orgánicas",
    "unidad": "unidad",
    "stockCritico": 5
  },
  {
    "sku": "VR104",
    "nombre": "Zapallos Italianos",
    "descripcion": "Zapallos Italianos · kg",
    "precio": 1390,
    "stock": 80,
    "origen": "Región Metropolitana",
    "categoria": "Verduras Orgánicas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "VR105",
    "nombre": "Cebollas Moradas",
    "descripcion": "Cebollas Moradas · kg",
    "precio": 1290,
    "stock": 150,
    "origen": "Región de O'Higgins",
    "categoria": "Verduras Orgánicas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "VR106",
    "nombre": "Papas Nativas",
    "descripcion": "Papas Nativas · kg",
    "precio": 1790,
    "stock": 180,
    "origen": "Región de Los Lagos",
    "categoria": "Verduras Orgánicas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "VR107",
    "nombre": "Betarragas",
    "descripcion": "Betarragas · kg",
    "precio": 1490,
    "stock": 5,
    "origen": "Región del Maule",
    "categoria": "Verduras Orgánicas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "VR108",
    "nombre": "Acelgas",
    "descripcion": "Acelgas · atado",
    "precio": 1090,
    "stock": 22,
    "origen": "Región Metropolitana",
    "categoria": "Verduras Orgánicas",
    "unidad": "atado",
    "stockCritico": 5
  },
  {
    "sku": "VR109",
    "nombre": "Champiñones",
    "descripcion": "Champiñones · bandeja 250 g",
    "precio": 2490,
    "stock": 0,
    "origen": "Región Metropolitana",
    "categoria": "Verduras Orgánicas",
    "unidad": "bandeja 250 g",
    "stockCritico": 5
  },
  {
    "sku": "VR110",
    "nombre": "Pepinos",
    "descripcion": "Pepinos · kg",
    "precio": 1190,
    "stock": 48,
    "origen": "Región de Coquimbo",
    "categoria": "Verduras Orgánicas",
    "unidad": "kg",
    "stockCritico": 5
  },
  {
    "sku": "PO101",
    "nombre": "Avena Integral",
    "descripcion": "Avena Integral · bolsa 500 g",
    "precio": 1990,
    "stock": 70,
    "origen": "Región de La Araucanía",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 500 g",
    "stockCritico": 5
  },
  {
    "sku": "PO102",
    "nombre": "Lentejas Orgánicas",
    "descripcion": "Lentejas Orgánicas · bolsa 500 g",
    "precio": 2490,
    "stock": 65,
    "origen": "Región del Maule",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 500 g",
    "stockCritico": 5
  },
  {
    "sku": "PO103",
    "nombre": "Garbanzos Orgánicos",
    "descripcion": "Garbanzos Orgánicos · bolsa 500 g",
    "precio": 2790,
    "stock": 55,
    "origen": "Región del Maule",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 500 g",
    "stockCritico": 5
  },
  {
    "sku": "PO104",
    "nombre": "Arroz Integral",
    "descripcion": "Arroz Integral · bolsa 1 kg",
    "precio": 2690,
    "stock": 110,
    "origen": "Región del Maule",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 1 kg",
    "stockCritico": 5
  },
  {
    "sku": "PO105",
    "nombre": "Harina Integral",
    "descripcion": "Harina Integral · bolsa 1 kg",
    "precio": 1990,
    "stock": 42,
    "origen": "Región del Biobío",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 1 kg",
    "stockCritico": 5
  },
  {
    "sku": "PO106",
    "nombre": "Nueces",
    "descripcion": "Nueces · bolsa 250 g",
    "precio": 4490,
    "stock": 4,
    "origen": "Región de O'Higgins",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 250 g",
    "stockCritico": 5
  },
  {
    "sku": "PO107",
    "nombre": "Almendras",
    "descripcion": "Almendras · bolsa 250 g",
    "precio": 3990,
    "stock": 25,
    "origen": "Región de Valparaíso",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 250 g",
    "stockCritico": 5
  },
  {
    "sku": "PO108",
    "nombre": "Mermelada de Frambuesa",
    "descripcion": "Mermelada de Frambuesa · frasco 250 g",
    "precio": 3290,
    "stock": 30,
    "origen": "Región de Los Ríos",
    "categoria": "Productos Orgánicos",
    "unidad": "frasco 250 g",
    "stockCritico": 5
  },
  {
    "sku": "PO109",
    "nombre": "Aceite de Oliva",
    "descripcion": "Aceite de Oliva · botella 500 ml",
    "precio": 6990,
    "stock": 18,
    "origen": "Región de Coquimbo",
    "categoria": "Productos Orgánicos",
    "unidad": "botella 500 ml",
    "stockCritico": 5
  },
  {
    "sku": "PO110",
    "nombre": "Semillas de Chía",
    "descripcion": "Semillas de Chía · bolsa 200 g",
    "precio": 2290,
    "stock": 0,
    "origen": "No informado",
    "categoria": "Productos Orgánicos",
    "unidad": "bolsa 200 g",
    "stockCritico": 5
  },
  {
    "sku": "PL101",
    "nombre": "Leche Descremada",
    "descripcion": "Leche Descremada · envase 1 L",
    "precio": 1390,
    "stock": 95,
    "origen": "Región de Los Lagos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 1 L",
    "stockCritico": 5
  },
  {
    "sku": "PL102",
    "nombre": "Yogur Natural",
    "descripcion": "Yogur Natural · envase 500 g",
    "precio": 1990,
    "stock": 55,
    "origen": "Región de Los Ríos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 500 g",
    "stockCritico": 5
  },
  {
    "sku": "PL103",
    "nombre": "Queso Fresco",
    "descripcion": "Queso Fresco · envase 300 g",
    "precio": 3990,
    "stock": 20,
    "origen": "Región de Los Lagos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 300 g",
    "stockCritico": 5
  },
  {
    "sku": "PL104",
    "nombre": "Quesillo",
    "descripcion": "Quesillo · envase 300 g",
    "precio": 2690,
    "stock": 28,
    "origen": "Región Metropolitana",
    "categoria": "Productos Lácteos",
    "unidad": "envase 300 g",
    "stockCritico": 5
  },
  {
    "sku": "PL105",
    "nombre": "Mantequilla sin Sal",
    "descripcion": "Mantequilla sin Sal · envase 250 g",
    "precio": 3290,
    "stock": 32,
    "origen": "Región de Los Lagos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 250 g",
    "stockCritico": 5
  },
  {
    "sku": "PL106",
    "nombre": "Crema de Leche",
    "descripcion": "Crema de Leche · envase 200 ml",
    "precio": 1790,
    "stock": 44,
    "origen": "Región de Los Ríos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 200 ml",
    "stockCritico": 5
  },
  {
    "sku": "PL107",
    "nombre": "Kéfir Natural",
    "descripcion": "Kéfir Natural · botella 500 ml",
    "precio": 2490,
    "stock": 5,
    "origen": "Región de Los Lagos",
    "categoria": "Productos Lácteos",
    "unidad": "botella 500 ml",
    "stockCritico": 5
  },
  {
    "sku": "PL108",
    "nombre": "Yogur de Frutilla",
    "descripcion": "Yogur de Frutilla · envase 150 g",
    "precio": 990,
    "stock": 75,
    "origen": "Región de Los Ríos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 150 g",
    "stockCritico": 5
  },
  {
    "sku": "PL109",
    "nombre": "Queso Gouda",
    "descripcion": "Queso Gouda · envase 300 g",
    "precio": 4990,
    "stock": 1,
    "origen": "Región de Los Lagos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 300 g",
    "stockCritico": 5
  },
  {
    "sku": "PL110",
    "nombre": "Leche sin Lactosa",
    "descripcion": "Leche sin Lactosa · envase 1 L",
    "precio": 1690,
    "stock": 0,
    "origen": "Región de Los Lagos",
    "categoria": "Productos Lácteos",
    "unidad": "envase 1 L",
    "stockCritico": 5
  }
]''')
CATEGORIES = {"Frutas Frescas", "Verduras Orgánicas", "Productos Orgánicos", "Productos Lácteos"}
FIELDS = {"sku", "nombre", "descripcion", "precio", "stock", "origen", "categoria", "unidad", "stockCritico"}

def validate():
    assert len(PRODUCTS) == 40
    assert len({p["sku"] for p in PRODUCTS}) == 40
    assert not ({p["sku"] for p in PRODUCTS} & ({p["sku"] for p in bootstrap.PRODUCTS} | {"PO003", "PL001"}))
    assert Counter(p["categoria"] for p in PRODUCTS) == dict.fromkeys(CATEGORIES, 10)
    for p in PRODUCTS:
        assert set(p) == FIELDS
        assert all(isinstance(p[k], str) and p[k].strip() for k in FIELDS - {"precio", "stock", "stockCritico"})
        assert all(type(p[k]) is int and p[k] >= 0 for k in ("precio", "stock", "stockCritico"))
        assert p["precio"] > 0
    assert sum(p["stock"] == 0 for p in PRODUCTS) == 4
    assert sum(0 < p["stock"] <= p["stockCritico"] for p in PRODUCTS) == 6

def apply():
    if not sys.stdin.isatty() or input("Solo entorno LOCAL aislado, sin AWS/RDS ni datos de entrega (escribir LAB LOCAL): ") != "LAB LOCAL":
        raise bootstrap.ApiFailure("cancelado")
    session = bootstrap.login("ADMINISTRADOR")
    try:
        existing = bootstrap.request(bootstrap.CATALOG + "/productos")
        if not isinstance(existing, list):
            raise bootstrap.ApiFailure("catálogo inválido")
        by_sku = {p["sku"]: p for p in existing}
        # Preflight completo: no crear nada si ya hay colisiones de identidad.
        # Stock y precio pueden cambiar durante las pruebas; nunca se restauran.
        identity = ("nombre", "categoria", "unidad")
        conflicts = [p["sku"] for p in PRODUCTS if p["sku"] in by_sku and any(by_sku[p["sku"]].get(k) != p[k] for k in identity)]
        if conflicts:
            raise bootstrap.ApiFailure("colisión de SKU: " + ", ".join(conflicts))
        created = 0
        for p in PRODUCTS:
            if p["sku"] in by_sku:
                print("Conservado:", p["sku"])
                continue
            result = bootstrap.request(bootstrap.CATALOG + "/productos", "POST", p, session["accessToken"], expected=(201,))
            if not isinstance(result, dict) or result.get("sku") != p["sku"]:
                raise bootstrap.ApiFailure("respuesta de creación inválida; revisar catálogo")
            created += 1
            print("Creado:", p["sku"])
        final = bootstrap.request(bootstrap.CATALOG + "/productos")
        if not isinstance(final, list) or not {p["sku"] for p in PRODUCTS}.issubset({p["sku"] for p in final}):
            raise bootstrap.ApiFailure("verificación de inventario incompleta")
        print(f"40 SKU de laboratorio presentes; {created} nuevos; {len(final)} productos totales.")
    finally:
        bootstrap.revoke(session)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--json", action="store_true")
    modes.add_argument("--demo-json", action="store_true")
    modes.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    try:
        validate()
        if args.apply:
            apply()
        elif args.demo_json:
            print(json.dumps([dict(p, id=i) for i, p in enumerate([*bootstrap.PRODUCTS, *PRODUCTS], 1)], ensure_ascii=False, indent=2))
        elif args.json:
            print(json.dumps(PRODUCTS, ensure_ascii=False, indent=2))
        else:
            print("40 SKU de laboratorio; 47 con el seed oficial (7).")
            print("Por categoría:", dict(Counter(p["categoria"] for p in PRODUCTS)))
            print("4 agotados, 6 con stock crítico positivo, 30 con stock normal.")
    except (bootstrap.ApiFailure, KeyError, ValueError, AssertionError, KeyboardInterrupt, EOFError) as exc:
        print("STOP:", str(exc) or "fixture inválido u operación interrumpida", file=sys.stderr)
        return 1
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
