# Soy Juventud JET — inscripción

Landing pública: https://somosjet.me/SoyJuventudJET/

## Estado
La landing está publicada en GitHub Pages, pero el formulario permanece **cerrado** hasta autorizar y desplegar el receptor. Esto evita recopilar datos personales sin guardado confirmado.

La hoja privada de JET ya está preparada: https://docs.google.com/spreadsheets/d/1rtbHVNXQZMjxQ7YdnkGyT27WVuSG1ATDdIsmvHj5-f0/edit

## Activación (una sola vez, cuenta javi@somosjet.me)
1. En Google Apps Script (https://script.google.com), crear un proyecto independiente llamado `Soy Juventud JET | Inscripciones` con la cuenta de JET.
2. Pegar el contenido completo de `google-apps-script.js` en `Code.gs` y guardar.
3. En **Implementar → Nueva implementación → Aplicación web**, seleccionar **Ejecutar como: Yo (javi@somosjet.me)** y **Quién tiene acceso: Cualquier persona**. Autorizar acceso a Google Sheets y MailApp. El receptor escribe únicamente en la hoja del programa y responde a consultas públicas solo con un UUID aleatorio, nunca con nombres, correos ni datos de participantes.
4. Copiar la URL `https://script.google.com/macros/s/.../exec` y colocarla como valor de `window.SOY_JET_ENDPOINT` en `config.js`. Publicar el cambio en la rama `main`.
5. Probar con una inscripción de prueba consentida. Verificar que aparece una sola fila, que la columna O dice `Enviado`, que la columna P tiene fecha y que el mensaje llegó al buzón de prueba. Retirar el registro de prueba después.
6. Revisar la identidad del remitente. Apps Script MailApp envía desde la cuenta que autorizó el script (no permite forzar una dirección distinta); el nombre visible será `Soy Juventud JET` y `replyTo` será `javi@somosjet.me`. Usar esa misma cuenta para que el remitente coincida.
7. El primer envío de prueba debe comprobar que no cae en spam. Vigilar cuotas diarias de MailApp.

## Esquema de la hoja
A Fecha, B UUID, C Nombre, D Teléfono, E Correo, F Departamento, G Municipio, H Edad, I-K días (reservados), L horario (reservado), M Consentimiento, N Estado, O Correo de confirmación, P Fecha de envío.

Los campos I-L se mantienen vacíos: aún no se han definido fechas ni horarios. La hoja usa zona horaria America/Guatemala.

## Seguridad
- La inscripción no se confirma por una respuesta opaca del navegador, sino por una consulta de comprobante con UUID.
- El UUID evita duplicados de un mismo intento. Si MailApp falla, la fila queda guardada y la columna O dice `Error`; un reintento del mismo intento puede enviar el correo.
- No publicar la hoja ni sus registros. No agregar credenciales ni tokens al repositorio.
- El formulario está inhabilitado hasta que se configure el receptor real.
- El correo no anuncia fechas inventadas: informa que se enviarán próximamente.

## Verificaciones
Abrir la landing en escritorio y móvil; comprobar que el formulario permanece cerrado mientras `SOY_JET_ENDPOINT` esté vacío. Tras activarlo, probar registro válido, correo, fallo de conexión, reintento y duplicados.
