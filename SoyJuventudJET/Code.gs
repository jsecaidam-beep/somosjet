/** JET formation only. Deploy separately from the newsletter web app. */
var SJ_PROTOCOL = 'soy-juventud-v1';
var SJ_HEADERS = ['Fecha y hora (GT)','ID de registro','Nombre completo','Teléfono','Correo electrónico','Departamento','Municipio','Edad','Día 1','Día 2','Día 3','Horario preferido','Consentimiento','Estado'];
var SJ_DAYS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
var SJ_HOURS = ['9:00 a. m. – 10:00 a. m.','5:00 p. m. – 6:00 p. m.','7:00 p. m. – 8:00 p. m.'];
var SJ_DEPS = ['Alta Verapaz','Baja Verapaz','Chimaltenango','Chiquimula','El Progreso','Escuintla','Guatemala','Huehuetenango','Izabal','Jalapa','Jutiapa','Petén','Quetzaltenango','Quiché','Retalhuleu','Sacatepéquez','San Marcos','Santa Rosa','Sololá','Suchitepéquez','Totonicapán','Zacapa'];

/** Run privately once, after replacing this placeholder in the Apps Script editor.
 * Never put the real spreadsheet ID into the public repository. */
function setupSoyJuventud() {
  var spreadsheetId = 'REPLACE_IN_PRIVATE_APPS_SCRIPT';
  if (spreadsheetId === 'REPLACE_IN_PRIVATE_APPS_SCRIPT') throw new Error('Set spreadsheet ID privately');
  var file = SpreadsheetApp.openById(spreadsheetId);
  var sh = file.getSheetByName('Inscripciones');
  if (!sh || sh.getRange(1,1,1,SJ_HEADERS.length).getValues()[0].join('|') !== SJ_HEADERS.join('|')) throw new Error('Unexpected sheet headers');
  file.setSpreadsheetTimeZone('America/Guatemala');
  PropertiesService.getScriptProperties().setProperty('SOY_JUVENTUD_SHEET_ID',spreadsheetId);
  MailApp.getRemainingDailyQuota(); // authorize email sending during setup
  if (!ScriptApp.getProjectTriggers().some(function(t){return t.getHandlerFunction()==='retryPendingConfirmation';})) ScriptApp.newTrigger('retryPendingConfirmation').timeBased().everyMinutes(10).create();
}

function doPost(e) {
  var p=(e&&e.parameter)||{}, id=String(p.requestId||''), lock=LockService.getScriptLock();
  if(!sjId_(id)) return sjOutput_({protocol:SJ_PROTOCOL,result:'error',message:'Solicitud inválida.'});
  try {
    var data=sjValidate_(p);
    lock.waitLock(10000);
    var sheet=sjSheet_(), row=sjFind_(sheet,2,id);
    if(row){if(sheet.getRange(row,14).getValue()==='Correo pendiente')sjMail_(sheet,row);return sjOutput_(sjSuccess_(id));}
    // Do not disclose whether an email already exists. Never resend to a duplicate address.
    if(sjFind_(sheet,5,data.email)){CacheService.getScriptCache().put('sj-ok-'+id,'1',21600);return sjOutput_(sjSuccess_(id));}
    var props=PropertiesService.getScriptProperties(), key='signup-'+Utilities.formatDate(new Date(),'America/Guatemala','yyyyMMdd'), n=Number(props.getProperty(key)||0);
    if(n>=150)throw new Error('limit');
    props.setProperty(key,String(n+1));
    sheet.appendRow([new Date(),id,sjCell_(data.name),sjCell_(data.phone),sjCell_(data.email),data.department,sjCell_(data.municipality),data.age,data.days[0],data.days[1],data.days[2],data.hour,data.age<18?'Sí; permiso de responsable declarado':'Sí','Correo pendiente']);
    SpreadsheetApp.flush();
    row=sjFind_(sheet,2,id);
    if(!row)throw new Error('not saved');
    sjMail_(sheet,row);
    return sjOutput_(sjSuccess_(id));
  } catch(error) {
    var message=error.message==='invalid'?'Revisá los datos, la disponibilidad y el consentimiento.':error.message==='limit'?'Se alcanzó el límite de registros de hoy. Intentá mañana.':'No pudimos verificar tu inscripción. Intentá nuevamente.';
    // Avoid reporting an explicit failure after a row was successfully persisted.
    try{if(sjFind_(sjSheet_(),2,id))return sjOutput_(sjSuccess_(id));}catch(ignore){}
    CacheService.getScriptCache().put('sj-error-'+id,message,120);
    return sjOutput_({protocol:SJ_PROTOCOL,result:'error',requestId:id,message:message});
  } finally {if(lock.hasLock())lock.releaseLock();}
}

function doGet(e) {
  var p=(e&&e.parameter)||{}, id=String(p.requestId||''), result={protocol:SJ_PROTOCOL,result:'ready'};
  if(p.action==='status'&&sjId_(id)){
    try{var cache=CacheService.getScriptCache(), found=sjFind_(sjSheet_(),2,id)||cache.get('sj-ok-'+id), error=cache.get('sj-error-'+id);result=found?sjSuccess_(id):{protocol:SJ_PROTOCOL,result:error?'error':'pending',requestId:id,message:error||''};}catch(ignore){result={protocol:SJ_PROTOCOL,result:'pending',requestId:id};}
  }else if(p.action){result={protocol:SJ_PROTOCOL,result:'error'};}
  var cb=String(p.callback||'');
  if(/^jet_[a-zA-Z0-9_]{1,80}$/.test(cb))return ContentService.createTextOutput(cb+'('+JSON.stringify(result)+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return sjOutput_(result);
}

function sjValidate_(p) {
  var str=function(v,n){return String(v||'').trim().slice(0,n);};
  var data={name:str(p.name,150),phone:str(p.phone,30),email:str(p.email,254).toLowerCase(),age:Number(p.age),department:str(p.department,80),municipality:str(p.municipality,100),hour:str(p.hour,60)};
  try{data.days=JSON.parse(p.days||'[]');}catch(ignore){throw new Error('invalid');}
  if(p.website||!data.name||!data.municipality||!/^\+?[\d][\d ().-]{6,29}$/.test(data.phone)||data.phone.replace(/\D/g,'').length<8||!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(data.email)||!Number.isInteger(data.age)||data.age<13||data.age>120||SJ_DEPS.indexOf(data.department)<0||SJ_HOURS.indexOf(data.hour)<0||!Array.isArray(data.days)||data.days.length!==3||new Set(data.days).size!==3||data.days.some(function(day){return SJ_DAYS.indexOf(day)<0;})||p.consent!=='yes'||(data.age<18&&p.guardian!=='yes'))throw new Error('invalid');
  return data;
}
function sjSheet_(){var id=PropertiesService.getScriptProperties().getProperty('SOY_JUVENTUD_SHEET_ID');if(!id)throw new Error('Not configured');var s=SpreadsheetApp.openById(id).getSheetByName('Inscripciones');if(!s)throw new Error('Sheet missing');return s;}
function sjFind_(sheet,column,value){var n=sheet.getLastRow()-1;if(n<1)return null;var cell=sheet.getRange(2,column,n,1).createTextFinder(value).matchEntireCell(true).matchCase(false).findNext();return cell?cell.getRow():null;}
function sjId_(value){return /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);}
function sjCell_(value){value=String(value);return /^[=+\-@]/.test(value)?"'"+value:value;}
function sjSuccess_(id){return {protocol:SJ_PROTOCOL,result:'success',requestId:id};}
function sjOutput_(data){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);}

function sjMail_(sheet,row){
  if(sheet.getRange(row,14).getValue()!=='Correo pendiente'||MailApp.getRemainingDailyQuota()<1)return;
  var email=String(sheet.getRange(row,5).getValue());
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return;
  sheet.getRange(row,14).setValue('Envío en curso');SpreadsheetApp.flush();
  try{
    MailApp.sendEmail({to:email,name:'Somos JET',replyTo:'javi@somosjet.me',subject:'¡Confirmamos tu inscripción! | Soy Juventud JET',body:'¡Hola!\n\nTu inscripción a Soy Juventud. Participo. ha sido recibida. Serán seis encuentros en línea de una hora, organizados en tres módulos. Pronto recibirás más detalles, fechas y enlaces de conexión por correo.\n\nSi no realizaste esta inscripción o querés solicitar la eliminación de tus datos, escribinos a javi@somosjet.me.\n\nSomos JET | Juventudes en Expansión Territorial',htmlBody:'<div style="font-family:Arial,sans-serif;background:#fff8ed;padding:28px;color:#17162a"><div style="max-width:550px;margin:auto;background:white;border-radius:14px;overflow:hidden"><div style="background:#3d348b;color:white;padding:30px"><div style="font-size:13px;font-weight:bold;color:#ffbc0a">SOMOS JET / FORMACIÓN DIGITAL</div><h1 style="font-size:34px;line-height:1;margin:20px 0">SOY JUVENTUD.<br><span style="color:#ffbc0a">Participo.</span></h1></div><div style="padding:30px"><h2 style="color:#3d348b">¡Inscripción recibida!</h2><p>Gracias por inscribirte. Confirmamos tu registro al proceso de formación.</p><p><strong>3 módulos · 6 encuentros en línea · 60 minutos por encuentro.</strong></p><p>Pronto recibirás por correo las fechas, los horarios definitivos y los enlaces de conexión.</p><p>Somos JET<br>Juventudes en Expansión Territorial</p><hr style="border:0;border-top:1px solid #ddd"><p style="font-size:12px;color:#625d6b">Si no realizaste esta inscripción o querés solicitar la eliminación de tus datos, escribinos a <a href="mailto:javi@somosjet.me">javi@somosjet.me</a>.</p></div></div></div>'});
  }catch(error){sheet.getRange(row,14).setValue('Correo pendiente');return;}
  // A successful send followed by a Sheets failure remains "Envío en curso" for manual review, not automatic resend.
  sheet.getRange(row,14).setValue('Confirmación enviada');
}

function retryPendingConfirmation(){var lock=LockService.getScriptLock();if(!lock.tryLock(5000))return;try{var sh=sjSheet_(),n=sh.getLastRow()-1;if(n<1)return;var status=sh.getRange(2,14,n,1).getValues(),attempts=0;for(var i=0;i<status.length&&attempts<20&&MailApp.getRemainingDailyQuota()>0;i++){if(status[i][0]==='Correo pendiente'){attempts++;sjMail_(sh,i+2);}}}finally{lock.releaseLock();}}
