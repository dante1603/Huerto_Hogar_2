# HuertoHogar — frontend React

React 19 · Vite · Bootstrap 5 · Naturaleza Suave. Precios CLP; catálogo, carrito, registro/login, pedidos, comprobantes académicos y gestión según rol. El backend es una aplicación Spring Boot con cinco dominios.

## Arranque
```bash
npm ci
npm run dev
```
Vite usa proxy local a :8080; iniciar primero backend según [guía](../../docs/GUIA_EJECUCION.md). src/lib/client.js centraliza peticiones HTTP, errores, JWT e idempotencia; rutas relativas, prefijo /usuarios-api para usuarios. No configurar hosts separados. Para producción: npm run build, servido por Nginx.

## Calidad
npm test, npm run check:assets, npm run test:dom, npm run test:dom:demo (ambas con -- --mobile), npm run build. Evidencia en [laboratorio monolítico](../../docs/evidencia-monolito/README.md): 57 Node, 100 DOM, 51 imágenes y 12 layouts + 4 recorridos integrados. No certifica accesibilidad WCAG ni AWS. Objetivo WCAG 2.2 AA; pendientes pruebas humanas de lector de pantalla, contraste, zoom y teclado.

## Modos de desarrollo
- npm run dev:demo / build:demo: selector de cuentas ficticias, solo demo visual; nunca conectar a backend de entrega. El adaptador del Site es independiente.
- npm run dev:catalog-lab: catálogo de 47 productos sintéticos de solo lectura; requiere Python y los scripts de infra/aws. No requiere backend. No aplicar seed remoto; [fotografía y créditos](../../docs/CATALOGO_LAB_FOTOGRAFIA.md).
- Build normal sin selector de demo, autenticación y autorización reales. Bootstrap Icons local MIT, licencias en public/licenses.

[Manual](../../docs/MANUAL_EP3.md) · [Endpoints](../../docs/ENDPOINTS.md) · [AWS](../../docs/DESPLIEGUE_AWS_EP3.md).
