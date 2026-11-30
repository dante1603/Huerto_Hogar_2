# Checklist de entrega — EP3

**Estado: PASS técnico pre-AWS en 0d921bee. Despliegue y entrega académica pendientes.** [Evidencia](evidencia-release-final/README.md) · [Retoma](RETOMA_LOCAL.md) · [Rúbrica](https://drive.google.com/file/d/18kJBae2l4Ah65LWYEkW6U33tCqwFIUOw/view) · [Anexo](https://drive.google.com/file/d/1U7bZVSOMwfoYaYly6IcSZ_BvYIgEn4lO/view).

## A. Gates técnicos (bloqueantes)

- [x] A: gate integral sobre `0d921bee`, salida 0. Un JAR, Maven/H2, Node/DOM, frontend de producción, TAR.GZ y 64 hashes verificados.
- [x] B: MySQL aislado y navegador real, CRUD, concurrencia, reintentos, JWT y permisos. Verificados reinicio, bootstrap offline, 24 operaciones REST y 18 rechazos sin JWT.
- [x] Preflight local: 23 comprobaciones HTTP/HTTPS con Nginx, Spring Boot y MySQL reales. Unidad verificada de forma estática con systemd-analyze.
- [ ] Regresión visual de la interfaz aceptada: 320/360/390/768/1024/1440 px, ambos temas, texto aumentado, teclado y foco, carrito, detalle y editor móvil. Corregir solo fallos reproducidos.
- [ ] C: operador AWS autorizado, arranque EC2, RDS privada, TLS y secretos rotados si procede, Nginx y un systemd, smoke y recorrido desde navegador externo. No usar pruebas de laboratorio sobre RDS de entrega.

[Comandos de gates](VALIDACION_PREDEPLOY_EP3.md) · [Despliegue](DESPLIEGUE_AWS_EP3.md).

## B. Rúbrica y entrega documental

| Indicador grupal | Peso | Evidencia a mostrar |
|---|---:|---|
| IE3.1.1 Backend+BD | 8% | Maven, MySQL real, DDL, persistencia, stock |
| IE3.2.1 CRUD/Swagger | 8% | Productos y usuarios, códigos y capturas |
| IE3.2.2 REST | 6% | React → monolito → BD |
| IE3.3.1 JWT/roles | 6% | Tres roles, revocación, 401/403 |
| IE3.3.2 Sesiones | 6% | Recarga, refresh, logout, expiración |
| IE3.3.3 Guardas | 6% | Recorrido y rutas directas de tres perfiles |

- [x] ERS de revisión, contratos, modelo, manual con capturas actuales del catálogo e informe de integración estructurado disponibles en el repo.
- [ ] Confirmar alcance acumulativo con docente, aceptación del monorepo y alternativa Node/DOM si exige EP2; cerrar ERS definitiva.
- [ ] Completar capturas de roles y flujos si se exigen; exportar a formato docente si se solicita. Catálogo de 24 APIs e informe ya actualizados.
- [ ] Preparar dos ZIP de código limpio frontend/backend desde un SHA aprobado. Excluir .env, secretos, node_modules, target, dumps, .git y material de laboratorio no requerido. Incluir documentación pertinente, instrucciones y plantillas; comprobar extracción.
- [ ] Preparar dos enlaces GitHub públicos saneados, o un monorepo si el docente lo acepta expresamente. El fork actual es privado; no cambiar visibilidad ni publicar historial sin saneamiento y autorización. Revisar credenciales antiguas, licencias y datos.
- [ ] Verificar enlaces y archivos desde un entorno sin acceso privilegiado.

## C. Defensa individual — 60% (15 min equipo + 5 min preguntas)

| Tema | Peso | Demostración / explicación |
|---|---:|---|
| Backend y datos | 12% | Controlador/servicio/repositorio, un esquema, pedido y stock |
| REST y Swagger | 12% | CRUD, versión de ruta, DTO, códigos y ejemplos |
| Integración | 10% | React → proxy → API → MySQL, respuesta y fallos |
| JWT | 10% | Login, BCrypt, firma, expiración, roles y refresh |
| Sesión | 8% | Recarga, almacenamiento, renovación, logout y límites |
| Permisos | 8% | Menú/guarda y seguridad real en servidor, 401/403 |

- [ ] Ensayo con tres perfiles, datos sintéticos y preguntas individuales.
- [ ] Preparar respaldo de capturas, logs y explicación si el entorno falla.
- [ ] Confirmar que todos los integrantes pueden acceder y ejecutar la versión aprobada.

## D. Acta de cierre (rellenar solo con evidencia)

| Campo | Estado |
|---|---|
| SHA final probado | `0d921bee1953cc0845a98c9ccb2884ad78da25a7` |
| Gates A y B | PASS de laboratorio en 0d921bee |
| Paquete AWS | TAR.GZ y 64 hashes verificados |
| AWS C | Pendiente |
| Capturas y ZIP de código para el docente | Capturas históricas disponibles, ZIP de código y capturas adicionales pendientes |
| Enlaces públicos | Pendiente |
| Defensa | Pendiente |

No confundir la aprobación visual del Site con certificación de integración. La evidencia histórica está en [rama distribuida histórica](https://github.com/dante1603/HuertoHogar-3/tree/archive/ep3-distribuido-2026-11-28). El catálogo ampliado y refactors no exigidos permanecen fuera del cierre salvo defecto bloqueante.

## Preflight de infraestructura local
- [x] Sintaxis Nginx, 24 rutas proxy, 13 rechazos 404, SPA/estáticos, redirección HTTPS y ACME con upstream sintético.
- [x] systemd-analyze verify sobre unidad exacta.
- [ ] Repetir en EC2 real, con release final, servicio Java activo, certificado del dominio y RDS privada.

[Registro y límites](PREFLIGHT_INFRA_EP3.md).
