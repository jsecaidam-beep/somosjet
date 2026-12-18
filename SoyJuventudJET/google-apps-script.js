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
  const plain = '¡Hola, '+first+'!\n\nGracias por inscribirte en Soy Juventud JET. Confirmamos que recibimos tu inscripción para nuestro proceso de formación.\n\nNos esperan 6 sesiones de formación de 60 minutos, organizadas en 3 módulos, para conversar sobre juventudes en Guatemala, gobernanza y participación ciudadana.\n\nPronto recibirás más detalles, incluyendo fechas, horarios y detalles para participar.\n\nMientras tanto, sigue nuestras novedades en https://www.instagram.com/somosjet.gt/\n\n¡Tu voz cuenta!\nEquipo JET\nhttps://somosjet.me\n\nPara consultas, responde a este correo: javi@somosjet.me';
  const safe = first.replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const html = '<div style="background:#fff8ed;padding:28px 16px;font-family:Arial,sans-serif;color:#17162a"><div style="max-width:570px;margin:auto;background:#fff;border-radius:24px;overflow:hidden"><div style="background:#40388d;color:#fff;padding:32px"><div style="color:#ffc218;font-size:13px;font-weight:bold;letter-spacing:2px">JUVENTUDES EN EXPANSIÓN TERRITORIAL · JET</div><h1 style="font-size:42px;line-height:1.05;margin:24px 0 0">¡Tu voz<br><span style="color:#ffc218">cuenta!</span></h1></div><div style="padding:34px"><p style="font-size:20px;font-weight:bold">¡Hola, '+safe+'! ✳</p><p style="font-size:15px;line-height:1.7">Gracias por inscribirte en <b>Soy Juventud JET</b>. Tu inscripción ha sido recibida y confirmada.</p><div style="background:#ffe78c;border-radius:16px;padding:20px;margin:22px 0"><b>6 sesiones · 3 módulos · 60 minutos cada una</b><p style="font-size:14px;line-height:1.6;margin-bottom:0">Juventudes en Guatemala, gobernanza de juventudes y participación ciudadana.</p></div><p style="font-size:15px;line-height:1.7"><b>Pronto recibirás más detalles</b> sobre fechas, horarios y cómo participar.</p><p style="font-size:15px;line-height:1.7">Mientras tanto, <a href="https://www.instagram.com/somosjet.gt/" style="color:#f50064;font-weight:bold">síguenos en Instagram</a>.</p><p style="margin-top:32px;font-size:14px">¡Nos vemos pronto!<br><b>Equipo JET</b></p></div><div style="background:#17162a;color:#fff;padding:20px 34px;font-size:12px">somosjet.me · Responde a este correo para consultas.</div></div></div>';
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
