# Vincular tu teléfono

Usa una cuenta propia de WhatsApp Messenger. La vinculación autoriza al servidor a operar como dispositivo de tu cuenta. Guarda el QR, el código temporal y las claves del servidor de forma privada.

- **Android**. Abre WhatsApp, toca el menú de tres puntos, elige **Dispositivos vinculados** y luego **Vincular un dispositivo**.
- **iPhone**. Abre **Configuración → Dispositivos vinculados → Vincular un dispositivo**.
- **Navegador**. Inicia sesión en Nexus, abre **Conectar WhatsApp** y presiona el botón para iniciar. Apunta el teléfono al QR que aparece. Si expira, el servidor muestra el siguiente que entregue Baileys.
- **Código alternativo**. Mientras haya un QR vigente, indica tu propio número internacional, solo dígitos. Solicita el código de emparejamiento e introdúcelo en la opción de vinculación por número del teléfono si está disponible en tu versión de WhatsApp.

El QR se mantiene en memoria, se borra al expirar o cambiar el estado y solo se entrega al propietario con sesión válida. La sesión web dura ocho horas. El botón **Cerrar sesión** cierra el panel. **Revocar sesión** en la página de conexión elimina las claves de WhatsApp guardadas. Cuando el socket está conectado, también solicita la salida remota. Si está desconectado, verifica y elimina el dispositivo directamente en el teléfono.

## Después de reiniciar

Nexus recupera credenciales y claves Signal cifradas con AES-256-GCM. Conserva la misma base de datos y el mismo valor de `SESSION_KEY`. La pérdida de la clave exige volver a vincular. Usa una sola instancia por cuenta para evitar que un proceso reemplace la conexión de otro.

Las interrupciones temporales activan hasta seis reintentos con espera creciente. Una desvinculación, una sesión reemplazada o un rechazo permanente detiene los reintentos. Revisa el teléfono y el registro de actividad antes de volver a conectar. Para restricciones de cuenta, utiliza los canales de atención de WhatsApp.

Si el panel muestra **Conectando** sin recibir el QR, comprueba que el servidor permita conexiones salientes WebSocket TLS a WhatsApp Web y que la hora del sistema sea correcta. El adaptador respeta HTTPS_PROXY y NO_PROXY del entorno. La prueba `npm run test:qr` intenta obtener un QR real en 30 segundos con almacenamiento temporal y lo descarta. Ejecútala en un entorno de desarrollo separado con SQLite.
