# NEXUS BOT MD

Bot en español latinoamericano para una cuenta propia de **WhatsApp Messenger**, vinculado como dispositivo con WhiskeySockets/Baileys. El propietario administra una sola cuenta por instalación desde un panel React instalable. Cada grupo tiene sus propios ajustes, saldos, partidas y álbumes.

**Baileys es una integración no oficial.** WhatsApp puede cambiar su protocolo, interrumpir la conexión o restringir la cuenta. El propietario hace la vinculación desde el teléfono. Nexus no necesita servicios empresariales de Meta.

## Inicio local

Necesitas Node.js 22.13 o posterior, npm y FFmpeg en el PATH. En Windows ejecuta los mismos comandos en PowerShell después de instalar Node.js y FFmpeg. En Linux y macOS también puedes usar `sh scripts/install.sh` para los primeros cuatro pasos.

```sh
npm ci
npm run setup
npm run init
npm run build
npm start
```

Abre **http://localhost:3000**. El comando de configuración crea un archivo privado `.env` y muestra una contraseña nueva. El instalador conserva una configuración existente. La base SQLite local se crea en `data/nexus.db`. Para desarrollo con acceso limitado a tu equipo configura `BIND_ADDRESS=127.0.0.1`.

1. Inicia sesión y entra a **Conectar WhatsApp**.
2. Pulsa **Conectar WhatsApp**. En el teléfono, abre **Dispositivos vinculados → Vincular un dispositivo**. Escanea el QR privado.
3. Espera el estado **Conectado**. En **Grupos**, consulta los grupos vinculados, selecciona uno, activa **Autorizar este chat** y guarda.
4. Envía **#menu** al chat autorizado. Prueba **#menu Minijuegos** o **#daily**. En el chat contigo mismo puedes enviar **#estado**.
5. Para autorizar un chat privado, escribe el número internacional y el sufijo `@s.whatsapp.net` en **Grupos**. El adaptador reconoce la dirección alternativa que WhatsApp proporcione.

## Guías

- [Despliegue gratuito con GitHub, Render y Neon](docs/RENDER-NEON.md)

- [Vinculación, desconexión y privacidad](docs/VINCULACION.md)
- [Administración, copias y restauración](docs/ADMINISTRACION.md)
- [Catálogo de comandos y permisos](docs/COMANDOS.md)
- [Alojamiento en Docker, VPS, Railway, Render y Netlify](docs/DESPLIEGUE.md)
- [Pruebas y alcance de la verificación](docs/PRUEBAS.md)

## Componentes

| Directorio | Responsabilidad |
|---|---|
| apps/api | Express, autenticación del propietario, Socket.IO y entrega de la PWA |
| apps/web | Panel React, Vite, Tailwind, manifiesto y caché de archivos estáticos |
| apps/bot | Permisos de chat, recepción, despacho, recordatorios y eventos de grupo |
| packages/whatsapp | Adaptador real Baileys, estado de conexión y almacén Signal cifrado |
| packages/commands | Registro automático, módulos de comandos, herramientas y controles del propietario |
| packages/core, security, database | Tipos, validación, cifrado, consultas Prisma y transacciones |
| packages/moderation, games, economy, characters | Moderación y actividades aisladas por chat |
| packages/media, ai | Conversiones acotadas con FFmpeg/Sharp e integración opcional con Gemini |
| tests, scripts, docs | Pruebas reproducibles, instalación y manuales |

El catálogo contiene 100 módulos y admite alias. Para agregar un comando, exporta un objeto que satisfaga `Command` desde un archivo TypeScript en `packages/commands/modules`. El registro exige nombres y alias únicos. El panel y el menú leen los metadatos del mismo registro.

## Recursos y proveedores

El servidor mantiene una cola limitada de eventos, una conversión multimedia activa y un solo hilo de procesamiento por conversión. El proyecto compila el panel estático una vez. En una máquina de 8 GB, ejecuta la compilación y las pruebas de navegador por separado. Los archivos de entrada se limitan a 8 MiB, FFmpeg tiene tiempo máximo y los temporales se eliminan al terminar.

El clima usa Open-Meteo. La consulta de países utiliza el catálogo local [World Countries de Mohammed Le Doze](https://github.com/mledoze/countries), distribuido bajo ODbL 1.0. El diccionario y la búsqueda de imágenes remiten a las fuentes cuando el proveedor no entrega resultados. Comprueba la atribución y la licencia específica de cada imagen antes de reutilizarla. Gemini requiere una clave propia, puede tener cuotas y se puede dejar desactivado.

La dependencia de WhatsApp queda fijada en `@whiskeysockets/baileys@7.2.1`. Consulta el proyecto y el código de la versión antes de actualizar. [Repositorio de WhiskeySockets](https://github.com/WhiskeySockets/Baileys) · [Paquete publicado](https://www.npmjs.com/package/@whiskeysockets/baileys/v/7.2.1)
