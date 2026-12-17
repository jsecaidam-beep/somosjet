(() => {
  'use strict';
  const departments = ['Alta Verapaz','Baja Verapaz','Chimaltenango','Chiquimula','El Progreso','Escuintla','Guatemala','Huehuetenango','Izabal','Jalapa','Jutiapa','Petén','Quetzaltenango','Quiché','Retalhuleu','Sacatepéquez','San Marcos','Santa Rosa','Sololá','Suchitepéquez','Totonicapán','Zacapa'];
  const days = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  const hours = ['9:00 a. m. – 10:00 a. m.','5:00 p. m. – 6:00 p. m.','7:00 p. m. – 8:00 p. m.'];
  const form = document.querySelector('#register'), fields = form.elements;
  const panels = [...form.querySelectorAll('[data-step]')], next = document.querySelector('#next'), previous = document.querySelector('#previous'), feedback = document.querySelector('#feedback');
  let step = 0, busy = false, requestId = null, lockedPayload = null;
  for (const d of departments) fields.department.add(new Option(d,d));
  const option = (group,type,name,value) => {
    const label = document.createElement('label'); label.className = 'choice';
    const input = document.createElement('input'); input.type=type; input.name=name; input.value=value;
    label.append(input,document.createTextNode(value)); group.append(label);
  };
  days.forEach(d=>option(document.querySelector('#days'),'checkbox','days',d));
  hours.forEach(h=>option(document.querySelector('#hours'),'radio','hour',h));
  const selectedDays = () => [...form.querySelectorAll('[name="days"]:checked')].map(el=>el.value);
  const selectedHour = () => form.querySelector('[name="hour"]:checked')?.value || '';
  function updateDays(){const n=selectedDays().length; for(const el of form.querySelectorAll('[name="days"]'))el.disabled=n===3&&!el.checked;document.querySelector('#day-count').textContent=`${n} de 3 días seleccionados`;}
  form.querySelector('#days').addEventListener('change',updateDays);
  function showError(message){feedback.textContent=message;feedback.hidden=!message;}
  function summary(){
    const guardian = document.querySelector('#guardian-check'), minor = Number(fields.age.value)<18;
    guardian.hidden=!minor;fields.guardian.disabled=!minor;fields.guardian.required=minor;if(!minor)fields.guardian.checked=false;
    const review = document.querySelector('#review');review.replaceChildren();
    for(const [label,value] of [['Nombre',fields.name.value],['Teléfono',fields.phone.value],['Correo',fields.email.value],['Ubicación',`${fields.municipality.value}, ${fields.department.value}`],['Edad',fields.age.value],['Días',selectedDays().join(', ')],['Horario',selectedHour()]]){
      const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;review.append(dt,dd);
    }
  }
  function showStep(s, focus=true){step=s;panels.forEach((p,i)=>p.hidden=i!==s);document.querySelector('#step-label').textContent=`PASO ${s+1} DE 4`;[...document.querySelectorAll('.progress i')].forEach((p,i)=>p.classList.toggle('active',i<=s));previous.hidden=s===0||!!lockedPayload;next.innerHTML=s===3?'Inscribirme <span aria-hidden="true">↗</span>':'Continuar <span aria-hidden="true">↗</span>';showError('');if(s===3)summary();if(focus)panels[s].querySelector('h2').focus({preventScroll:true});}
  function validate(){
    if(step===0){for(const name of ['name','phone','age','email','department','municipality']){const field=fields[name];if(typeof field.value==='string')field.value=field.value.trim();if(!field.checkValidity()){field.reportValidity();return false;}}if(!/^[+\d][\d\s().-]{6,29}$/.test(fields.phone.value)||fields.phone.value.replace(/\D/g,'').length<8){showError('Ingresá un número de teléfono válido.');fields.phone.focus();return false;}if(!Number.isInteger(Number(fields.age.value))){showError('Ingresá tu edad en años cumplidos.');return false;}}
    if(step===1&&selectedDays().length!==3){showError('Elegí tres días para continuar.');return false;}
    if(step===2&&!selectedHour()){showError('Seleccioná un horario para continuar.');return false;}
    if(step===3&&(!fields.consent.checked||(!fields.guardian.disabled&&!fields.guardian.checked))){showError('Confirmá el consentimiento correspondiente para continuar.');return false;}
    return true;
  }
  function endpoint(){try{const u=new URL(window.JET_REGISTRATION_ENDPOINT);if(u.protocol==='https:'&&u.hostname==='script.google.com'&&/^\/macros\/s\/[^/]+\/exec$/.test(u.pathname))return u; }catch{}return null;}
  function uuid(){return crypto.randomUUID();}
  function receipt(url,id){return new Promise((resolve,reject)=>{
    const cb='jet_'+uuid().replaceAll('-','');const script=document.createElement('script');const timer=setTimeout(()=>finish(new Error('timeout')),6000);
    function finish(error,value){clearTimeout(timer);delete window[cb];script.remove();error?reject(error):resolve(value);}
    window[cb]=value=>finish(null,value);script.onerror=()=>finish(new Error('network'));
    const q=new URL(url);q.searchParams.set('action','status');q.searchParams.set('requestId',id);q.searchParams.set('callback',cb);q.searchParams.set('_',String(Date.now()));script.src=q.href;script.referrerPolicy='no-referrer';document.head.append(script);
  });}
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function confirm(url,id){for(let i=0;i<9;i++){try{const r=await receipt(url,id);if(r?.protocol==='soy-juventud-v1'&&r.requestId===id){if(r.result==='success')return r;if(r.result==='error')throw Object.assign(new Error('server'),{publicMessage:r.message});}}catch(error){if(error.publicMessage)throw error;}await sleep(1100);}throw new Error('timeout');}
  async function send(){const url=endpoint();if(!url){showError('Las inscripciones aún no están habilitadas. Volvé pronto.');return;}
    if(!lockedPayload){requestId=uuid();lockedPayload=new URLSearchParams({requestId,name:fields.name.value,phone:fields.phone.value,age:fields.age.value,email:fields.email.value,department:fields.department.value,municipality:fields.municipality.value,days:JSON.stringify(selectedDays()),hour:selectedHour(),consent:'yes',guardian:fields.guardian.checked?'yes':'no',website:fields.website.value});}
    busy=true;next.disabled=true;next.textContent='Guardando tu inscripción…';previous.hidden=true;showError('');
    try{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
      try{await fetch(url,{method:'POST',mode:'no-cors',credentials:'omit',body:lockedPayload,signal:controller.signal});}catch{}finally{clearTimeout(timer);}
      const result=await confirm(url,requestId);form.hidden=true;document.querySelector('.paper-top').hidden=true;document.querySelector('.progress').hidden=true;const done=document.querySelector('#done');done.hidden=false;document.querySelector('#done-copy').textContent=result.emailStatus==='sent'?'Te enviamos una confirmación por correo. Pronto recibirás más detalles sobre los encuentros.':'Tu inscripción fue guardada. JET te enviará la confirmación y los detalles por correo.';done.focus();
    }catch(error){showError(error.publicMessage||'No pudimos verificar el guardado. Reintentá para consultar la misma inscripción sin duplicarla.');next.textContent='Reintentar inscripción';if(error.publicMessage){lockedPayload=null;requestId=null;previous.hidden=false;}}finally{busy=false;next.disabled=false;}
  }
  previous.addEventListener('click',()=>{if(!busy&&!lockedPayload&&step>0)showStep(step-1);});
  form.addEventListener('submit',event=>{event.preventDefault();if(busy)return;if(lockedPayload){send();return;}if(!validate())return;if(step<3)showStep(step+1);else send();});
  showStep(0,false);
})();
