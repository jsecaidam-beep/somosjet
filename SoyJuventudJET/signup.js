/* JET registration: only a server receipt can confirm saving. */
(() => {
'use strict';
const form = document.getElementById('jet-program-form');
if (!form) return;
const submit = form.querySelector('button[type=submit]');
const label = document.getElementById('submit-label');
const status = document.getElementById('form-status');
const success = document.getElementById('form-success');
const successMessage = document.getElementById('success-message');
const availability = document.getElementById('availability');
const configuredEndpoints = [window.SOY_JET_ENDPOINT,
  ...(Array.isArray(window.SOY_JET_FALLBACK_ENDPOINTS) ? window.SOY_JET_FALLBACK_ENDPOINTS : [])];
const endpoints = [];
for (const value of configuredEndpoints) {
  try {
    const candidate = new URL(String(value || '').trim());
    if (candidate.protocol === 'https:' && candidate.hostname === 'script.google.com' &&
        /^\/(?:macros\/s|a\/macros\/[a-z0-9.-]+\/s)\/[A-Za-z0-9_-]+\/exec$/.test(candidate.pathname) &&
        !endpoints.some(item => item.href === candidate.href)) endpoints.push(candidate);
  } catch (_) { /* Skip malformed fallback URLs. */ }
}
let endpoint = endpoints[0] || null;
const validEndpoint = endpoints.length > 0;
if (!validEndpoint) {
  availability.textContent = 'INSCRIPCIONES PRÓXIMAMENTE';
  status.textContent = 'Estamos preparando el registro. Vuelve pronto.';
  return;
}
// A configured URL alone is not proof the public endpoint is working.
availability.textContent = 'VERIFICANDO INSCRIPCIONES';
status.textContent = 'Comprobando la disponibilidad del formulario…';
let busy = false;
let previous = null;
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
function message(text,error=false){status.textContent=text;status.classList.toggle('error',error);status.setAttribute('role',error?'alert':'status');}
function jsonp(params,timeout=7500){
 return new Promise((resolve,reject)=>{
  const callback='soyjet_'+crypto.randomUUID().replace(/-/g,'');
  const url=new URL(endpoint.href);url.search='';
  Object.entries(params).forEach(([key,value])=>url.searchParams.set(key,value));
  url.searchParams.set('callback',callback);url.searchParams.set('_',Date.now());
  const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';
  let done=false;let timer;
  const cleanup=()=>{clearTimeout(timer);script.remove();window[callback]=()=>{};setTimeout(()=>delete window[callback],60000);};
  const finish=(err,val)=>{if(done)return;done=true;cleanup();err?reject(err):resolve(val);};
  window[callback]=value=>finish(null,value);
  script.onerror=()=>finish(new Error('network'));
  script.onload=()=>{if(!done)finish(new Error('unexpected-response'));};
  timer=setTimeout(()=>finish(new Error('timeout')),timeout);
  script.src=url.href;document.head.appendChild(script);
 });
}
/* Use a native POST form targeted at a hidden iframe. Apps Script's cross-origin
 * redirect can cause fetch(no-cors) to reject even if the deployment is public.
 * POST data stays in the request body (never in a URL). No iframe response is read.
 */
function postToAppsScript(data){
 const frame=document.createElement('iframe');
 frame.name='jet_post_'+crypto.randomUUID().replace(/-/g,'');
 frame.tabIndex=-1;
 frame.setAttribute('aria-hidden','true');
 frame.style.cssText='position:absolute;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
 const carrier=document.createElement('form');
 carrier.method='POST';
 carrier.action=endpoint.href;
 carrier.target=frame.name;
 carrier.acceptCharset='UTF-8';
 carrier.enctype='application/x-www-form-urlencoded';
 carrier.style.display='none';
 for(const [key,value] of data.entries()){
   const input=document.createElement('input');
   input.type='hidden';
   input.name=key;
   input.value=String(value);
   carrier.appendChild(input);
 }
 document.body.appendChild(frame);
 document.body.appendChild(carrier);
 try{
   HTMLFormElement.prototype.submit.call(carrier);
 }catch(err){
   frame.remove();
   throw new Error('post-transport-failed');
 }finally{
   carrier.remove();
 }
 return ()=>frame.remove();
}
async function probeEndpoint(candidate) {
 endpoint=candidate;
 // A read-only status probe confirms the script can access its Sheet.
 const probeId=crypto.randomUUID();
 const response=await jsonp({action:'status',requestId:probeId},12000);
 if(response.protocol!=='soyjet-v1' || response.requestId!==probeId || response.result!=='pending') throw new Error('sheet-unavailable');
 // The POST probe contains no participant data, creates no row and sends no email.
 const releaseProbe=postToAppsScript(new URLSearchParams({requestId:probeId,website:'health-check'}));
 let confirmed=false;
 try {
  for(let i=0;i<6;i++){
   await wait(i===0?1100:1400);
   const result=await jsonp({action:'status',requestId:probeId},9000);
   if(result.protocol!=='soyjet-v1'||result.requestId!==probeId)throw new Error('invalid-response');
   if(result.result==='error' && result.message==='Revisa los datos del formulario.'){
     confirmed=true;break;
   }
   if(result.result!=='pending')throw new Error('probe-rejected');
  }
 } finally {releaseProbe();}
 if(!confirmed)throw new Error('post-not-reaching-backend');
}
async function checkAvailability(){
 let lastError=null;
 for(const candidate of endpoints) {
  try {
   await probeEndpoint(candidate);
   availability.textContent='INSCRIPCIONES ABIERTAS';
   submit.disabled=false;
   label.textContent='Confirmar mi inscripción';
   status.textContent='Al finalizar recibirás un correo de confirmación.';
   return;
  } catch(err) {lastError=err;}
 }
 endpoint=endpoints[0]||null;
 availability.textContent='REGISTRO TEMPORALMENTE NO DISPONIBLE';
 submit.disabled=true;
 label.textContent='REGISTRO NO DISPONIBLE';
 const reason=String(lastError&&lastError.message||'');
 const code=reason==='post-not-reaching-backend'?'JET-P02':
   reason==='sheet-unavailable'?'JET-S01':
   reason==='unexpected-response'?'JET-A01':
   reason==='timeout'?'JET-N01':
   reason==='network'?'JET-N03':
   reason==='invalid-response'?'JET-N04':
   reason==='probe-rejected'?'JET-N05':
   reason==='post-transport-failed'?'JET-P03':'JET-N02';
 status.textContent='No se pudo verificar la conexión con Google ('+code+'). JET está revisando el registro; no es un problema de tu dispositivo.';
}
checkAvailability();
async function receipt(id){
 const deadline=Date.now()+35000;let count=0;
 while(Date.now()<deadline){
  if(count)await wait(Math.min(700+count*350,2400));
  let res;
  try{res=await jsonp({action:'status',requestId:id},Math.min(7500,Math.max(1000,deadline-Date.now())));}catch(_){count++;continue;}
  if(res.protocol!=='soyjet-v1'||res.requestId!==id)throw new Error('protocol');
  if(res.result==='success')return res;
  if(res.result==='error')throw new Error('rejected:'+String(res.message||''));
  if(res.result!=='pending')throw new Error('protocol');
  message('Estamos verificando que tu inscripción se guardó correctamente…');
  count++;
 }
 throw new Error('pending');
}
form.addEventListener('submit',async event=>{
 event.preventDefault();if(busy)return;
 if(!form.reportValidity())return;
 const data=new FormData(form);
 const fingerprint=JSON.stringify([...data.entries()].filter(([key])=>key!=='requestId'));
 const id=previous&&previous.fingerprint===fingerprint?previous.id:crypto.randomUUID();
 previous={fingerprint,id};form.elements.requestId.value=id;
 const payload=new FormData(form);
 busy=true;submit.disabled=true;label.textContent='Registrando…';
 message('Guardando tu inscripción de forma segura…');
 try{
  // Apps Script cross-origin POST may be opaque; never treat its response as proof.
  const releasePost=postToAppsScript(payload);
  let result;
  try{result=await receipt(id);}
  finally{releasePost();}
  if(successMessage && result.emailSent === false){
    successMessage.textContent = 'Tu inscripción quedó guardada. El correo automático todavía no pudo enviarse; el equipo JET puede revisar el estado y contactarte. Para consultas: javi@somosjet.me.';
  }
  form.hidden=true;success.hidden=false;success.focus({preventScroll:true});
  success.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
 }catch(err){
  if(err.message.startsWith('rejected:')){
    message('Google rechazó el registro: '+(err.message.slice(9)||'Revisa los datos e inténtalo nuevamente.'),true);
  }else if(err.message==='pending'){
    message('No logramos verificar que el registro se guardara. Evita repetir el envío por ahora; el equipo JET debe revisar la conexión con Google.',true);
  }else{
    message('La aplicación de Google no respondió correctamente. No es necesario cambiar de dispositivo; el equipo JET está revisando la conexión.',true);
  }
 }finally{busy=false;submit.disabled=!validEndpoint;label.textContent='Confirmar mi inscripción';}
});
})();