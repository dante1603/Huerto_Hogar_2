# Fotografía del catálogo ampliado — laboratorio

**Estado:** 40/40 SKU con imagen local y crédito en Git: 39 fotografías de stock y una imagen generada con IA (PL106), autorizada por el usuario. Pendiente: revisión independiente de las licencias de las 28 fotos de la última selección y validación editorial del catálogo ampliado. El gate monolítico verificó 51 imágenes, no sus licencias. El catálogo ampliado es laboratorio, no inventario oficial.

## Criterio editorial

- Fotografías reales en cosecha, huerto, mercado, cestas o cocina rural, luz natural y producto reconocible. Priorizar contexto sobre fondo neutro; no introducir fotos generadas como sustituto silencioso.
- Los nombres, orígenes, certificaciones y precios del laboratorio son sintéticos. Las fotografías de otros países y variantes son referencias, no pruebas de origen ni composición. Revisar especialmente tomate Limachino, melón calameño, papas nativas, quesillo chileno, mantequilla sin sal, yogur de frutilla y leche descremada/sin lactosa; sustituir candidatos que no cumplan. La crema y la harina requieren verificación de contenido y composición.
- No usar marcas reconocibles, personas identificables ni contenido editorial/restringido. Se admiten licencias libres comerciales CC0, dominio público, CC BY y CC BY-SA; la foto adaptada CC BY-SA conserva su licencia. No cambia la licencia del código.
- No hotlink: almacenar localmente con crédito, fuente, licencia, modificaciones y fecha. Presupuesto de 150 KB y 1200 px por lado, WebP.

## Importación y visualización (solo laboratorio, no AWS)

Desde la raíz, en un checkout de `main` con acceso a Internet, Python 3 y Pillow instalados:

```bash
python3 infra/aws/import_catalog_lab_photos.py
python3 infra/aws/import_catalog_lab_photos.py --check
cd frontend/tienda
npm ci
npm run check:assets
npm run dev:catalog-lab
```

Abrir http://127.0.0.1:5174/ y http://127.0.0.1:5174/licenses/catalog-lab.html. El primero muestra la tienda real con 47 productos ficticios (7 oficiales + 40 del laboratorio); el segundo es una hoja de contacto y créditos. No requiere backend. Solo GET de productos y detalle; login/escrituras no disponibles. Modo exclusivo de desarrollo local, puerto distinto y sin proxy a servicios reales. No usar el puerto para operaciones de entrega. En Windows, si Python se llama `python`, definir PYTHON_BIN=python para Vite y usar python en los comandos directos.

`infra/aws/import_catalog_lab_photos.py` posee el manifiesto completo de títulos de Wikimedia Commons por SKU, valida licencias a través de imageinfo/extmetadata y rechaza licencias no reconocidas o restricciones adicionales. Descarga y convierte, conserva SHA-256 y genera créditos HTML/JSON. Si hay fallos, conserva los éxitos y devuelve error; no reemplazar automáticamente una fuente por otra sin verificar. El script no contacta el backend ni altera stock.

## Cierre requerido antes de publicar

1. Ejecutar el importador desde el PC o entorno con Internet; resolver cada rechazo o título inexacto con fotografía real licenciada.
2. Revisar las 40 fotos en la hoja de contacto y en cards 360/1280 px: foco, calidad, encuadre, correspondencia y ausencia de marcas. Cambiar candidatos débiles. Si no hay coincidencia de variante, explicitar el uso referencial; no presentar productos distintos.
3. Commit de `frontend/tienda/public/img/lab-*.webp`, `public/licenses/catalog-lab.json` y `catalog-lab.html`, manifiesto corregido y evidencia por SHA. No modificar las fotos originales.
4. Gates: `npm test`, `npm run check:assets`, `npm run check:catalog-lab`, `npm run test:dom`, `npm run test:dom:demo`, `npm run build`. Probar 47 productos, filtros, cuatro agotados, seis con stock crítico y detalle. Adjuntar capturas.
5. Para Site, exportar `python3 infra/aws/seed_catalog_lab.py --demo-json` al adaptador mock existente y publicar el mismo frontend con los 40 recursos aprobados. No presentar el Site como integración real con MySQL ni importar datos de laboratorio al entorno oficial. Los cambios de fotos se consolidan en main tras verificación.

El seed oficial y los servicios reales quedan intactos. El modo local no simula roles, autenticación ni pedidos.

## Diagnóstico de transferencia — 2026-11-27

Se confirmó mediante listado del directorio `frontend/tienda/public/img` en `main` que aún no existen archivos `lab-*.webp`. La prueba de acceso a la API de Commons desde el entorno de ejecución falló con `Temporary failure in name resolution`. La fotografía candidata `File:Rockmelons.JPG` sí pudo consultarse en Commons (Toby Hudson, CC BY-SA 3.0), pero las transferencias de su miniatura y original al entorno de ejecución fallaron. La licencia no implica coincidencia con la variedad local; sigue pendiente revisión editorial. GitHub admite blobs Base64, pero no se obtuvo el binario necesario. Drive puede recibir archivos ya accesibles; no resuelve por sí solo la descarga inicial. No se subieron imágenes ni se modificaron datos oficiales. Retomar mediante el importador existente desde un entorno autorizado con Internet; no usar hotlinks ni capturas como sustitutos.

## Revisión editorial del ZIP recuperado — 2026-11-27

Se inspeccionó el ZIP aportado por el usuario (HuertoHogar_fotos_33_de_40.zip), no integrado aún en Git. 33 WebP con SHA-256 coincidente, dimensiones <=1200 y peso <=150000 bytes; créditos presentes según manifiesto, sin revalidación independiente de cada licencia en origen. Se revisaron los 33 recortes centrales simulados 3:2 y los SKU del seed; comparación con manzana, zanahoria, leche y miel originales en main. No se ejecutó la tienda ni se validaron sus recortes reales.

- Aprobación editorial para laboratorio (7): FR103, VR102, VR104, VR105, PO103, PO105, PO108.
- Provisionales (19): FR106, FR107, FR108, FR109, FR110, VR103, VR106, VR108, VR109, VR110, PO101, PO102, PO104, PO107, PO109, PL101, PL104, PL107, PL110. Mejorar composición, contexto, iluminación y/o verificar variante; no afirmar propiedades no demostradas. FR106/FR109: embalaje de supermercado; FR110: variedad calameña no demostrada; PL104: quesillo local no demostrado; PL101/PL110: composición no demostrada; VR108/VR110: revisar etiquetas/encuadre.
- Reemplazar (7): PO106 (nueces con envoltura exterior), PO110 (chía hidratada), PL102 (presentación/iluminación), PL103 (producto poco reconocible), PL105 (personas identificables y elaboración, no producto), PL106 (mezcla de crema y leche, no presentación comercial), PL108 (yogur blanco con frutillas, no yogur de frutilla).
- Pendientes (7): FR101, FR102, FR104, FR105, VR101, VR107 por presupuesto de peso; PL109 por autor ausente.

Dictamen: CORRECCIÓN REQUERIDA para publicación final; 7 aptas editorialmente para laboratorio, 19 provisionales, 7 reemplazos y 7 pendientes. Mantener las fotos originales y el seed oficial. No publicar como catálogo final hasta completar revisión y créditos. Los originales privilegian composición horizontal, luz natural, contexto rural y producto protagonista; no basta con correspondencia taxonómica.

## Integración parcial aprobada — 2026-11-27

Se incorporan únicamente FR103, VR102, VR104, VR105, PO103, PO105 y PO108; se verificaron las licencias en sus fichas Wikimedia (cinco CC BY-SA 4.0, una CC BY 3.0, una CC BY 2.0). Los otros 33 SKU siguen pendientes; no se aprueba publicación final ni se altera el seed oficial. La verificación global de 40 imágenes sigue pendiente.

## Ronda 2 — revisión e integración, 2026-11-27

ZIP aportado: HuertoHogar_ronda2_30_de_33.zip. 30/30 WebP válidos, CRC y SHA-256 correctos, dimensiones <=1200 px, peso <=150000 bytes. Se inspeccionaron recortes centrales 3:2. Aprobadas cuatro: FR102 (frutillas en cesta, dominio público), FR105 (duraznos en cesta, CC BY 4.0), VR101 (tomates en huerto, CC BY 4.0; origen ucraniano, no certifica variedad limachina), VR106 (papas de colores de Chiloé, CC BY 2.0). Licencias y autores contrastados en sus fichas Commons; se conservaron los créditos y los siete recursos previos. VR106 actualizado en manifiesto de importación.

No integrar 26 candidatas: FR101, FR104, FR106, FR107, FR108, FR109, FR110, VR103, VR107, VR108, VR109, VR110, PO101, PO102, PO104, PO106, PO107, PO109, PO110, PL101, PL102, PL103, PL105, PL106, PL107, PL109. Razones: calidad documental/encuadre, fondo neutro o etiquetas, marcas, composición no demostrada; VR103 muestra coliflor, PL101 es un grabado histórico ajeno al producto, PO110 incluye regla de medición. Sin descarga: PL104, PL108, PL110. Total acumulado 11/40, pendientes 29. No se ejecutó frontend ni gates; sin publicación final. El buscador dinámico requiere selección manual de candidatos, especialmente lácteos.

## Ronda 3 — selección cruzada, 2026-11-27

El usuario flexibilizó el criterio: se admiten fondos neutros y fotografía documental si el producto es reconocible. Se compararon las tres rondas (33, 30 y 84 archivos respectivamente), preservando las 11 fotos integradas. Se seleccionaron 28 recursos adicionales. Se validaron CRC de los ZIP, formato WebP, tamaño/dimensiones y SHA-256 de los seleccionados, autor y URL de licencia admitida según el manifiesto de descarga; no se revalidaron las 28 fichas de origen independientemente. Los blobs de Git coinciden con SHA-1 calculado sobre los bytes originales. Manifiesto actualizado para reproducibilidad.

| SKU | Lote | Fuente |
|---|---|---|
| FR101 | R3-1 | Pears in basket 2022 G1.jpg |
| FR104 | R3-1 | Red grapes.jpg |
| FR106 | R3-1 | Cytryna i Kiwi.JPG |
| FR107 | R3-1 | Winter Lemons.jpg |
| FR108 | R2 | Avocado Hass - single and halved.jpg |
| FR109 | R2 | Red plums.jpg |
| FR110 | R2 | Cantaloupe cut and whole.jpg |
| VR103 | R1 | Liat Portal for Foodie Disorder - Fresh Broccoli.jpg |
| VR107 | R3-1 | Beetroots in a basket.jpg |
| VR108 | R3-1 | Swiss-chard---2024-04-23 04.jpg |
| VR109 | R3-1 | ChampignonMushroom.jpg |
| VR110 | R2 | Cucumbers harvesting.jpg |
| PO101 | R1 | Rolled oats in bowl 2.jpg |
| PO102 | R2 | Brown lentils.JPG |
| PO104 | R3-1 | Brown rice (whole grain rice) photographed in West Bengal, India.jpg |
| PO106 | R3-1 | Walnuts - whole and open with halved kernel.jpg |
| PO107 | R1 | Liat Portal for Foodie Disorder - Raw almonds in a bowl.jpg |
| PO109 | R3-3 | Aceite de oliva.jpg |
| PO110 | R3-1 | Chia seeds.jpg |
| PL101 | R1 | Milk 2.jpg |
| PL102 | R1 | Yoghurt in bowl 011715.jpg |
| PL103 | R2 | Fresh Cheese.jpg |
| PL104 | R1 | Queso fresco.JPG |
| PL105 | R3-1 | Butter and knife.jpg |
| PL107 | R1 | Kefir in a glass.JPG |
| PL108 | R3-2 | 2019-01-31 21 31 06 A cup of Chobani Greek Yogurt with Strawberry on the Bottom after being mixed in the Franklin Farm section of Oak Hill, Fairfax County, Virginia.jpg |
| PL109 | R2 | Gouda Cheese.JPG |
| PL110 | R1 | Glass of milk.jpg |

Único pendiente: PL106 (crema de leche). Las candidatas representan mezclas con leche o crema como acompañamiento, no la crema líquida como producto principal. Total 39/40. Las imágenes son referenciales, particularmente las variantes de fruta, quesillo, leche descremada/sin lactosa y mantequilla sin sal. No se ejecutaron gates ni frontend; el check completo de 40 archivos aún no puede pasar. No modificar seed oficial ni publicar como catálogo final hasta cierre.


## Cierre de recursos — PL106

El usuario autorizó explícitamente la imagen de crema de leche generada con ChatGPT. Se incorporó `lab-PL106.webp` (1200 × 800 px, 97.030 bytes, SHA-256 `bc82621005bb62eed11d2c780d2a1af11ff39370e1945a7d4d8a6fff18e4b13e`). Es una representación referencial sintética, no fotografía real ni recurso Wikimedia, y no se le atribuye licencia CC. El registro de procedencia distingue esta excepción; el importador conserva y verifica el archivo versionado, y nunca lo reemplaza por una descarga. Las 39 fotografías previas se mantienen sin cambios. Cobertura: 40/40 imágenes nuevas; 47 productos en el laboratorio (7 oficiales + 40 ficticios). No se cambia el seed oficial ni se despliega el Site. Los gates y la validación visual real quedan pendientes.
