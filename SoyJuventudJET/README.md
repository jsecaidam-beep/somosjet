# SOY JUVENTUD JET — proceso de formación digital

Ruta principal: https://somosjet.me/SoyJuventudJET/  
Ruta alternativa en minúsculas: https://somosjet.me/soyjuventudjet/ (redirige a la principal, conserva parámetros y anclas).

## Diseño
Micrositio de inscripción e información del proceso formativo **SOY JUVENTUD JET**. No es una landing de promoción institucional de JET. Se inspira en el ritmo editorial y los patrones cinéticos de las experiencias tipo Wrapped, sin copiar piezas de Spotify ni reutilizar la landing principal de JET.

- **Colores oficiales del manual de identidad:** Azul Silicon Valley #3F8EFC, Amarillo Google #FFBC0A, Verde Placa Base #006B3F, Crepúsculo Violeta #3D348B y Rojo Rubí #EC0868.
- **Tipografías del manual:** New Nord Wide Heavy (titulares) y Deuterium Variable (textos). Son fuentes con licencia. El CSS intenta cargarlas **localmente** si están instaladas; en los demás dispositivos usa las fuentes ya alojadas en el sitio como alternativa. Para mostrarlas exactamente en todos los dispositivos, publicar un proyecto web de Adobe Fonts autorizado por JET y agregar su kit CSS. No extraer ni subir las fuentes incrustadas en el PDF.
- **Iconos y símbolos:** symbols.svg contiene todos los iconos vectoriales. Los patrones geométricos y garabatos son SVG/CSS, no emojis. El cartel de inscripción conserva la frase **“100% EN LÍNEA.”** con la anotación roja **“¿o no?”** en Caveat (Google Fonts, licencia OFL) y un subrayado SVG, como guiño editorial a una posible sesión presencial, sin anunciar fechas o modalidad definitiva.
- **Texturas fotográficas:** dos escaneos de papel libres para uso en sitios web, alojados en Unsplash CDN y solicitados en 900 px / calidad 50–52: [João Vítor Duarte, papel reciclado](https://unsplash.com/photos/k4Lt0CjUnb0) y [Ayush Design, papel beige](https://unsplash.com/photos/aWBT9CO386c). Licencia: [Unsplash License](https://unsplash.com/license). Se usan como fondos estáticos y sutiles mediante `background-image` y `background-blend-mode`; no hay filtros SVG de turbulencia ni ruido animado. Dependencia externa: las imágenes requieren acceso a Unsplash CDN; si se desea evitarlo, descargar, optimizar y alojar copias autorizadas en el repositorio.
- **Movimiento optimizado:** entrada tipográfica de una sola ejecución, un ticker continuo solo en escritorio, trazos SVG que se dibujan una vez, revelado de tarjetas por IntersectionObserver, secuencia de seis sesiones, transiciones del formulario y colores por paso. Se eliminaron el grano fijo animado, parallax de scroll, tilt con pointermove, rotaciones gigantes permanentes y la cortina de pantalla. Barra de progreso mediante `transform:scaleX`, con `requestAnimationFrame` y respeto por `prefers-reduced-motion`. La fluidez real debe comprobarse en Safari/iPhone y dispositivos modestos.
- **Narrativa:** portada SOY JUVENTUD JET → qué aprenderás → cómo funciona la formación → tres módulos y seis sesiones → inscripción.
- **Responsive:** diseñado para móvil y escritorio. Sin dependencias JS externas.

## Programa formativo
Fuente: programa formativo de JET.

**3 módulos, 6 sesiones de formación de 60 minutos**. El cartel incluye la broma visual “100% EN LÍNEA. ¿o no?”; el resto del contenido evita prometer una modalidad definitiva:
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
1. Iniciar sesión como **javi@somosjet.me** y abrir la [hoja de inscripciones](https://docs.google.com/spreadsheets/d/1rtbHVNXQZMjxQ7YdnkGyT27WVuSG1ATDdIsmvHj5-f0/edit). La hoja **ya existe** y no se debe duplicar.
2. Ir a **Extensiones → Apps Script**. Ponerle el nombre `Soy Juventud JET | Registro` al proyecto asociado.
3. Abrir `Código.gs`, borrar el contenido de ejemplo y pegar **todo** el código de [google-apps-script.js](./google-apps-script.js). Guardar. El `spreadsheetId` ya coincide con la hoja existente.
4. Seleccionar **Implementar → Nueva implementación → Tipo: Aplicación web**. Ejecutar como **Yo (javi@somosjet.me)** y acceso **Cualquier persona**. Google solicitará autorización para Sheets y MailApp. Si la cuenta de Workspace bloquea el acceso anónimo, será necesario un backend alternativo: **no** habilitar el registro sin él.
5. Copiar la URL terminada en `/exec` que devuelve Apps Script. Colocarla en `window.SOY_JET_ENDPOINT` de [config.js](./config.js) y publicar los cambios de GitHub Pages. También se puede enviar la URL al asistente para que actualice la configuración.
6. Hacer una inscripción de prueba con un correo propio y datos autorizados. Verificar fila nueva (días I–K, horario L, correo O = `Enviado`, fecha P) y recepción del mensaje. El backend reporta `emailSent` y la web muestra una advertencia si el registro se guardó pero el correo falló.
7. Retirar la fila de prueba, comprobar en móvil y **mantener privada la hoja**. No compartir permisos públicos de lectura sobre la hoja.

Esquema de la hoja: A fecha, B UUID, C nombre, D teléfono, E correo, F departamento, G municipio, H edad, I-K tres días, L horario, M consentimiento, N estado, O correo de confirmación, P fecha de envío.

## Privacidad y fiabilidad
- La hoja contiene datos personales y debe permanecer privada.
- El navegador no da por guardado el registro por el POST opaco: confirma mediante un UUID de solicitud.
- Reintentar el mismo formulario no duplica la inscripción.
- El correo no inventa fechas ni enlaces de reunión.
- Si el envío de correo falla, la fila queda registrada con estado Error en la columna O.
- Probar accesibilidad por teclado, lector de pantalla y zoom 200% antes de abrir inscripciones.

## Actualización visual del 17 de diciembre de 2026
- **Programa detallado:** seis fichas editoriales, una por encuentro, con contenidos, preguntas guía y tres temas concretos. No se anuncian fechas aún no confirmadas.
- **Redes oficiales:** enlaces a [Instagram @somosjet.gt](https://www.instagram.com/somosjet.gt/), [Facebook @somosjet.gt](https://www.facebook.com/somosjet.gt/) y [somosjet.me](https://somosjet.me/) en el pie del micrositio.
- **Nuevo correo de confirmación:** rediseño en [google-apps-script.js](./google-apps-script.js) con una portada editorial amarilla y violeta, cifras 06 / 03 / 60, resúmenes de las seis sesiones y enlaces a redes y web. Usa HTML con tablas y estilos inline para mayor compatibilidad con Gmail móvil.
- **Vista previa del correo:** [vista-previa-correo.html](./vista-previa-correo.html) usa un nombre ficticio y no envía correos.

### Para activar el nuevo correo en el Apps Script ya existente
1. Abrir el proyecto de Apps Script conectado a la hoja de inscripciones.
2. Sustituir el contenido de `Código.gs` por el archivo completo `google-apps-script.js` de este repositorio (conservar la hoja actual y su ID; **no** crear otra hoja).
3. Guardar y elegir **Implementar → Administrar implementaciones → Editar** la implementación web actual → **Versión nueva** → **Implementar**. Mantener la misma URL `/exec` y los permisos existentes que ya permiten el registro público.
4. Probar con un correo de prueba autorizado, verificar la fila y el mensaje recibido en Gmail móvil. Una edición en GitHub **no** modifica automáticamente el código desplegado de Apps Script.
5. Las animaciones CSS no son fiables en Gmail. La versión de correo prioriza una composición editorial estática y ligera; el micrositio conserva las animaciones web.


### Edición gráfica: collage editorial SOY JUVENTUD JET
- Seis recursos PNG originales, optimizados para correo (en conjunto, unos 478 KB), con grano de papel, anillos concéntricos, estrella rosa, damero, cursor, garabatos y grandes titulares: `email-hero.png`, `email-divider.png`, `email-module-01.png`, `email-module-02.png`, `email-module-03.png` y `email-outro.png`.
- Cada módulo tiene una tarjeta visual diferente: amarillo para **Ser joven en Guatemala**, azul para **Ciudadanía y participación**, rosa para **Juventudes y procesos electorales**. Los detalles de las seis sesiones siguen siendo texto HTML accesible, no texto diminuto incrustado en las imágenes.
- Las imágenes se generan con [jet_email_art.py](./jet_email_art.py) y el workflow [jet-email-art.yml](../.github/workflows/jet-email-art.yml). No se usan texturas de terceros ni se cargan animaciones pesadas.
- Vista previa: [vista-previa-correo.html](./vista-previa-correo.html), sin envío real.
- **Importante:** los cambios del repositorio no actualizan por sí solos el Apps Script desplegado. Para activar este correo en las inscripciones reales, sustituir el contenido del archivo de Apps Script por el de [google-apps-script.js](./google-apps-script.js) y publicar una versión nueva de la misma implementación web, sin cambiar el Sheet ni el ID de despliegue.
- Las seis imágenes se sirven desde `https://somosjet.me/SoyJuventudJET/assets/`. Si el cliente de correo bloquea imágenes, los títulos y datos principales se mantienen en texto alternativo y en el cuerpo HTML/plano.
