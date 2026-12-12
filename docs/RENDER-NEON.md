# Desplegar gratis desde GitHub con Render y Neon

Necesitas acceso a GitHub, Render y Neon. Crea un único servicio web Free en Render y un proyecto Free en Neon. El mismo contenedor atiende el panel, Socket.IO y el bot. Neon conserva los datos y las claves cifradas aunque Render destruya el contenedor.

## 1. Crear la base de datos

1. En Neon selecciona el plan **Free** y crea un proyecto, una base y un rol con permisos sobre su esquema. Elige una región cercana a Render.
2. En **Connect**, selecciona ese rol y esa base. Copia la cadena PostgreSQL con **Connection pooling** activado para `DATABASE_URL`. Conserva los parámetros que trae Neon y añade `&connection_limit=2` si la URL ya tiene un signo de interrogación. Conserva `sslmode=require`.
3. Desactiva **Connection pooling** y copia la segunda URL para `DIRECT_DATABASE_URL`. Debe apuntar a la misma base y rol. Prisma usa esta conexión para preparar el esquema al iniciar. Conserva ambas cadenas en privado.

## 2. Subir el proyecto

Descomprime el ZIP y abre la terminal en la carpeta que contiene `render.yaml`. Crea un repositorio privado vacío en GitHub. Si esta carpeta ya está bajo Git, usa tu repositorio existente y revisa antes de preparar un commit.

```sh
git init -b main
git add .
git diff --cached --name-only
git commit -m "Prepara Nexus para Render y Neon"
git remote add origin https://github.com/TU-USUARIO/TU-REPOSITORIO.git
git push -u origin main
```

Antes de hacer el commit, comprueba que aparezca `.env.example` y que queden fuera `.env`, bases locales, respaldos y carpetas de sesión. Si algún secreto ya entró en el historial, rota ese secreto antes de subirlo. La clave de cifrado anterior se necesita para recuperar los datos que ya protege.

## 3. Crear el Blueprint

1. En Render abre **New → Blueprint**, conecta GitHub, selecciona tu repositorio y la rama `main`.
2. Confirma que la vista previa enumera **un Web Service Docker, plan Free**. La base ya vive en Neon. Si la interfaz muestra un plan con costo, detén la creación y revisa el Blueprint.
3. Introduce `DATABASE_URL`, `DIRECT_DATABASE_URL`, `OWNER_PASSWORD` y `SESSION_KEY` en los campos de secretos. Para una instalación nueva usa una contraseña larga y genera una clave con `openssl rand -base64 32`. Para conservar una sesión existente en la misma base usa su `SESSION_KEY` original. No la cambies entre redeploys.
4. Aplica el Blueprint. Render asigna `PORT` y `RENDER_EXTERNAL_URL` automáticamente. El servidor escucha en `0.0.0.0`. Solo define `PUBLIC_ORIGIN` si necesitas sustituir el dominio público, con origen HTTPS exacto.
5. En los logs verifica que Prisma sincronice el esquema. Abre la URL `onrender.com` del servicio y comprueba que `/health` devuelve `{"estado":"activo"}`. Ingresa con la contraseña del propietario, abre **Conectar WhatsApp** y escanea el QR desde **Dispositivos vinculados** de WhatsApp Messenger. Autoriza los chats desde el panel.

## Reinicios y migración

Al iniciar, Nexus recupera el almacén cifrado de PostgreSQL y reabre el socket de Baileys si hay una sesión guardada. Los fallos temporales permiten reintentos. Una revocación de WhatsApp requiere volver a vincular el teléfono. Si vienes de SQLite, puedes restaurar el respaldo de datos de Nexus en una base Neon vacía siguiendo el manual de administración. El respaldo de aplicación excluye las credenciales de WhatsApp, así que esa migración requiere escanear un QR nuevo.

Para comprobar la persistencia después de vincular, reinicia el servicio en Render, vuelve a entrar al panel y espera **Conectado**. Envía `#menu` en un chat autorizado. La autenticación del panel puede solicitar iniciar sesión de nuevo tras el reinicio.

## Límites del alojamiento gratis

- Render puede suspender el servicio Free tras 15 minutos sin tráfico entrante. Una conexión saliente de Baileys a WhatsApp no garantiza que siga activo. Mientras duerme, el bot no atiende mensajes ni ejecuta temporizadores. Una visita al panel puede despertarlo y el arranque en frío puede tardar alrededor de un minuto.
- Render aplica horas gratuitas mensuales y límites de ancho de banda y recursos. Consulta las cuotas vigentes de tu cuenta. Neon Free tiene límites de cómputo, almacenamiento y transferencia, y puede pausar el cómputo cuando está inactivo.
- El contenedor usa un límite de 256 MiB para el heap antiguo de V8, dos conexiones en el pool cuando la URL se configura como indica esta guía y una conversión multimedia a la vez. La memoria nativa de Baileys, Prisma, Sharp y FFmpeg cuenta aparte. Los picos con archivos exigentes pueden agotar los 512 MB.
- Baileys es una integración no oficial. La compatibilidad y la continuidad dependen de WhatsApp y de la red saliente de Render.

[Servicios gratuitos de Render](https://render.com/docs/free) · [Variables de Render](https://render.com/docs/environment-variables) · [Planes de Neon](https://neon.com/docs/introduction/plans) · [Pooling de Neon](https://neon.com/docs/connect/connection-pooling)

## Diagnosticar las credenciales al iniciar

El contenedor valida `SESSION_KEY` y `OWNER_PASSWORD` directamente desde las variables de ejecución antes de preparar la base. `npm run setup` solo crea una configuración para desarrollo local. En Render, abre **Environment** del Web Service que ejecuta el bot. Revisa los nombres exactos y pega únicamente los valores. No incluyas las expresiones `SESSION_KEY=` o `OWNER_PASSWORD=` ni comillas de shell. Guarda con **Save, rebuild, and deploy** y confirma que el despliegue usa el commit con el arreglo.

Para una instalación nueva, ejecuta estos comandos **en una terminal local privada**. Cada comando muestra un valor aleatorio distinto. Copia el resultado completo, incluido el signo `=` final de la clave si aparece. Pega los valores directamente en Render y almacénalos en tu gestor de contraseñas. No los pegues en GitHub, en un chat ni en las líneas de comando del servicio.

| Variable | Comando local | Formato |
|---|---|---|
| `SESSION_KEY` | `openssl rand -base64 32` | 32 bytes aleatorios. Base64 produce 44 caracteres incluido `=`. También se acepta Base64URL de 43 caracteres sin relleno. |
| `OWNER_PASSWORD` | `openssl rand -hex 24` | 48 caracteres hexadecimales aleatorios. El código admite de 16 a 256 caracteres. |

**Si ya vinculaste WhatsApp, conserva la misma SESSION_KEY.** Una clave diferente impide descifrar la sesión que guardaste en Neon. Para probar otra contraseña del panel puedes cambiar solo `OWNER_PASSWORD`.

Cuando el log indique que la autenticación es válida, Prisma intentará preparar el esquema con `DIRECT_DATABASE_URL` si está definida, o con `DATABASE_URL` en caso contrario. Para Neon se recomienda la URL directa para ese paso y la URL con pooling para el bot. Usa la misma base y rol en ambas, con `sslmode=require`. El servidor abre el puerto de HTTP después de leer el almacén mediante `DATABASE_URL`. Un `/health` correcto después del arranque confirma que pudo completar esa lectura.

Para comprobar Neon de forma explícita, ejecuta `npm run check:database` en un entorno seguro que ya tenga `DATABASE_URL` inyectada y el cliente Prisma generado para PostgreSQL. La prueba ejecuta `SELECT 1` y muestra solo el resultado o el código de error. Si usas una copia local, configura primero la URL de forma privada y genera Prisma con `npm run db`. Comprueba que el error de configuración del panel desaparezca antes de diagnosticar conexiones de base de datos.
