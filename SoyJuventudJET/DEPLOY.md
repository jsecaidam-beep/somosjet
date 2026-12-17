# Soy Juventud. Participo. — despliegue

La página vive en `/SoyJuventudJET/` y reutiliza las fuentes y el logo del sitio principal. El receptor `Code.gs` es independiente del newsletter. No sustituir el script anterior.

1. En la cuenta JET, abrir un proyecto independiente de Google Apps Script. Copiar `Code.gs` al editor. En la copia **privada**, sustituir `REPLACE_IN_PRIVATE_APPS_SCRIPT` por el ID del Google Sheet nuevo (nombre de pestaña `Inscripciones`, encabezados A:N exactos). No publicar ese ID en GitHub.
2. Ejecutar `setupSoyJuventud` una vez desde la cuenta JET y autorizar Google Sheets, envío de correo y el activador de reintentos. Revisar los alcances antes de autorizar.
3. Implementar como aplicación web, ejecutar como propietario JET, acceso para cualquier persona. Copiar exclusivamente la URL `/exec` a `config.js` y comprobar `?action=status&requestId=<UUID aleatorio>` devuelve pendiente sin datos personales.
4. Probar con un registro ficticio autorizado a la dirección de prueba de JET; confirmar que el recibo y la fila coinciden, el estado pasa a `Confirmación enviada`, el correo llega a la cuenta y el mismo identificador no crea duplicados. Retirar la fila de prueba una vez verificada. Revisar las vistas móvil y desktop antes de activar la convocatoria.
5. Publicar en `main` solo con endpoint verificado. No hacer público el Sheet. Antes de abrir la convocatoria, JET debe revisar la política de privacidad, la declaración de autorización para menores y el acceso restringido a datos. La aplicación limita a 150 registros por día y una confirmación por correo electrónico; el límite de envío real depende de la cuota de Workspace.

Pruebas del backend (mocks): `node --test tests/soy-juventud-backend.test.cjs`. Prueba de interfaz con Playwright y receptor simulado: iniciar `python -m http.server 8765` desde raíz y usar `node tests/soy-juventud-ui.cjs`. Las pruebas simuladas no sustituyen la verificación del despliegue real.
