# 🌱 HuertoHogar

**Tienda agrícola chilena · Desarrollo Fullstack II (DSY1104) · Evaluación Parcial 3**

Aplicación web académica de comercio agrícola: consulta de catálogo, carrito, pedidos, comprobantes académicos y administración según rol.

`React 19` · `Vite` · `Bootstrap 5` · `Java 21` · `Spring Boot` · `MySQL 8.4` · `REST / JWT`

> **Estado:** PASS del gate integral y del preflight local del monolito modular en `0d921bee`. Release pre-AWS verificado. Despliegue AWS, validación humana final y entrega académica pendientes. [Evidencia del release](docs/evidencia-release-final/README.md)

**[Ejecutar localmente](docs/GUIA_EJECUCION.md)** · **[API y Swagger](docs/ENDPOINTS.md)** · **[Despliegue AWS](docs/DESPLIEGUE_AWS_EP3.md)** · **[Evidencia de pruebas](docs/evidencia-release-final/README.md)**

## Vista del proyecto

[Demostración interactiva (Site)](https://huertohogar-v4-demo.dante16.chatgpt.site/) — entorno visual independiente; no acredita conexión real a MySQL ni AWS.

![Catálogo HuertoHogar en escritorio, tema claro](docs/evidencia-monolito/capturas/catalogo-1280-light.png)

*Catálogo con siete productos oficiales, captura del laboratorio React + Spring Boot + MySQL, SHA 5304be0.*

<table>
  <tr><td align="center" colspan="2"><strong>Escritorio · tema oscuro</strong></td></tr>
  <tr><td colspan="2"><img src="docs/evidencia-monolito/capturas/catalogo-1280-dark.png" alt="Catálogo escritorio oscuro" width="100%"></td></tr>
  <tr><td align="center"><strong>Móvil · claro</strong></td><td align="center"><strong>Móvil · oscuro</strong></td></tr>
  <tr><td align="center"><a href="docs/evidencia-monolito/capturas/catalogo-360-light.png"><img src="docs/evidencia-monolito/capturas/catalogo-360-light.png" width="230" alt="Catálogo móvil claro, página completa"></a></td><td align="center"><a href="docs/evidencia-monolito/capturas/catalogo-360-dark.png"><img src="docs/evidencia-monolito/capturas/catalogo-360-dark.png" width="230" alt="Catálogo móvil oscuro, página completa"></a></td></tr>
</table>

*Capturas reales de laboratorio del mismo corte validado, aprobadas por el propietario. No son renders ni evidencia de AWS.*

## Funcionalidades

| Perfil | Acciones |
|---|---|
| Visitante | Consultar catálogo, búsqueda, detalle, registro y acceso |
| Cliente | Carrito, pedidos propios y comprobantes académicos |
| Vendedor | Consultar inventario y órdenes |
| Administrador | CRUD de productos, gestión de cuentas, consulta de órdenes |

Precios CLP, cálculo del servidor, descuento atómico de stock y reintentos idempotentes. Preferencias de tema claro/oscuro/dispositivo, texto y movimiento reducido.

## Arquitectura

```mermaid
flowchart TD
    R[React] --> N[Vite local / Nginx AWS]
    N --> A[Spring Boot :8080]
    subgraph M[Una JVM · cinco dominios]
      A --> C[Catálogo]
      A --> U[Usuarios]
      A --> P[Pedidos]
      A --> B[Boleta]
      A --> D[Detalle]
      P --> C
      B --> P
      D --> B
      D --> P
    end
    M --> DB[(MySQL: huertohogar_monolito)]
```

Un proyecto Maven, una JVM, un esquema MySQL. Cada dominio agrupa controladores REST, servicios, repositorios, entidades y DTO. El cliente HTTP React se centraliza en client.js. Spring Security aplica JWT y permisos; la compra utiliza una transacción local.

```text
HuertoHogar-3/
├── backend/monolito/
│   ├── src/main/java/cl/huertohogar/
│   │   ├── catalogo/
│   │   ├── usuarios/
│   │   ├── pedidos/
│   │   ├── boleta/
│   │   └── detalleboleta/
│   ├── qa/                  # Gate integral
│   ├── deploy/              # Nginx, systemd y entorno
│   └── compose.yaml         # MySQL local
├── frontend/tienda/         # React · src/lib/client.js
├── docs/                    # ERS, manual, API y evidencia
└── infra/aws/               # Solo helpers del catálogo de laboratorio
```

## Ejecución y API

Java 21, Maven, Node 22, Docker Compose, Python 3 y OpenSSL. Seguir [guía local](docs/GUIA_EJECUCION.md) para inicializar la base de laboratorio y ejecutar React. No usar perfiles de laboratorio en AWS.

| Recurso local | URL |
|---|---|
| Tienda | http://127.0.0.1:5173 |
| Backend | http://127.0.0.1:8080 |
| Swagger UI | http://127.0.0.1:8080/swagger-ui.html |
| OpenAPI | http://127.0.0.1:8080/v3/api-docs |

24 operaciones REST en siete controladores, 18 protegidas por JWT y seis públicas. [Inventario completo y ejemplos](docs/ENDPOINTS.md).

## Calidad y evidencia

| Control en 0d921bee | Resultado |
|---|---|
| Java / Maven | 19/19 |
| Frontend / Node | 57/57 |
| DOM normal/demo escritorio/móvil | 100/100 |
| Chromium integrado | 12 layouts y 4 recorridos |
| MySQL 8.4 real | CRUD, transacción, concurrencia, persistencia |
| OpenAPI / JWT | 24 operaciones; 18 rechazos HTTP 401 |
| Release | 64 archivos comprobados por SHA-256 |

```bash
bash backend/monolito/qa/gate.sh
```

El gate pasó en un checkout limpio de `0d921bee`. El TAR.GZ fue extraído y se verificaron sus 64 hashes. Nginx con TLS, Spring Boot y MySQL se comprobaron en laboratorio. [Informe y manifiesto](docs/evidencia-release-final/README.md) · [OpenAPI histórico de 5304be0](docs/evidencia-monolito/openapi.json).

## Documentación de entrega

| Documento | Contenido |
|---|---|
| [ERS](docs/ERS_EP3.md) | Requisitos, alcance y rúbrica |
| [Arquitectura](docs/MONOLITO_EP3.md) · [Modelo](docs/BD_MODELO_EP3.md) | Dominios, capas, datos y transacciones |
| [Endpoints](docs/ENDPOINTS.md) · [Integración](docs/INFORME_INTEGRACION_EP3.md) | API, roles, flujo y evidencia |
| [Manual](docs/MANUAL_EP3.md) | Uso por perfil y capturas |
| [Ejecución](docs/GUIA_EJECUCION.md) · [AWS](docs/DESPLIEGUE_AWS_EP3.md) | Arranque, release, TLS, Nginx, RDS y rollback |
| [Checklist](docs/ENTREGA_EP3_CHECKLIST.md) · [Retoma](docs/RETOMA_LOCAL.md) | Pendientes y entrega |

## Despliegue

EC2 Ubuntu, Java 21, Nginx HTTPS, un servicio systemd y RDS MySQL privada. Plantillas en backend/monolito/deploy. El [runbook](docs/DESPLIEGUE_AWS_EP3.md) establece comandos, bootstrap del administrador, secretos, verificaciones y rollback. Nginx/systemd y AWS aún no validados en destino.

Versión distribuida anterior: [archivo histórico](https://github.com/dante1603/HuertoHogar-3/tree/archive/ep3-distribuido-2026-11-28). No forma parte del árbol de ejecución actual. Repositorio privado; no publicar credenciales, datos reales ni cambiar visibilidad sin autorización.
