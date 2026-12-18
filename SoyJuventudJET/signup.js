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
const endpointValue = String(window.SOY_JET_ENDPOINT || '').trim();
let endpoint = null;
try { endpoint = endpointValue ? new URL(endpointValue) : null; } catch (_) { /* Invalid configuration. */ }
const validEndpoint = !!endpoint && endpoint.protocol === 'https:' &&
  endpoint.hostname === 'script.google.com' &&
  /^\/(?:macros\/s|a\/macros\/[a-z0-9.-]+\/s)\/[A-Za-z0-9_-]+\/exec$/.test(endpoint.pathname);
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
  timer=setTimeout(()=>finish(new Error('timeout')),timeout);
  script.src=url.href;document.head.appendChild(script);
 });
}
async function checkAvailability(){
 try {
  const response = await jsonp({action:'ready'},10000);
  if(response.protocol !== 'soyjet-v1' || response.result !== 'ready') throw new Error('unavailable');
  availability.textContent = 'INSCRIPCIONES ABIERTAS';
  submit.disabled = false;
  label.textContent = 'Confirmar mi inscripción';
  status.textContent = 'Al finalizar recibirás un correo de confirmación si Google permite enviarlo.';
 } catch (_) {
  availability.textContent = 'INSCRIPCIONES PRÓXIMAMENTE';
  status.textContent = 'No pudimos conectar con el registro. Intenta recargar la página más tarde.';
 }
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
  if(res.result==='error')throw new Error('rejected');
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
  await fetch(endpoint.href,{method:'POST',body:new URLSearchParams(payload),mode:'no-cors',redirect:'follow',referrerPolicy:'no-referrer'});
  const result = await receipt(id);
  if(successMessage && result.emailSent === false){
    successMessage.textContent = 'Tu inscripción quedó guardada. El correo automático todavía no pudo enviarse; el equipo JET puede revisar el estado y contactarte. Para consultas: javi@somosjet.me.';
  }
  form.hidden=true;success.hidden=false;success.focus({preventScroll:true});
  success.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
 }catch(err){
  message(err.message==='pending'?'Aún no pudimos verificar tu registro. Comprueba tu conexión y vuelve a intentar sin cambiar los datos.':'No pudimos confirmar el registro. Revisa tu conexión e inténtalo otra vez.',true);
 }finally{busy=false;submit.disabled=false;label.textContent='Confirmar mi inscripción';}
});
})();