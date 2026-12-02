# Plan de despliegue con Docker (servidor de casa)

Origen: charla del 2026-11-20 en otro ordenador. Solo era información: no se creó ningún fichero ni se publicó nada.

## Objetivo
Publicar la web (frontend Angular + backend Spring Boot + PostgreSQL) en el servidor de casa para que **cualquiera por Internet** pueda entrar (profesor, compañeros). Al servidor se accede por Tailscale.

## Arquitectura elegida: Docker Compose con 3 contenedores
```
Internet ─https─> Tailscale Funnel (https://<maquina>.<tailnet>.ts.net)
                      │
                      ▼ 127.0.0.1:8080 (solo local)
              web (Nginx): /      → Angular compilado
                           /api/  → backend:8081
                      │
              backend (Spring Boot, Java 25, 8081) ──> db (postgres:17, volumen pgdata)
```
| Servicio | Imagen | Puerto hacia fuera |
|---|---|---|
| db | postgres:17 + volumen `pgdata` | No |
| backend | build `./cafeteria` (Dockerfile multi-stage temurin 25) | No |
| web | build `./cafeteria_fronted` (node:22 build → nginx:alpine) | `127.0.0.1:8080:80` |

- Mismo dominio para web y API → **sin CORS**.
- Los contenedores se hablan por nombre de servicio (`db:5432`, `backend:8081`).
- Sin abrir puertos en el router.

## Tailscale
- `sudo tailscale funnel --bg 8080` → público en Internet (`serve` sería solo para la tailnet).
- Funnel solo expone por fuera 443, 8443 o 10000; por dentro reenvía a cualquier puerto.
- Puede requerir activar el atributo `funnel` en la consola (Access controls).
- `tailscale funnel status` / `sudo tailscale funnel --https=443 off`.
- URL: `https://<nombre-maquina>.<tailnet>.ts.net`. Máquina renombrable (`sudo tailscale set --hostname=cafeteria`); tailnet solo entre nombres generados; `.ts.net` fijo. Dominio propio → haría falta Cloudflare Tunnel.

## Ficheros previstos
**Frontend (este repo):** `Dockerfile` + `nginx.conf`
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    location /api/ {
        proxy_pass http://backend:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto https;
    }
    location / { try_files $uri $uri/ /index.html; }
}
```
**Backend:** `Dockerfile` multi-stage (`./mvnw package -DskipTests` → `eclipse-temurin:25-jre`, `java -jar app.jar`) + `.dockerignore` con `.env`, `target`, `.git`.

**Compose** en `~/cafeteria-deploy/` del servidor, con ambos repos clonados al lado:
```
~/cafeteria-deploy/
├── docker-compose.yml
├── .env                 (DB_USER, DB_PASSWORD; no se sube a git)
├── cafeteria/           (backend)
└── cafeteria_fronted/   (frontend)
```
- backend recibe por `environment`: `DB_URL=jdbc:postgresql://db:5432/postgres`, `DB_USER`, `DB_PASSWORD`, `DB_SCHEMA=cafeteria`.
- db monta `cafeteria/db/init.sh` en `/docker-entrypoint-initdb.d/` y `cafeteria.sql` en `/sql/`. El `init.sh` crea el esquema `cafeteria` y carga el SQL con `search_path=cafeteria` (el SQL no crea el esquema). **Solo se ejecuta con el volumen vacío.**
- `restart: unless-stopped` en los tres.

## Ajustes pendientes en ESTE repo (detectados al comparar con el código actual)
- `src/entornos/entorno.ts` (producción) tiene `urlApi: 'https://api.thecoffeeroom.es/api/v1'`. Para el despliegue con Nginx debe ser relativa: `urlApi: '/api/v1'`.
- En la charla se usó `dist/cafeteria-fronted/browser`, pero el proyecto se llama `the-coffee-room` → la ruta real es `dist/the-coffee-room/browser`.
- Desarrollo: opcionalmente `proxy.conf.json` para reenviar `/api` a `localhost:8081` con `ng serve` (ahora `entorno.desarrollo.ts` usa URL absoluta y `usarDatosSimulados: true`).

## Flujo de actualización
1. Desarrollar en local, `git push`.
2. En el servidor (SSH por Tailscale): `git pull` en la carpeta del repo cambiado (**fuera** de los contenedores).
3. `docker compose up -d --build backend` o `... web` → reconstruye solo ese servicio. Funnel no se toca.
4. Logs: `docker compose logs -f backend`.
- Contenedores desechables: se sustituyen, no se actualizan. Solo persiste `pgdata`.
- Cambios de BD: el backend usa `ddl-auto=validate` (si la entidad no casa con la tabla, no arranca). Opciones: `ALTER TABLE` vía `docker compose exec db psql ...` (conserva datos) o `docker compose down -v && up -d --build` (borra datos y recarga el SQL).
- Mejora opcional: `deploy.sh` en el servidor, o GitHub Actions vía Tailscale.

## Avisos de seguridad
- El `.env` del backend (con contraseña de BD) está en git desde el commit `14f2e08`. Hacer `git rm --cached .env`, añadirlo a `.gitignore` y usar otra contraseña en el servidor.

## Estado
- **Máquina de trabajo (aclarado 2026-11-20):** lo de Docker se hará en OTRA máquina, no en esta. Allí habrá 3 carpetas y en cada una se hace `git pull` de una parte del proyecto (backend, frontend y la tercera sin confirmar, ¿BD?). En esta máquina solo se desarrolla el frontend; aquí no se inicializa Docker.
- La estructura `~/cafeteria-deploy/` de arriba es orientativa y hay que adaptarla a esas 3 carpetas.
- Docker no estaba instalado en el otro ordenador. Nada creado aún. El usuario quería entender Compose (YAML, services/volumes/networks, image vs build, ports, bind mounts, environment y `.env`).
