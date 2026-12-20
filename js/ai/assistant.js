import {Engine} from './engine.js';
const $=id=>document.getElementById(id);
const messages=$('chat-messages'),form=$('chat-form'),input=$('user-input'),send=$('send-button'),clear=$('clear-chat');
let engine,resources,active=null,note=null,shown=new Set();
function scroll(){messages.scrollTop=messages.scrollHeight;}
function say(text,role='assistant'){const el=document.createElement('div');el.className='mp-message mp-'+role;el.textContent=text;messages.append(el);scroll();}
function retire(){if(active){for(const b of active.querySelectorAll('button'))b.disabled=true;active=null;}}
function help(ids){
 for(const id of ids||[])if(resources[id]?.phone)shown.add(id);
 if(!shown.size)return;
 if(!note){note=document.createElement('p');note.className='mp-help-note';messages.append(note);}
 note.replaceChildren();const intro=document.createElement('span');intro.textContent='Apoyo disponible en España: ';note.append(intro);
 ['suicide_support','emergency'].filter(id=>shown.has(id)).forEach((id,i)=>{if(i)note.append(document.createTextNode(' · '));const a=document.createElement('span');a.textContent=(id==='suicide_support'?'Apoyo ':'Emergencias ')+resources[id].phone;note.append(a);});scroll();
}
function render(result){
 retire();for(const m of result.messages||[])say(m);
 if(result.resources?.length)help(result.resources);
 if(result.actions?.length){
  const row=document.createElement('div');row.className='mp-actions';
  for(const a of result.actions){const b=document.createElement('button');b.type='button';b.textContent=a.label;b.addEventListener('click',()=>{if(b.disabled)return;retire();try{render(engine.act(a.id));}catch(e){console.error(e);say('No he podido completar ese paso. Puedes seguir escribiendo.');}});row.append(b);}
  messages.append(row);active=row;scroll();
 }
 if(result.navigate)location.href=result.navigate;
}
function submit(value){
 if(!engine)return;const text=String(value).trim().slice(0,2000);if(!text)return;
 retire();say(text,'user');input.value='';input.style.height='';
 try{render(engine.handle(text));}catch(e){console.error(e);say('No he podido interpretar este mensaje. Puedes volver a escribirlo o elegir otra actividad.');}
}
form.addEventListener('submit',e=>{e.preventDefault();submit(input.value);});
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit(input.value);}});
input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';});
for(const chip of document.querySelectorAll('[data-message]'))chip.addEventListener('click',()=>submit(chip.dataset.message));
clear?.addEventListener('click',()=>{if(!engine)return;retire();messages.replaceChildren();shown.clear();note=null;input.value='';input.style.height='';render(engine.reset());});
async function load(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw new Error(path+': HTTP '+r.status);return r.json();}
async function init(){
 send.disabled=true;
 try{
  const [intents,data,res,profiles,guides]=await Promise.all(['intents','dbt','resources','conversation','dbt-dialogue'].map(n=>load('../data/'+n+'.json')));
  engine=new Engine(intents,data,profiles,guides);resources=res;send.disabled=false;
  // Conserva cualquier mensaje de bienvenida que ya tenga la página.
  if(!messages.children?.length)render(engine.start());
 }catch(e){console.error(e);say('No se pudo cargar MindPause. Comprueba que se instaló la actualización y abre la web desde el servidor local.');}
}
init();
