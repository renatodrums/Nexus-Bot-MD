# Verificación de la entrega

| Comprobación | Resultado |
|---|---|
| WhatsApp Web a través de Baileys 7.2.1 | El servicio real entregó un QR. Se descartó sin mostrarlo, escanearlo ni conservarlo. |
| Eventos simulados de Baileys en Vitest | Generación y renovación de QR, expiración, limpieza al conectar, reconexión temporal y desvinculación. |
| SQLite con Prisma real | Restauración de credenciales y claves Signal, detección de manipulación y rechazo de una clave incorrecta. |
| PostgreSQL 16 con Prisma real | Creación de tablas, transacción, deduplicación por identificador y recuperación de credenciales cifradas entre dos instancias del almacén. |
| Recepción y permisos | Menú en chat autorizado, silencio en chat no autorizado, rechazo de moderación sin permisos y separación de roles. |
| Actividades | Filtros por grupo, recompensas diarias, transferencia, aislamiento de balances y partidas, tres en raya y calculadora. |
| Multimedia | Imagen local convertida a WebP con Sharp y metadatos de paquete. Audio WAV sintético convertido a MP3 por FFmpeg. Rechazo de mensajes de visualización única. |
| Panel en Chromium | Inicio y cierre de sesión, rechazo de petición de otro origen y de Socket.IO anónimo, alta de chat, cambio de prefijo, búsqueda, navegación, respaldo y revocación de acceso tras salir. |
| Diseño y compilación | Comprobaciones a 390 × 844 y 1366 × 900, TypeScript sin errores y compilación de producción Vite. |
| Docker | Construcción de imagen y arranque como usuario sin privilegios. El servicio respondió en /health. Se validó la configuración de Compose. |
| Herramientas de datos | Consulta real de clima en Open-Meteo y consulta de país en el catálogo local. |

## Repetir

```sh
npm ci
npm run init
npm run build
npm test
npm run test:panel
npm run test:qr
```

Vitest usa 15 casos y bases temporales. La prueba del panel utiliza Chromium local. Define `CHROMIUM_PATH` si el ejecutable está en una ubicación distinta a `/usr/bin/chromium`. FFmpeg debe estar en el PATH. Ejecuta las pruebas en una copia de desarrollo. Tanto el test de navegador como el de QR preparan su propio esquema de SQLite y regeneran el cliente Prisma local.

Para la prueba de QR se utilizó la salida de red configurada por el entorno. La prueba no imprime el QR ni su contenido. La autenticación del panel, la renovación de QR y los comandos se verifican por separado.

## Comprobación con tu cuenta

La vinculación completa, la recepción de mensajes reales, un envío real y las operaciones sobre grupos reales quedan pendientes del propietario. Prueba en un chat autorizado y en un grupo de prueba con participantes que hayan aceptado. Comienza con **#menu**, convierte una imagen propia en sticker y verifica **#reglas**. Reinicia el servidor y comprueba que siga conectado. Finalmente revoca el dispositivo en el teléfono y comprueba que desaparezca el acceso.

También quedan pendientes las verificaciones en Safari/iPhone, la instalación en cada sistema operativo, Gemini con una clave real y los despliegues concretos en Render, Railway o Netlify. No se publicaron servicios en esos proveedores.
