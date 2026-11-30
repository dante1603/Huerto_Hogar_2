# AGENTS — HuertoHogar EP3

Main es la única línea activa: monolito modular autorizado el 28-11-2026. Código probado 5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f, evidencia en docs/evidencia-monolito. No fusionar ramas distribuidas ni reintroducir cinco servicios; respaldo archive/ep3-distribuido-2026-11-28. El árbol activo conserva solo monolito y frontend; infra/aws es laboratorio fotográfico, no infraestructura de despliegue. No benchmarks ni GitHub Actions.

Invariantes: una aplicación/JVM/puerto/esquema, cinco dominios, controller/service/repository/model/dto, client.js, contratos REST /api/v1 y /usuarios-api, JWT/BCrypt/refresh/vigencia, tres roles y propiedad, stock/snapshot CLP/transacción local/idempotencia. Sin pagos ni comprobantes tributarios. Diseño y alcance congelados; solo defectos reproducibles o requisitos explícitos. No añadir HTTP interno, saga, dependencias ni funcionalidades innecesarias.

Fuentes: docs/ERS_EP3.md, MONOLITO_EP3.md, ENDPOINTS.md, DESPLIEGUE_AWS_EP3.md. Gate: bash backend/monolito/qa/gate.sh en checkout limpio aislado. Registrar SHA probado y evidencia saneada. No usar lab-seed, mocks o gate destructivo en AWS. No desplegar, crear recursos, publicar repo ni credenciales sin autorización explícita. AWS y entrega final pendientes.
