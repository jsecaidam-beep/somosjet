# SOY JUVENTUD JET — proceso de formación digital

Ruta principal: https://somosjet.me/SoyJuventudJET/  
Ruta alternativa en minúsculas: https://somosjet.me/soyjuventudjet/ (redirige a la principal, conserva parámetros y anclas).

## Diseño
Micrositio de inscripción e información del proceso formativo **SOY JUVENTUD JET**. No es una landing de promoción institucional de JET. Se inspira en el ritmo editorial y los patrones cinéticos de las experiencias tipo Wrapped, sin copiar piezas de Spotify ni reutilizar la landing principal de JET.

- **Colores oficiales del manual de identidad:** Azul Silicon Valley #3F8EFC, Amarillo Google #FFBC0A, Verde Placa Base #006B3F, Crepúsculo Violeta #3D348B y Rojo Rubí #EC0868.
- **Tipografías del manual:** New Nord Wide Heavy (titulares) y Deuterium Variable (textos). Son fuentes con licencia. El CSS intenta cargarlas **localmente** si están instaladas; en los demás dispositivos usa las fuentes ya alojadas en el sitio como alternativa. Para mostrarlas exactamente en todos los dispositivos, publicar un proyecto web de Adobe Fonts autorizado por JET y agregar su kit CSS. No extraer ni subir las fuentes incrustadas en el PDF.
- **Iconos y símbolos:** symbols.svg contiene todos los iconos vectoriales. Los patrones geométricos y garabatos son SVG/CSS, no emojis.
- **Texturas fotográficas:** dos escaneos de papel libres para uso en sitios web, alojados en Unsplash CDN y solicitados en 900 px / calidad 50–52: [João Vítor Duarte, papel reciclado](https://unsplash.com/photos/k4Lt0CjUnb0) y [Ayush Design, papel beige](https://unsplash.com/photos/aWBT9CO386c). Licencia: [Unsplash License](https://unsplash.com/license). Se usan como fondos estáticos y sutiles mediante `background-image` y `background-blend-mode`; no hay filtros SVG de turbulencia ni ruido animado. Dependencia externa: las imágenes requieren acceso a Unsplash CDN; si se desea evitarlo, descargar, optimizar y alojar copias autorizadas en el repositorio.
- **Movimiento optimizado:** entrada tipográfica de una sola ejecución, un ticker continuo solo en escritorio, trazos SVG que se dibujan una vez, revelado de tarjetas por IntersectionObserver, secuencia de seis sesiones, transiciones del formulario y colores por paso. Se eliminaron el grano fijo animado, parallax de scroll, tilt con pointermove, rotaciones gigantes permanentes y la cortina de pantalla. Barra de progreso mediante `transform:scaleX`, con `requestAnimationFrame` y respeto por `prefers-reduced-motion`. La fluidez real debe comprobarse en Safari/iPhone y dispositivos modestos.
- **Narrativa:** portada SOY JUVENTUD JET → qué aprenderás → cómo funciona la formación → tres módulos y seis sesiones → inscripción.
- **Responsive:** diseñado para móvil y escritorio. Sin dependencias JS externas.

## Programa formativo
Fuente: programa formativo de JET.

**3 módulos, 6 sesiones de formación de 60 minutos**. No se anuncia una modalidad específica hasta definirla; el material público se centra en el contenido y el número de sesiones:
1. Ser joven en Guatemala: juventudes, realidades y gobernanza juvenil.
2. Ciudadanía y participación: democracia e incidencia juvenil.
3. Juventudes y procesos electorales: sistema electoral guatemalteco y participación informada.

Enfoque plural y no partidista. No publicar fechas no confirmadas.

## Formulario
Tiene tres pasos:
1. Nombre, teléfono, correo, edad, departamento y municipio.
2. Exactamente tres días de disponibilidad.
3. Una franja horaria preferida, consentimiento y confirmación.

Los horarios son franjas de disponibilidad, no la duración de cada sesión. Cada sesión durará 60 minutos.

## Estado y activación
**La landing está subida al repositorio; el envío de inscripciones está desactivado** hasta autorizar y desplegar el receptor de Google Apps Script. No afirmar que la web y el backend están listos sin probarlos.

Hoja privada: https://docs.google.com/spreadsheets/d/1rtbHVNXQZMjxQ7YdnkGyT27WVuSG1ATDdIsmvHj5-f0/edit

Para activarlo:
1. Desde la cuenta autorizada de JET, crear un proyecto en https://script.google.com llamado Soy Juventud JET | Inscripciones.
2. Copiar el código completo de google-apps-script.js en Code.gs.
3. Implementar como **Aplicación web**, ejecutar como la cuenta propietaria y permitir el acceso al receptor. Autorizar los permisos de Sheets y MailApp.
4. Copiar la URL /exec a window.SOY_JET_ENDPOINT en config.js.
5. Probar con datos consentidos y verificar la fila en la hoja, los días en I-K, el horario en L, el estado en O y la fecha en P; comprobar que el correo se recibió.
6. Retirar el registro de prueba, comprobar en móvil y no publicar la hoja.

Esquema de la hoja: A fecha, B UUID, C nombre, D teléfono, E correo, F departamento, G municipio, H edad, I-K tres días, L horario, M consentimiento, N estado, O correo de confirmación, P fecha de envío.

## Privacidad y fiabilidad
- La hoja contiene datos personales y debe permanecer privada.
- El navegador no da por guardado el registro por el POST opaco: confirma mediante un UUID de solicitud.
- Reintentar el mismo formulario no duplica la inscripción.
- El correo no inventa fechas ni enlaces de reunión.
- Si el envío de correo falla, la fila queda registrada con estado Error en la columna O.
- Probar accesibilidad por teclado, lector de pantalla y zoom 200% antes de abrir inscripciones.
