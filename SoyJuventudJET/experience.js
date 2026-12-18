/* Soy Juventud JET — scroll choreography + accessible registration steps */
(() => {
'use strict';
document.documentElement.classList.add('js-enabled');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const progress = document.getElementById('reading-progress');
let raf = 0;
function updateProgress(){
  raf = 0;
  const max = Math.max(1,document.documentElement.scrollHeight-innerHeight);
  if(progress)progress.style.width = (Math.min(1,Math.max(0,scrollY/max))*100).toFixed(2)+'%';
}
window.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(updateProgress);},{passive:true});
window.addEventListener('resize',updateProgress,{passive:true});
updateProgress();
const revealEls = [...document.querySelectorAll('[data-reveal]')];
if (!('IntersectionObserver' in window) || reduced) {
  revealEls.forEach(el=>el.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}});
  },{threshold:.12,rootMargin:'0px 0px -35px 0px'});
  revealEls.forEach(el=>observer.observe(el));
}
const numbers = [...document.querySelectorAll('[data-count]')];
function animateNumber(el){
  const end = Number(el.dataset.count)||0;
  if(reduced){el.textContent=String(end).padStart(2,'0');return;}
  const start=performance.now();
  function tick(now){
    const t=Math.min(1,(now-start)/1100);
    const ease=1-Math.pow(1-t,3);
    el.textContent=String(Math.round(end*ease)).padStart(2,'0');
    if(t<1)requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
if('IntersectionObserver' in window && !reduced){
  const numberObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){animateNumber(entry.target);numberObserver.unobserve(entry.target);}});
  },{threshold:.5});
  numbers.forEach(el=>numberObserver.observe(el));
}else numbers.forEach(animateNumber);
const form=document.getElementById('jet-program-form');
if(!form)return;
const steps=[...form.querySelectorAll('.wizard-step')];
const stepLabel=document.getElementById('step-label');
const stepName=document.getElementById('step-name');
const fill=document.getElementById('form-progress-fill');
const dayChecks=[...form.querySelectorAll('input[name="dayChoice"]')];
const dayCounter=document.getElementById('day-counter');
const daysValue=document.getElementById('days-value');
const recap=document.getElementById('form-recap');
const stepNames=['TUS DATOS','TUS DÍAS','TU HORARIO'];
let current=1;
function chosenDays(){return dayChecks.filter(x=>x.checked).map(x=>x.value);}
function updateDays(){
 const chosen=chosenDays();
 daysValue.value=chosen.join('|');
 dayCounter.classList.remove('error');
 dayCounter.innerHTML='<strong>'+chosen.length+' / 3</strong> días seleccionados';
}
dayChecks.forEach(input=>input.addEventListener('change',()=>{
 if(chosenDays().length>3){
   input.checked=false;
   dayCounter.classList.add('error');
   dayCounter.innerHTML='<strong>3 / 3</strong> Elige solo tres días.';
   return;
 }
 updateDays();
}));
function validateFirst(){
 const inputs=[...steps[0].querySelectorAll('input[required],select[required]')];
 for(const input of inputs){
   if(!input.checkValidity()){input.reportValidity();return false;}
 }
 return true;
}
function validateDays(){
 if(chosenDays().length===3){updateDays();return true;}
 dayCounter.classList.add('error');
 dayCounter.innerHTML='<strong>'+chosenDays().length+' / 3</strong> Selecciona exactamente tres días para continuar.';
 dayChecks[0].focus();
 return false;
}
function updateRecap(){
 const name=form.querySelector('#fullName').value.trim().split(/\s+/)[0]||'Participante';
 const days=chosenDays().join(', ');
 recap.replaceChildren();
 const strong=document.createElement('strong');
 strong.textContent='TU DISPONIBILIDAD: ';
 recap.append(strong,document.createTextNode(name+' · '+days));
}
function goToStep(next){
 if(next<1||next>3)return;
 current=next;
 const signupShell=document.querySelector('.signup-editorial');
 if(signupShell)signupShell.dataset.currentStep=String(next);
 steps.forEach(s=>{s.hidden=Number(s.dataset.step)!==next;});
 stepLabel.textContent='PASO '+String(next).padStart(2,'0')+' / 03';
 stepName.textContent=stepNames[next-1];
 fill.style.width=(next/3*100)+'%';
 if(next===3)updateRecap();
 const heading=steps[next-1].querySelector('h3');
 if(heading)heading.focus({preventScroll:true});
 if(window.innerWidth<800)document.querySelector('.form-panel').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});
}
form.querySelectorAll('[data-next]').forEach(button=>button.addEventListener('click',()=>{
 const next=Number(button.dataset.next);
 if(current===1&&!validateFirst())return;
 if(current===2&&!validateDays())return;
 goToStep(next);
}));
form.querySelectorAll('[data-back]').forEach(button=>button.addEventListener('click',()=>goToStep(Number(button.dataset.back))));
form.addEventListener('submit',event=>{
 if(current!==3 || !validateFirst() || !validateDays()){
   event.preventDefault();event.stopImmediatePropagation();
   if(current===3&&!validateFirst())goToStep(1);
   else if(current===3&&!validateDays())goToStep(2);
 }
},true);
updateDays();
goToStep(1);

/* Motion system: SVG line drawings, scroll-linked typography and editorial rails.
   Use transforms only, throttle scroll with rAF, respect reduced motion. */
const railLinks=[...document.querySelectorAll('.rail-link')];
const railSections=railLinks.map(link=>document.querySelector(link.getAttribute('href')));
function updateRail(){
  const cutoff=window.scrollY+window.innerHeight*.4;
  let active=0;
  railSections.forEach((section,i)=>{if(section&&section.offsetTop<=cutoff)active=i;});
  railLinks.forEach((link,i)=>{
    const on=i===active;
    link.classList.toggle('is-current',on);
    if(on)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
const strokeSvgs=[...document.querySelectorAll('.statement-doodle,.interlude-doodle,.chapter-line')];
if(reduced||!('IntersectionObserver' in window)){
  strokeSvgs.forEach(svg=>svg.classList.add('is-drawn'));
}else{
  const strokeObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('is-drawn');
        strokeObserver.unobserve(entry.target);
      }
    });
  },{threshold:.16,rootMargin:'0px 0px -20px 0px'});
  strokeSvgs.forEach(svg=>strokeObserver.observe(svg));
}
const sessionTrack=document.querySelector('.session-track');
if(sessionTrack){
  if(reduced||!('IntersectionObserver' in window))sessionTrack.classList.add('is-live');
  else{
    const sessionObserver=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        sessionTrack.classList.add('is-live');
        sessionObserver.disconnect();
      }
    },{threshold:.25});
    sessionObserver.observe(sessionTrack);
  }
}
const heroArt=document.getElementById('hero-art');
const canParallax=!reduced&&window.matchMedia('(min-width: 800px)').matches;
let kineticRAF=0;
function kineticFrame(){
  kineticRAF=0;
  updateRail();
  if(!heroArt||!canParallax)return;
  const y=Math.max(0,Math.min(window.scrollY,1200));
  heroArt.style.setProperty('--hero-soy',(-y*.11).toFixed(1)+'px');
  heroArt.style.setProperty('--hero-juventud',(-y*.065).toFixed(1)+'px');
  heroArt.style.setProperty('--hero-jet',(-y*.025).toFixed(1)+'px');
}
function scheduleKinetic(){if(!kineticRAF)kineticRAF=requestAnimationFrame(kineticFrame);}
window.addEventListener('scroll',scheduleKinetic,{passive:true});
window.addEventListener('resize',scheduleKinetic,{passive:true});
scheduleKinetic();
/* Subtle tilt only for fine pointers: not a functional control. */
if(!reduced&&window.matchMedia('(hover: hover) and (pointer: fine)').matches){
  document.querySelectorAll('.chapter,.method-card').forEach(card=>{
    let tiltRAF=0;
    card.addEventListener('pointermove',event=>{
      if(tiltRAF)return;
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      tiltRAF=requestAnimationFrame(()=>{
        card.style.setProperty('--tilt-x',(-y*5).toFixed(2)+'deg');
        card.style.setProperty('--tilt-y',(x*5).toFixed(2)+'deg');
        tiltRAF=0;
      });
    },{passive:true});
    card.addEventListener('pointerleave',()=>{
      card.style.setProperty('--tilt-x','0deg');
      card.style.setProperty('--tilt-y','0deg');
    },{passive:true});
  });
}
})();