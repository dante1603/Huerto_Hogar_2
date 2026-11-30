#!/usr/bin/env python3
"""Importación de fotografías de Wikimedia Commons y verificación del recurso generado PL106.

Requiere Python 3, Pillow e Internet. No descarga ni carga datos de negocio.
Ejecutar desde cualquier directorio; --check funciona sin red.
Las 40 fichas son candidatas seleccionadas por producto; revisar contact sheet.
No aprueba imágenes por apariencia, marcas ni derechos de terceros automáticamente.
"""
import argparse
import hashlib
import html
import io
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen

from seed_catalog_lab import PRODUCTS

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "frontend/tienda/public"
IMG = PUBLIC / "img"
CREDITS = PUBLIC / "licenses/catalog-lab.json"
SOURCES = json.loads(r'''{
  "FR101": "Pears in basket 2022 G1.jpg",
  "FR102": "Strawberries in basket 2018 G1.jpg",
  "FR103": "Blueberries in harvest season.jpg",
  "FR104": "Red grapes.jpg",
  "FR105": "Peaches in basket 2026 G1.jpg",
  "FR106": "Cytryna i Kiwi.JPG",
  "FR107": "Winter Lemons.jpg",
  "FR108": "Avocado Hass - single and halved.jpg",
  "FR109": "Red plums.jpg",
  "FR110": "Cantaloupe cut and whole.jpg",
  "VR101": "Tomatoes in basket 2026 G1.jpg",
  "VR102": "Iceberg lettuce in Poplar Farmhouse.jpg",
  "VR103": "Liat Portal for Foodie Disorder - Fresh Broccoli.jpg",
  "VR104": "Planted Zucchini.jpg",
  "VR105": "Red onions in a basket.jpg",
  "VR106": "Papas de colores de Chiloe.jpg",
  "VR107": "Beetroots in a basket.jpg",
  "VR108": "Swiss-chard---2024-04-23 04.jpg",
  "VR109": "ChampignonMushroom.jpg",
  "VR110": "Cucumbers harvesting.jpg",
  "PO101": "Rolled oats in bowl 2.jpg",
  "PO102": "Brown lentils.JPG",
  "PO103": "Ordinary chickpeas in a ceramic bowl.jpg",
  "PO104": "Brown rice (whole grain rice) photographed in West Bengal, India.jpg",
  "PO105": "Whole wheat grain flour being scooped.jpg",
  "PO106": "Walnuts - whole and open with halved kernel.jpg",
  "PO107": "Liat Portal for Foodie Disorder - Raw almonds in a bowl.jpg",
  "PO108": "Many jars of raspberry jam (19778995921).jpg",
  "PO109": "Aceite de oliva.jpg",
  "PO110": "Chia seeds.jpg",
  "PL101": "Milk 2.jpg",
  "PL102": "Yoghurt in bowl 011715.jpg",
  "PL103": "Fresh Cheese.jpg",
  "PL104": "Queso fresco.JPG",
  "PL105": "Butter and knife.jpg",
  "PL106": "generated:PL106:b711b273-7628-438c-ba92-3ee2c5a0a2e5",
  "PL107": "Kefir in a glass.JPG",
  "PL108": "2019-01-31 21 31 06 A cup of Chobani Greek Yogurt with Strawberry on the Bottom after being mixed in the Franklin Farm section of Oak Hill, Fairfax County, Virginia.jpg",
  "PL109": "Gouda Cheese.JPG",
  "PL110": "Glass of milk.jpg"
}''')
UA = "HuertoHogar-3 academic catalogue (Wikimedia Commons image reuse; https://github.com/dante1603/HuertoHogar-3)"
ALLOWED = re.compile(r"https://creativecommons\.org/(?:licenses/by(?:-sa)?/(?:2\.0|2\.5|3\.0|4\.0)|publicdomain/(?:zero|mark)/1\.0)/?(?:deed\.[a-z-]+)?$", re.I)
PD = {"public domain", "pd", "pd-self", "pd-usgov"}
def clean(value):
    return html.unescape(re.sub(r"<[^>]*>", "", value or "")).strip()

def get(url, limit):
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in {"commons.wikimedia.org", "upload.wikimedia.org", "thumb.wikimedia.org"}:
        raise ValueError("Host de origen no permitido")
    with urlopen(Request(url, headers={"User-Agent": UA}), timeout=40) as response:
        if urlparse(response.geturl()).hostname not in {"commons.wikimedia.org", "upload.wikimedia.org", "thumb.wikimedia.org"}:
            raise ValueError("Redirección externa")
        data = response.read(limit+1)
        if len(data) > limit:
            raise ValueError("Archivo excede límite")
        return data

def metadata(title):
    query = urlencode({"action":"query","format":"json","formatversion":2,"redirects":1,
        "titles":"File:"+title,"prop":"imageinfo","iiprop":"url|extmetadata|mime","iiurlwidth":1200,"iiextmetadatalanguage":"en"})
    result=json.loads(get("https://commons.wikimedia.org/w/api.php?"+query, 2_000_000))
    page=result["query"]["pages"][0]
    info=page["imageinfo"][0]
    if not info["mime"].startswith("image/") or info["mime"] == "image/svg+xml":
        raise ValueError("No es fotografía raster")
    meta=info["extmetadata"]
    field=lambda key: clean(meta.get(key,{}).get("value",""))
    license_name,license_url=field("LicenseShortName"),field("LicenseUrl")
    license_url=license_url.replace("http://creativecommons.org/","https://creativecommons.org/")
    if not ALLOWED.fullmatch(license_url):
        if license_name.lower() not in PD:
            raise ValueError("Licencia no admitida: "+license_name+" "+license_url)
        license_url="https://commons.wikimedia.org/wiki/Commons:Licensing#Public_domain"
    author=field("Artist")
    if not author:
        raise ValueError("Autor ausente")
    if field("Restrictions").lower() not in {"", "none"}:
        raise ValueError("Restricciones adicionales: "+field("Restrictions"))
    return info, {"title":page["title"],"author":author,"license":license_name,
        "licenseUrl":license_url,"source":info["descriptionurl"],"credit":field("Credit"),
        "modified":"Redimensionado y codificado WebP; sin recorte ni retoque",
        "checkedAt":datetime.now(timezone.utc).isoformat(),"referential":True}

def verify():
    expected={p["sku"] for p in PRODUCTS}
    if set(SOURCES)!=expected or len(expected)!=40:
        raise ValueError("Manifiesto no coincide con los 40 SKU")
    entries=json.loads(CREDITS.read_text(encoding="utf-8"))
    if set(entries)!=expected:
        raise ValueError("Créditos incompletos")
    from PIL import Image
    for sku in sorted(expected):
        item=entries[sku]
        file=IMG / ("lab-"+sku+".webp")
        raw=file.read_bytes()
        if hashlib.sha256(raw).hexdigest()!=item["sha256"] or not item["author"] or item.get("candidate")!=SOURCES[sku]:
            raise ValueError("Integridad/crédito: "+sku)
        if SOURCES[sku].startswith("generated:"):
            if sku!="PL106" or item.get("generated") is not True or item.get("licenseUrl") is not None or not item.get("source") or item["sha256"]!="bc82621005bb62eed11d2c780d2a1af11ff39370e1945a7d4d8a6fff18e4b13e":
                raise ValueError("Procedencia generada inválida: "+sku)
        elif not item.get("licenseUrl") or item.get("generated"):
            raise ValueError("Licencia de fotografía ausente: "+sku)
        with Image.open(io.BytesIO(raw)) as im:
            im.verify()
            if im.format!="WEBP" or max(im.size)>1200 or len(raw)>150_000:
                raise ValueError("Formato, tamaño o peso: "+sku)
    print("PASS: 40 archivos WebP, créditos y SHA-256 verificados (revisión visual humana independiente).")

def write_credits(entries):
    CREDITS.parent.mkdir(parents=True,exist_ok=True)
    CREDITS.write_text(json.dumps(entries,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    rows=[]
    esc=lambda value: html.escape(str(value),quote=True)
    for p in PRODUCTS:
        sku=p["sku"]
        item=entries.get(sku)
        if not item:
            rows.append(f'<article><h2>{esc(p["nombre"])} · {sku}</h2><p>Fotografía pendiente.</p></article>')
            continue
        if item.get("generated"):
            rows.append(f'<article><img src="../img/lab-{sku}.webp" loading="lazy" alt="{esc(p["nombre"])}"><h2>{esc(p["nombre"])} · {sku}</h2><p>{esc(item["author"])} · {esc(item["title"])}</p><p>{esc(item["license"])}</p><p>{esc(item["modified"])}</p></article>')
            continue
        rows.append(f'<article><img src="../img/lab-{sku}.webp" loading="lazy" alt="{esc(p["nombre"])}"><h2>{esc(p["nombre"])} · {sku}</h2><p>{esc(item["author"])} · <a href="{esc(item["source"])}">{esc(item["title"])}</a> · <a href="{esc(item["licenseUrl"])}">{esc(item["license"])}</a></p><p>{esc(item["modified"])}</p></article>')
    page='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Créditos fotográficos HuertoHogar</title><style>body{font:16px system-ui;background:#f5f2e7;color:#24372a;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}article{border:1px solid #aab69e;border-radius:14px;padding:12px;background:#fff}img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:9px}h2{font-size:1rem}a{color:#365c3b}</style><h1>Fotografías referenciales · HuertoHogar</h1><p>Inventario académico ficticio. PL106 es una imagen generada con IA; las otras 39 son fotografías de stock. Las imágenes no certifican origen, variedad, composición ni condición orgánica. Las adaptaciones de imágenes CC BY-SA conservan la licencia indicada; el código no cambia de licencia.</p><a href="/">Volver a la tienda</a><main>'+''.join(rows)+'</main></html>'
    (CREDITS.parent/"catalog-lab.html").write_text(page,encoding="utf-8")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    if args.check:
        verify()
        return
    from PIL import Image, ImageOps
    expected={p["sku"] for p in PRODUCTS}
    if set(SOURCES)!=expected or len(expected)!=40:
        raise ValueError("Manifiesto incompleto")
    IMG.mkdir(parents=True,exist_ok=True)
    entries=json.loads(CREDITS.read_text(encoding="utf-8")) if CREDITS.exists() else {}
    errors=[]
    for sku,title in SOURCES.items():
        out=IMG/("lab-"+sku+".webp")
        previous=entries.get(sku,{})
        if title.startswith("generated:"):
            if out.exists() and previous.get("candidate")==title and previous.get("generated") is True and hashlib.sha256(out.read_bytes()).hexdigest()==previous.get("sha256"):
                print("Recurso generado conservado:",sku)
            else:
                errors.append((sku,"Restaurar imagen generada y créditos desde Git; no descargar sustituto"))
            continue
        if out.exists() and previous.get("candidate")==title and hashlib.sha256(out.read_bytes()).hexdigest()==previous.get("sha256"):
            print("Cache verificada:",sku)
            continue
        try:
            info, item=metadata(title)
            data=get(info.get("thumburl") or info["url"],20_000_000)
            with Image.open(io.BytesIO(data)) as raw:
                image=ImageOps.exif_transpose(raw).convert("RGB")
                image.thumbnail((1200,1200),Image.Resampling.LANCZOS)
                result=b""
                for quality in (84,78,70,62,54):
                    buffer=io.BytesIO()
                    image.save(buffer,format="WEBP",quality=quality,method=6)
                    result=buffer.getvalue()
                    if len(result)<=150_000:
                        break
                if not result or len(result)>150_000:
                    raise ValueError("No alcanza presupuesto de peso")
            out.write_bytes(result)
            entries[sku]={**item,"candidate":title,"sha256":hashlib.sha256(result).hexdigest()}
            print("Descargado:",sku, item["license"], len(result))
        except Exception as exc:
            errors.append((sku,str(exc)))
            print("PENDIENTE:",sku,str(exc),file=sys.stderr)
        finally:
            time.sleep(1)
    write_credits(entries)
    if errors:
        raise SystemExit("Incompleto: "+str(errors))
    verify()

if __name__=="__main__":
    main()
