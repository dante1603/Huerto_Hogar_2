# Validación previa al despliegue

Código probado: 5304be02a91bd8f5bedb5e6d86b0ea8bfea7397f. Evidencia publicada en commit 147e967c. [Registro completo](evidencia-monolito/README.md).

| Control | Resultado acreditado |
|---|---|
| Maven | 19/19 |
| Node | 57/57 |
| DOM escritorio/móvil, normal/demo | 100/100 |
| MySQL 8.4.13 / HTTP | CRUD, concurrencia, rollback, idempotencia, reinicio |
| Chromium integrado | 12 combinaciones catálogo + 4 recorridos |
| OpenAPI | 24 operaciones; 18 protegidas, 401 anónimo |
| Release | 64 archivos verificados por SHA-256 |
| Nginx/systemd | [Preflight local posterior](PREFLIGHT_INFRA_EP3.md): nginx -t, proxy TLS con upstream sintético y systemd-analyze verify PASS; ejecución integral en AWS pendiente |
| AWS | Pendiente |

Para generar release del main final, desde checkout limpio, sin .env, variables DB/JWT/Spring/Vite ni procesos en puertos 3307/5173/5198/8080:

```bash
bash backend/monolito/qa/gate.sh
```

Requisitos: Java 21, Maven, Node 22, Docker Compose, Python 3, OpenSSL, Chromium y acceso a dependencias. El gate genera ruta privada de evidencia y release con COMMIT y SHA256SUMS al pasar. No usar salida parcial. Se crea y elimina únicamente su volumen MySQL efímero; nunca ejecutar contra RDS. Conservar informe por SHA, logs saneados, OpenAPI y manifiesto. La consolidación retira archivos distribuidos del árbol activo sin cambiar código de monolito/frontend; repetir gate sobre main para verificar empaquetado final. No benchmarks, no GitHub Actions. Revisión humana de accesibilidad y AWS permanecen pendientes.
