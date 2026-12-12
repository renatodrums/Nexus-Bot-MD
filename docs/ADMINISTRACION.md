# Administración

El inicio del panel muestra la conexión, los grupos autorizados y los comandos registrados. El panel de control muestra uso real de RAM, CPU del proceso y tiempo activo. La vista de actividad conserva en pantalla las 100 entradas más recientes. El contador de incidencias abiertas consulta toda la base. Seguridad permite revisar incidencias y cerrar todas las sesiones web.

## Permisos

| Rol | Alcance |
|---|---|
| Propietario del panel | Vinculación, autorización de chats, configuración, comandos habilitados, revisión y respaldo |
| Propietario en WhatsApp | Comandos exclusivos desde mensajes de la propia cuenta vinculada, en un chat autorizado o el chat consigo mismo |
| Administrador del grupo | Configuración local y acciones de moderación, con permisos de WhatsApp consultados al ejecutar |
| Participante | Comandos habilitados en su chat y actividades personales |

Para expulsar, ascender, degradar o abrir y cerrar el grupo, tanto la persona que da la orden como el bot necesitan el permiso apropiado. Los filtros generan avisos y solicitudes de revisión. Los enlaces y señales de posibles estafas requieren criterio humano. Configura palabras ofensivas con **#filtro palabra1,palabra2**. Los textos de entrada y salida se configuran por grupo. **#reportar motivo** deposita un reporte en el panel del propietario.

Los modos privado y mantenimiento restringen el uso a la cuenta propietaria. El modo público permite el uso dentro de la lista de chats autorizados. La página **Comandos** permite buscar nombres y alias y activar o pausar comandos. Los controles exclusivos del propietario se mantienen disponibles para recuperar la configuración. Para cambiar la foto o el nombre del perfil de WhatsApp, usa **#setfoto** o **#setnombre**. El nombre en Configuración cambia la identidad mostrada por el bot.

## Consentimiento y eliminación

- En un chat privado autorizado, **#consentiria si** permite enviar consultas a Gemini. **#consentiria no** retira el permiso. Activa memoria con **#memoria si**, desactívala con **#memoria no** o limpia el historial con **#borrarmemoria**.
- Para imagen o transcripción usa un archivo propio, normal, con el comando en el pie o como respuesta a tu propio archivo cuando WhatsApp identifique al remitente. La IA funciona en privado. Los mensajes de visualización única quedan sin procesar.
- **#borrardatos confirmar** en privado elimina los datos personales estructurados del participante, incluidos perfiles, notas, consentimientos y partidas. Un administrador debe gestionar por separado textos compartidos en reportes, registros de chat y copias existentes.
- El servidor guarda datos de juego por chat y registra nombres de comandos y eventos administrativos. Las notas y la memoria consentida son datos de aplicación. Las credenciales de WhatsApp y las claves Signal se cifran; protege también el volumen, el archivo .env y los respaldos.

## Copias y recuperación

**Seguridad → Descargar respaldo** exporta los datos de aplicación y el historial. **#backup** entrega ese JSON únicamente en el chat del propietario consigo mismo. Para restaurar, inicia una instalación con una base vacía e instalada, detén el proceso del bot y ejecuta:

```sh
npm run init
npm run restore -- /ruta/nexus-datos.json
npm start
```

Conserva además copias de la base completa para recuperar el dispositivo vinculado. En SQLite, detén el servicio antes de copiar todo el directorio `data`. En PostgreSQL usa `pg_dump -Fc`; restaura con `pg_restore` en una base vacía. Guarda `SESSION_KEY` por separado en un gestor de secretos. Una sesión revocada por WhatsApp seguirá requiriendo vinculación nueva. Ejecuta las copias completas con la periodicidad y retención adecuadas a tus participantes.

## Instalar la PWA

Abre el panel mediante HTTPS desde un navegador compatible. En Android y navegadores Chromium de escritorio usa **Instalar aplicación**. En iPhone utiliza **Compartir → Agregar a inicio**. El panel necesita llegar al servidor para consultar datos o administrar la conexión. El service worker solo guarda archivos estáticos compilados.
