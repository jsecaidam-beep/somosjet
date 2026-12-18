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
  const subject = '¡Tu inscripción a Soy Juventud JET está confirmada!';
  const plain = '¡Hola, '+first+'!\n\n¡Ya estás dentro de SOY JUVENTUD JET!\nTu inscripción al proceso de formación fue recibida y confirmada.\n\nEL RECORRIDO: 06 sesiones · 03 módulos · 60 minutos por sesión.\n\nMÓDULO 01 · SER JOVEN EN GUATEMALA\n01. Juventudes en Guatemala: realidades, desafíos y oportunidades.\n02. Gobernanza y liderazgo juvenil: derechos, organización y decisiones locales.\n\nMÓDULO 02 · CIUDADANÍA Y PARTICIPACIÓN\n03. Democracia y ciudadanía: participación más allá de las elecciones.\n04. Incidencia juvenil: propuestas y espacios de decisión pública.\n\nMÓDULO 03 · JUVENTUDES Y PROCESOS ELECTORALES\n05. Sistema electoral guatemalteco: instituciones y etapas del proceso.\n06. Información y pensamiento crítico: verificación y diálogo plural.\n\nPronto compartiremos las fechas, los horarios y los detalles de participación.\nConoce el programa: https://somosjet.me/SoyJuventudJET/#programa\n\nSIGAMOS EN CONTACTO\nInstagram: https://www.instagram.com/somosjet.gt/\nFacebook: https://www.facebook.com/somosjet.gt/\nSitio web: https://somosjet.me/\n\n¿Tienes preguntas? Responde a este correo: javi@somosjet.me\n\n¡Nos vemos pronto!\nEquipo JET';
  const safe = first.replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const html = `
<div style="margin:0;padding:0;background:#e9e7f1;color:#171717;font-family:Arial,Helvetica,sans-serif;">
  <span style="display:none!important;visibility:hidden;opacity:0;height:0;width:0;overflow:hidden;color:transparent;">Tu inscripción está confirmada. Soy Juventud JET: 06 sesiones, 03 módulos y un espacio para hacer escuchar tu voz.</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background:#e9e7f1;">
    <tr><td align="center" style="padding:24px 10px 34px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;background:#f7f6f1;">
        <tr><td style="height:8px;line-height:8px;background:#ec0868;font-size:1px;">&nbsp;</td></tr>
        <tr><td style="padding:20px 23px;background:#3d348b;color:#ffffff;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td valign="middle" style="font-size:12px;line-height:1.45;letter-spacing:1.4px;font-weight:900;">SOY JUVENTUD JET <span style="color:#ffbc0a;">/</span> INSCRIPCIONES</td>
            <td align="right" valign="middle" style="color:#ffbc0a;font-size:31px;font-weight:900;line-height:1;"><img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-star-yellow.png?v=1" alt="" width="22" height="22" border="0" style="display:inline-block;vertical-align:middle;width:22px;height:22px;border:0;"></td>
          </tr></table>
        </td></tr>
        <tr><td bgcolor="#70c4fa">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-hero.png?v=yepe-hand-1" alt="¡Ya estás dentro! Tu inscripción a Soy Juventud JET está confirmada." width="600" height="380" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-size:22px;line-height:1.5;font-weight:900;color:#171717;">
        </td></tr>
        <tr><td bgcolor="#3f8efc">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-divider.png" alt="06 sesiones · 03 módulos · 60 minutos por sesión" width="600" height="73" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-size:14px;line-height:1.4;color:#171717;">
        </td></tr>
        <tr><td style="padding:37px 28px 35px;background:#f7f6f1;">
          <div style="font-size:11px;font-weight:900;letter-spacing:2px;color:#ec0868;margin-bottom:14px;">ESTADO / INSCRIPCIÓN CONFIRMADA <img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-star-pink.png?v=1" alt="" width="17" height="17" border="0" style="display:inline-block;vertical-align:middle;width:17px;height:17px;border:0;"></div>
          <div style="font-family:Arial Black,Arial,Helvetica,sans-serif;font-size:31px;font-weight:900;line-height:1.15;margin-bottom:16px;">¡HOLA, ${safe}!</div>
          <div style="font-size:16px;line-height:1.7;">Tu inscripción a <strong>SOY JUVENTUD JET</strong> ha sido recibida y confirmada. Aquí no venimos solo a escuchar: venimos a conversar, cuestionar, aprender y construir ideas juntos.</div>
          <div style="margin-top:22px;padding:14px 17px;border-left:6px solid #ec0868;background:#ffffff;font-size:13px;line-height:1.6;"><strong>El recorrido:</strong> 6 encuentros formativos de 60 minutos, organizados en 3 módulos sobre juventudes, ciudadanía y participación.</div>
        </td></tr>
        <tr><td style="padding:27px 28px 25px;background:#171717;color:#ffffff;">
          <div style="font-size:11px;font-weight:900;letter-spacing:1.7px;color:#ffbc0a;margin-bottom:11px;">TU MAPA DE APRENDIZAJE / 01—06</div>
          <div style="font-family:Arial Black,Arial,Helvetica,sans-serif;font-size:31px;line-height:1.13;font-weight:900;">TRES MÓDULOS.<br><span style="color:#ec0868;">MUCHAS IDEAS.</span></div>
        </td></tr>
        <tr><td bgcolor="#ffe84c">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-module-01.png" alt="Módulo 01: Ser joven en Guatemala" width="600" height="193" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-size:19px;font-weight:900;line-height:1.5;color:#171717;">
        </td></tr>
        <tr><td style="padding:23px 27px 27px;background:#fffdf3;border-bottom:9px solid #171717;">
          <div style="font-size:11px;font-weight:900;letter-spacing:1.5px;margin-bottom:12px;color:#3d348b;">ENCUENTROS 01 + 02</div>
          <div style="font-size:14px;line-height:1.7;margin-bottom:11px;"><strong style="color:#ec0868;">01 / JUVENTUDES EN GUATEMALA.</strong> Realidades de las juventudes, diversidad de experiencias, desafíos cotidianos y oportunidades para participar en sus comunidades.</div>
          <div style="font-size:14px;line-height:1.7;"><strong style="color:#ec0868;">02 / GOBERNANZA Y LIDERAZGO.</strong> Derechos, organización juvenil, liderazgo colaborativo y formas de participar en las decisiones locales.</div>
        </td></tr>
        <tr><td bgcolor="#70c4fa">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-module-02.png" alt="Módulo 02: Ciudadanía y participación" width="600" height="193" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-size:19px;font-weight:900;line-height:1.5;color:#171717;">
        </td></tr>
        <tr><td style="padding:23px 27px 27px;background:#f2f9ff;border-bottom:9px solid #171717;">
          <div style="font-size:11px;font-weight:900;letter-spacing:1.5px;margin-bottom:12px;color:#3d348b;">ENCUENTROS 03 + 04</div>
          <div style="font-size:14px;line-height:1.7;margin-bottom:11px;"><strong style="color:#3d348b;">03 / DEMOCRACIA Y CIUDADANÍA.</strong> Qué significa participar más allá de las elecciones y cómo ejercer nuestros derechos y responsabilidades en la vida diaria.</div>
          <div style="font-size:14px;line-height:1.7;"><strong style="color:#3d348b;">04 / INCIDENCIA JUVENIL.</strong> Cómo convertir necesidades e ideas en propuestas, dialogar con instituciones y participar en espacios de decisión.</div>
        </td></tr>
        <tr><td bgcolor="#f22c8d">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-module-03.png" alt="Módulo 03: Juventudes y procesos electorales" width="600" height="193" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-size:19px;font-weight:900;line-height:1.5;color:#ffffff;">
        </td></tr>
        <tr><td style="padding:23px 27px 28px;background:#fff3f8;border-bottom:9px solid #171717;">
          <div style="font-size:11px;font-weight:900;letter-spacing:1.5px;margin-bottom:12px;color:#ec0868;">ENCUENTROS 05 + 06</div>
          <div style="font-size:14px;line-height:1.7;margin-bottom:11px;"><strong style="color:#b90050;">05 / SISTEMA ELECTORAL.</strong> Instituciones electorales de Guatemala, etapas de un proceso electoral y derechos de participación ciudadana.</div>
          <div style="font-size:14px;line-height:1.7;"><strong style="color:#b90050;">06 / INFORMACIÓN Y PENSAMIENTO CRÍTICO.</strong> Cómo verificar información, reconocer la desinformación y dialogar con respeto entre perspectivas distintas.</div>
        </td></tr>
        <tr><td bgcolor="#129864">
          <img src="https://somosjet.me/SoyJuventudJET/assets/email-outro.png" alt="Seis sesiones. Tu voz." width="600" height="245" border="0" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-size:22px;font-weight:900;line-height:1.5;color:#ffffff;">
        </td></tr>
        <tr><td style="padding:30px 28px 33px;background:#3d348b;color:#ffffff;">
          <div style="font-size:11px;font-weight:900;letter-spacing:1.7px;color:#ffbc0a;margin-bottom:10px;">¿Y AHORA QUÉ SIGUE? <img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-arrow-yellow.png?v=1" alt="" width="14" height="14" border="0" style="display:inline-block;vertical-align:middle;width:14px;height:14px;border:0;"></div>
          <div style="font-family:Arial Black,Arial,Helvetica,sans-serif;font-size:25px;font-weight:900;line-height:1.15;margin-bottom:14px;">ESTO APENAS COMIENZA.</div>
          <div style="font-size:14px;line-height:1.65;margin-bottom:22px;">Pronto te compartiremos las fechas, los horarios y cómo participar en cada encuentro. Mientras tanto, puedes explorar el programa completo.</div>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#ffbc0a" style="background:#ffbc0a;border:2px solid #171717;"><a href="https://somosjet.me/SoyJuventudJET/#programa" style="display:inline-block;padding:15px 19px;font-size:12px;line-height:1.3;font-weight:900;letter-spacing:.3px;color:#171717;text-decoration:none;">EXPLORA LAS 06 SESIONES &nbsp;<img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-arrow-black.png?v=1" alt="" width="14" height="14" border="0" style="display:inline-block;vertical-align:middle;width:14px;height:14px;border:0;"></a></td></tr></table>
        </td></tr>
        <tr><td style="padding:26px 28px 24px;background:#171717;color:#ffffff;">
          <div style="font-size:12px;font-weight:900;letter-spacing:1.7px;color:#ffbc0a;margin-bottom:13px;">SIGAMOS EN CONTACTO <img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-star-yellow.png?v=1" alt="" width="22" height="22" border="0" style="display:inline-block;vertical-align:middle;width:22px;height:22px;border:0;"></div>
          <div style="font-size:13px;line-height:2.5;"><a href="https://www.instagram.com/somosjet.gt/" style="color:#ffffff;text-decoration:underline;font-weight:900;">INSTAGRAM <img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-arrow-yellow.png?v=1" alt="" width="14" height="14" border="0" style="display:inline-block;vertical-align:middle;width:14px;height:14px;border:0;"></a>&nbsp;&nbsp; <a href="https://www.facebook.com/somosjet.gt/" style="color:#ffffff;text-decoration:underline;font-weight:900;">FACEBOOK <img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-arrow-yellow.png?v=1" alt="" width="14" height="14" border="0" style="display:inline-block;vertical-align:middle;width:14px;height:14px;border:0;"></a>&nbsp;&nbsp; <a href="https://somosjet.me/" style="color:#ffffff;text-decoration:underline;font-weight:900;">SOMOSJET.ME <img src="https://somosjet.me/SoyJuventudJET/assets/email-icon-arrow-yellow.png?v=1" alt="" width="14" height="14" border="0" style="display:inline-block;vertical-align:middle;width:14px;height:14px;border:0;"></a></div>
          <div style="border-top:1px solid #777777;margin-top:18px;padding-top:16px;font-size:12px;line-height:1.65;color:#eae7f5;">¿Tienes preguntas? Responde directamente a este correo.<br><strong>Equipo JET</strong> · Juventudes en Expansión Territorial</div>
        </td></tr>
        <tr><td style="padding:15px 28px;background:#e1dcfa;color:#171717;font-size:11px;line-height:1.5;">SOY JUVENTUD JET / PROCESO DE FORMACIÓN · GUATEMALA</td></tr>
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
