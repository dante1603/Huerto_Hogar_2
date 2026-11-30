# Retoma y cierre — 28-11-2026

Main es la única línea activa, monolito modular. El propietario autorizó promoción y consolidación documental tras PASS de Codex en 5304be0. El árbol distribuido original permanece en [archivo](https://github.com/dante1603/HuertoHogar-3/tree/archive/ep3-distribuido-2026-11-28) (4a9ac63); no arrancar ni fusionar de nuevo. La rama experimental queda como antecedente del corte validado. No modificar el diseño aprobado ni ampliar catálogo/funcionalidades.

Secuencia: [validación](VALIDACION_PREDEPLOY_EP3.md) → generar release del main final → [AWS](DESPLIEGUE_AWS_EP3.md) → smoke real → [checklist](ENTREGA_EP3_CHECKLIST.md) → defensa. El entorno de chat no ejecutó Maven/MySQL ni AWS. Nginx y systemd aún requieren comprobación en destino. Los scripts de fotografía de laboratorio siguen en infra/aws por dependencias del modo Vite; no son despliegue ni aplicar seed remoto. No cambiar visibilidad del repo ni publicar historia sin autorización y saneamiento.

Material de estudio: [arquitectura](MONOLITO_EP3.md), [24 endpoints](ENDPOINTS.md), [modelo](BD_MODELO_EP3.md), [manual](MANUAL_EP3.md), [integración](INFORME_INTEGRACION_EP3.md). Las cuatro capturas de catálogo monolítico son las aprobadas para README. Los demás pantallazos, ZIP/enlaces exigidos y aceptación académica final quedan en checklist.
