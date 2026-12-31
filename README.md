# Sobrecarga Progresiva

## Local (tu equipo)
Con Docker: `docker compose up -d --build` y abre http://localhost:3000
Sin Docker (Node 24): `npm ci && npm run build:server && npm start`

## Nube
Despliega el `Dockerfile` en un servicio con **disco persistente** montado en `/data`, con HTTPS.
Variables: `ADMIN_USER`, `ADMIN_PASSWORD`, `COOKIE_SECURE=1`, `REGISTRATION` (`open`, `invite`, `closed`), `INVITE_CODE`.
Sin `ADMIN_USER`, la primera cuenta registrada es administradora.

## Solo navegador (como antes)
`npm run build` genera la versión estática sin servidor.

## Migrar datos
En el mismo dominio y puerto, entra con el mismo nombre de usuario y acepta subir los datos.
Desde otra dirección: exporta el backup en la versión antigua e impórtalo en la nueva.

## Respaldo
Detén el servicio y copia la carpeta `/data` completa.
