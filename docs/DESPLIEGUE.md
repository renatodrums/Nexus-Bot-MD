# Despliegue

La cuenta se mantiene en el servidor mientras el proceso, la base y la red estén disponibles. Tu computadora puede estar apagada. Elige un servidor persistente con WebSockets salientes, HTTPS y una base persistente. Usa una réplica y un único proceso del bot. La caducidad y revocación de dispositivos siguen bajo control de WhatsApp.

## VPS y Docker Compose

1. Instala Docker con Compose. Descomprime el proyecto. Ejecuta `node scripts/setup.mjs` para generar la contraseña y una clave aleatoria de 32 bytes. También puedes configurar las variables de `.env.example` con tu gestor de secretos.
2. Agrega a `.env` una contraseña aleatoria alfanumérica en `POSTGRES_PASSWORD` (por ejemplo, generada con `openssl rand -hex 32`) y el origen exacto en `PUBLIC_ORIGIN`, como `https://nexus.tudominio.org`. Omite la barra final. La contraseña alfanumérica evita caracteres especiales en la URL.
3. Ejecuta `docker compose up -d --build`. Compose espera a que PostgreSQL esté saludable y crea el esquema. El volumen llamado `nexus_postgres` conserva las sesiones. Activa el inicio de Docker al arrancar el VPS.
4. Apunta tu dominio al VPS. Coloca Caddy u otro proxy TLS delante de `127.0.0.1:3000`. Ejemplo de Caddyfile:

```
nexus.tudominio.org {
    reverse_proxy 127.0.0.1:3000
}
```

5. Verifica `/health`, abre la URL HTTPS y vincula tu cuenta. Para revisar el arranque usa `docker compose logs --tail=60 nexus`. El proxy debe establecer X-Forwarded-Proto y permitir Socket.IO. El puerto interno del backend debe recibir tráfico externo solo a través de ese proxy de confianza. Elimina los datos de prueba antes de la primera vinculación real si reutilizas una base de desarrollo.

## Render y Railway

Para Render Free con GitHub y Neon, sigue la [guía paso a paso](RENDER-NEON.md). La sección general debajo también cubre Railway.

El proyecto incluye `render.yaml` y `railway.toml`. Selecciona el Dockerfile y define cuatro secretos o variables: `OWNER_PASSWORD` (16 caracteres o más), `SESSION_KEY` (32 bytes aleatorios en base64), `DATABASE_URL` (PostgreSQL persistente) y `PUBLIC_ORIGIN` (origen HTTPS del panel). Usa el puerto asignado por el proveedor y la ruta de salud `/health`. La imagen ejecuta la preparación Prisma y el proceso persistente. Si usas Docker sin Compose y prefieres SQLite, monta `/app/data` en un volumen escribible por el usuario node y configura `file:/app/data/nexus.db`.

En Render, crea un servicio web desde el blueprint y una base compatible. En Railway, crea un proyecto desde tu repositorio, agrega PostgreSQL, referencia su URL interna en el servicio del bot y genera un dominio HTTPS. Revisa precio, créditos, persistencia y política de suspensión antes de confirmar recursos. Los planes gratuitos pueden dormir, agotar créditos, expirar bases o carecer de disco persistente. Mientras el proceso duerme no recibe comandos ni atiende temporizadores. Al volver, Nexus intenta entregar recordatorios pendientes.

## Netlify para el frontend

El despliegue integrado de frontend y backend simplifica la autenticación. Si decides separar el frontend, cambia `backend.example.org` en las dos reglas de `netlify.toml` por el dominio real del servidor persistente, despliega el frontend estático y configura `PUBLIC_ORIGIN` del backend con el origen HTTPS de Netlify. Las reglas proxy conservan las rutas de la API y de Socket.IO bajo un mismo origen para el navegador. Socket.IO comienza con polling y negocia WebSocket cuando el proxy lo admite. Verifica cookies, actualización del QR y encabezados del proxy antes de vincular una cuenta. El proceso de Baileys y PostgreSQL se alojan en el backend.

## Actualizaciones

Haz un respaldo completo, conserva la clave y prueba el cambio en otra instalación. El esquema Prisma local declara SQLite; el script genera el esquema de ejecución según DATABASE_URL. `npm run init` usa db push para crear tablas. Para futuras modificaciones destructivas del modelo, prepara y revisa una migración con los datos respaldados. La actualización del contenedor puede requerir un breve corte de conexión.
