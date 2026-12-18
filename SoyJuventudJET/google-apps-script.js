/** Soy Juventud JET — backend exclusivo del programa.
 * Pegar en un proyecto de Apps Script asociado a la hoja
 * "Soy Juventud JET | Inscripciones". Desplegar como aplicación web
 * ejecutada como propietario, acceso "Cualquier persona".
 * Requiere autorización de Google para Sheets y MailApp.
 */
const SOY_JET = {
  spreadsheetId: '1rtbHVNXQZMjxQ7YdnkGyT27WVuSG1ATDdIsmvHj5-f0',
  sheetName: 'Inscripciones',
  protocol: 'soyjet-v1',
  senderName: 'Soy Juventud JET',
  replyTo: 'javi@somosjet.me',
  departments: ['Alta Verapaz','Baja Verapaz','Chimaltenango','Chiquimula','El Progreso','Escuintla','Guatemala','Huehuetenango','Izabal','Jalapa','Jutiapa','Petén','Quetzaltenango','Quiché','Retalhuleu','Sacatepéquez','San Marcos','Santa Rosa','Sololá','Suchitepéquez','Totonicapán','Zacapa','Fuera de Guatemala']
};
function doPost(e) {
  const p = (e && e.parameter) || {};
  const id = String(p.requestId || '').trim();
  const lock = LockService.getScriptLock();
  try {
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) throw Error('invalid');
    const name = clean_(p.name, 150), phone = clean_(p.phone, 20);
    const email = clean_(p.email, 254).toLowerCase();
    const department = clean_(p.department, 50), municipality = clean_(p.municipality, 150);
    const age = Number(p.age);
    const selectedDays = String(p.days || '').split('|').map(d => d.trim());
    const allowedDays = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
    const preferredTime = String(p.time || '').trim();
    const allowedTimes = ['09:00–10:30','17:00–18:00','19:00–20:30'];
    if (p.website || !name || !/^[+0-9 ()-]{7,20}$/.test(phone) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !SOY_JET.departments.includes(department) || !municipality ||
        !Number.isInteger(age) || age < 13 || age > 99 || p.consent !== 'yes' ||
        selectedDays.length !== 3 || new Set(selectedDays).size !== 3 ||
        !selectedDays.every(d => allowedDays.includes(d)) ||
        !allowedTimes.includes(preferredTime)) throw Error('invalid');
    lock.waitLock(15000);
    const sheet = SpreadsheetApp.openById(SOY_JET.spreadsheetId).getSheetByName(SOY_JET.sheetName);
    if (!sheet) throw Error('sheet');
    const found = findRow_(sheet,id);
    if (found) {
      if (sheet.getRange(found,15).getValue() !== 'Enviado') sendConfirmation_(sheet,found);
      return json_({protocol:SOY_JET.protocol,result:'success',requestId:id,emailSent:sheet.getRange(found,15).getValue()==='Enviado'});
    }
    sheet.appendRow([new Date(),id,cell_(name),cell_(phone),cell_(email),
      cell_(department),cell_(municipality),age,
      cell_(selectedDays[0]),cell_(selectedDays[1]),cell_(selectedDays[2]),cell_(preferredTime),
      'Sí','Inscrito','Pendiente','']);
    SpreadsheetApp.flush();
    const row = findRow_(sheet,id);
    if (!row) throw Error('save');
    sendConfirmation_(sheet,row);
    return json_({protocol:SOY_JET.protocol,result:'success',requestId:id,emailSent:sheet.getRange(row,15).getValue()==='Enviado'});
  } catch (err) {
    const msg = err.message === 'invalid' ? 'Revisa los datos del formulario.' : 'No fue posible completar el registro. Intenta nuevamente.';
    if (/^[a-f0-9-]{36}$/i.test(id)) CacheService.getScriptCache().put('soyjet-error-'+id,msg,120);
    return json_({protocol:SOY_JET.protocol,result:'error',requestId:id,message:msg});
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  let result = {protocol:SOY_JET.protocol,result:'ready'};
  if (p.action === 'status') {
    const id = clean_(p.requestId,80);
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) {
      result = {protocol:SOY_JET.protocol,result:'error',message:'Solicitud inválida.'};
    } else {
      try {
        const sheet = SpreadsheetApp.openById(SOY_JET.spreadsheetId).getSheetByName(SOY_JET.sheetName);
        const row = findRow_(sheet,id);
        const error = row ? null : CacheService.getScriptCache().get('soyjet-error-'+id);
        result = {protocol:SOY_JET.protocol,result:row?'success':error?'error':'pending',requestId:id,message:error||'',emailSent:row?sheet.getRange(row,15).getValue()==='Enviado':false};
      } catch (err) {
        result = {protocol:SOY_JET.protocol,result:'error',requestId:id,message:'No pudimos consultar el registro.'};
      }
    }
  }
  const cb = clean_(p.callback,100);
  if (/^soyjet_[A-Za-z0-9_]{1,80}$/.test(cb)) return ContentService.createTextOutput(cb+'('+JSON.stringify(result)+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return json_(result);
}
function sendConfirmation_(sheet,row) {
  const state = String(sheet.getRange(row,15).getValue());
  if (state === 'Enviado') return;
  const name = String(sheet.getRange(row,3).getValue());
  const email = String(sheet.getRange(row,5).getValue());
  const first = name.split(/\s+/)[0] || '¡Hola!';
  const subject = '¡Tu inscripción a Soy Juventud JET está confirmada! ✳';
  const plain = '¡Hola, '+first+'!\n\n¡Ya estás dentro de SOY JUVENTUD JET!\nTu inscripción al proceso de formación fue recibida y confirmada.\n\nEL RECORRIDO: 06 sesiones · 03 módulos · 60 minutos por sesión.\n\nMÓDULO 01 · SER JOVEN EN GUATEMALA\n01. Juventudes en Guatemala: realidades, desafíos y oportunidades.\n02. Gobernanza y liderazgo juvenil: derechos, organización y decisiones locales.\n\nMÓDULO 02 · CIUDADANÍA Y PARTICIPACIÓN\n03. Democracia y ciudadanía: participación más allá de las elecciones.\n04. Incidencia juvenil: propuestas y espacios de decisión pública.\n\nMÓDULO 03 · JUVENTUDES Y PROCESOS ELECTORALES\n05. Sistema electoral guatemalteco: instituciones y etapas del proceso.\n06. Información y pensamiento crítico: verificación y diálogo plural.\n\nPronto compartiremos las fechas, los horarios y los detalles de participación.\nConoce el programa: https://somosjet.me/SoyJuventudJET/#programa\n\nSIGAMOS EN CONTACTO\nInstagram: https://www.instagram.com/somosjet.gt/\nFacebook: https://www.facebook.com/somosjet.gt/\nSitio web: https://somosjet.me/\n\n¿Tienes preguntas? Responde a este correo: javi@somosjet.me\n\n¡Nos vemos pronto!\nEquipo JET';
  const safe = first.replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const html = `
<div style="margin:0;padding:0;background-color:#eeedf4;color:#171717;font-family:Arial,Helvetica,sans-serif;">
  <span style="display:none!important;visibility:hidden;opacity:0;height:0;width:0;overflow:hidden;color:transparent;">¡Tu inscripción a Soy Juventud JET está confirmada! 06 sesiones, 03 módulos y muchas ideas por descubrir.</span>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background-color:#eeedf4;">
    <tr><td align="center" style="padding:24px 12px 32px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="width:100%;max-width:600px;border-collapse:collapse;background-color:#f7f6f1;">
        <tr><td style="height:9px;background-color:#ec0868;font-size:1px;line-height:9px;">&nbsp;</td></tr>
        <tr><td style="padding:23px 28px;background-color:#3d348b;color:#ffffff;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
            <td style="font-size:12px;font-weight:900;letter-spacing:2px;line-height:1.4;">SOY JUVENTUD JET <span style="color:#ffbc0a;">/</span> INSCRIPCIONES</td>
            <td align="right" style="font-size:32px;font-weight:900;line-height:1;color:#ffbc0a;">✳</td>
          </tr></table>
        </td></tr>
        <tr><td style="background-color:#ffbc0a;">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-hero.png" alt="¡YA ESTÁS DENTRO! Inscripción confirmada en SOY JUVENTUD JET." width="600" height="360" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:#171717;font-size:22px;font-weight:900;line-height:1.4;">
        </td></tr>
        <tr><td style="background-color:#171717;color:#ffffff;padding:12px 28px;font-size:10px;font-weight:900;letter-spacing:1.5px;">
          TU INSCRIPCIÓN ESTÁ CONFIRMADA &nbsp; / &nbsp; BIENVENIDA, BIENVENIDO ✳
        </td></tr>
        <tr><td style="padding:34px 28px 27px;background-color:#f7f6f1;">
          <div style="font-size:24px;font-weight:900;line-height:1.2;margin-bottom:15px;">¡Hola, ${safe}!</div>
          <div style="font-size:16px;line-height:1.65;">Tu inscripción a <strong>SOY JUVENTUD JET</strong> ha sido recibida y confirmada. Nos emociona que formes parte de este espacio para aprender, preguntar y compartir ideas.</div>
        </td></tr>
        <tr><td style="padding:0 28px 32px;background-color:#f7f6f1;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border:2px solid #171717;background-color:#ffffff;">
            <tr>
              <td width="33%" align="center" style="padding:20px 5px;border-right:2px solid #171717;"><div style="font-size:49px;font-weight:900;line-height:1;color:#3d348b;">06</div><div style="font-size:10px;font-weight:900;letter-spacing:1px;margin-top:7px;">SESIONES</div></td>
              <td width="33%" align="center" style="padding:20px 5px;border-right:2px solid #171717;"><div style="font-size:49px;font-weight:900;line-height:1;color:#ec0868;">03</div><div style="font-size:10px;font-weight:900;letter-spacing:1px;margin-top:7px;">MÓDULOS</div></td>
              <td width="34%" align="center" style="padding:20px 5px;"><div style="font-size:49px;font-weight:900;line-height:1;color:#006b3f;">60</div><div style="font-size:10px;font-weight:900;letter-spacing:1px;margin-top:7px;">MIN / SESIÓN</div></td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="background-color:#3d348b;">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-divider.png" alt="" width="600" height="105" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
        </td></tr>
        <tr><td style="height:27px;background-color:#f7f6f1;font-size:1px;line-height:27px;">&nbsp;</td></tr>
        <tr><td style="padding:0 28px 12px;background-color:#f7f6f1;">
          <div style="font-size:11px;font-weight:900;letter-spacing:2px;margin-bottom:9px;">TU MAPA DE APRENDIZAJE / 01—06</div>
          <div style="font-family:Arial Black,Arial,sans-serif;font-size:31px;font-weight:900;line-height:1.1;letter-spacing:-1px;margin-bottom:12px;">¿QUÉ VAMOS A VER?</div>
        </td></tr>
        <tr><td style="padding:0 28px 10px;background-color:#f7f6f1;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:#ffbc0a;border:2px solid #171717;">
            <tr><td width="76" valign="top" style="padding:20px 10px 16px 18px;font-size:41px;font-weight:900;line-height:1;">01</td>
              <td valign="top" style="padding:20px 18px 18px 2px;"><div style="font-size:11px;font-weight:900;letter-spacing:1px;margin-bottom:7px;">MÓDULO 01</div><div style="font-size:18px;font-weight:900;margin-bottom:9px;">SER JOVEN EN GUATEMALA</div><div style="font-size:13px;line-height:1.65;"><strong>01.</strong> Realidades, desafíos y oportunidades de las juventudes.<br><strong>02.</strong> Gobernanza, derechos y liderazgo juvenil.</div></td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:0 28px 10px;background-color:#f7f6f1;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:#3f8efc;border:2px solid #171717;">
            <tr><td width="76" valign="top" style="padding:20px 10px 16px 18px;font-size:41px;font-weight:900;line-height:1;">02</td>
              <td valign="top" style="padding:20px 18px 18px 2px;"><div style="font-size:11px;font-weight:900;letter-spacing:1px;margin-bottom:7px;">MÓDULO 02</div><div style="font-size:18px;font-weight:900;margin-bottom:9px;">CIUDADANÍA Y PARTICIPACIÓN</div><div style="font-size:13px;line-height:1.65;"><strong>03.</strong> Democracia y ciudadanía en la vida cotidiana.<br><strong>04.</strong> Incidencia juvenil y decisiones públicas.</div></td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:0 28px 29px;background-color:#f7f6f1;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:#ec0868;color:#ffffff;border:2px solid #171717;">
            <tr><td width="76" valign="top" style="padding:20px 10px 16px 18px;font-size:41px;font-weight:900;line-height:1;">03</td>
              <td valign="top" style="padding:20px 18px 18px 2px;"><div style="font-size:11px;font-weight:900;letter-spacing:1px;margin-bottom:7px;">MÓDULO 03</div><div style="font-size:18px;font-weight:900;margin-bottom:9px;">JUVENTUDES Y ELECCIONES</div><div style="font-size:13px;line-height:1.65;"><strong>05.</strong> Instituciones y etapas del sistema electoral.<br><strong>06.</strong> Información confiable y pensamiento crítico.</div></td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:28px;background-color:#3d348b;color:#ffffff;">
          <div style="font-size:11px;font-weight:900;letter-spacing:1.5px;color:#ffbc0a;margin-bottom:10px;">LO QUE SIGUE ↗</div>
          <div style="font-family:Arial Black,Arial,sans-serif;font-size:25px;font-weight:900;line-height:1.15;margin-bottom:13px;">ESTO APENAS<br>COMIENZA.</div>
          <div style="font-size:14px;line-height:1.6;margin-bottom:23px;">Pronto te compartiremos las fechas, horarios y cómo participar en cada encuentro. Por ahora, descubre los temas con más detalle. ¡Esta es solo la primera página de nuestra historia!</div>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#ffbc0a" style="background-color:#ffbc0a;"><a href="https://somosjet.me/SoyJuventudJET/#programa" style="display:inline-block;padding:16px 21px;color:#171717;font-size:12px;font-weight:900;letter-spacing:.5px;text-decoration:none;">CONOCE LAS 06 SESIONES &nbsp;↗</a></td></tr></table>
        </td></tr>
        <tr><td style="padding:27px 28px 22px;background-color:#171717;color:#ffffff;">
          <div style="font-size:11px;font-weight:900;letter-spacing:1.5px;color:#ffbc0a;margin-bottom:15px;">SIGAMOS EN CONTACTO ✳</div>
          <div style="font-size:14px;line-height:2.5;"><a href="https://www.instagram.com/somosjet.gt/" style="color:#ffffff;font-weight:900;text-decoration:underline;">INSTAGRAM ↗</a>&nbsp;&nbsp;&nbsp;<a href="https://www.facebook.com/somosjet.gt/" style="color:#ffffff;font-weight:900;text-decoration:underline;">FACEBOOK ↗</a>&nbsp;&nbsp;&nbsp;<a href="https://somosjet.me/" style="color:#ffffff;font-weight:900;text-decoration:underline;">SOMOSJET.ME ↗</a></div>
          <div style="border-top:1px solid #777777;margin-top:19px;padding-top:17px;font-size:12px;line-height:1.6;color:#e9e7f3;">¿Tienes preguntas? Responde a este correo.<br><strong>Equipo JET</strong> · Juventudes en Expansión Territorial</div>
        </td></tr>
        <tr><td style="padding:15px 28px;background-color:#dcd8fb;color:#171717;font-size:11px;line-height:1.5;">SOY JUVENTUD JET / PROCESO DE FORMACIÓN · GUATEMALA</td></tr>
      </table>
    </td></tr>
  </table>
</div>`;
  try {
    MailApp.sendEmail({to:email,subject:subject,body:plain,htmlBody:html,name:SOY_JET.senderName,replyTo:SOY_JET.replyTo});
    sheet.getRange(row,15,1,2).setValues([['Enviado',new Date()]]);
  } catch (err) {
    sheet.getRange(row,15).setValue('Error');
    // La inscripción permanece guardada, incluso si Google impide enviar el correo.
  }
}
function findRow_(sheet,id) {
  const count = sheet.getLastRow()-1;
  if (count < 1) return null;
  const cell = sheet.getRange(2,2,count,1).createTextFinder(id).matchEntireCell(true).findNext();
  return cell ? cell.getRow() : null;
}
function clean_(v,n){return String(v||'').trim().slice(0,n);}
function cell_(v){return /^[=+\-@]/.test(String(v)) ? "'"+v : v;}
function json_(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
