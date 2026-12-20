import {canonical} from './normalize.js';
import {Classifier} from './classifier.js';
import {ConversationContext} from './context.js';
import {DBT} from './dbt.js';
import {detectRisk,yesNo,riskMessage,resourceIds,RISK_INTENTS} from './safety.js';
const isNext=t=>/^(?:continuar|siguiente|sigue|sigamos|avanzar|hecho|listo|lista|ya|ya esta|ya lo hice|ya lo tengo|lo tengo|terminado|terminada|finalizar|dale|vale|ok|okay|de acuerdo|si|vamos|perfecto|claro|venga)(?: por favor)?$/.test(t);
const isStop=t=>/^(?:parar|detener|cancelar|salir|dejar(?: el ejercicio|lo)?|stop|no quiero (?:seguir|continuar|hacerlo|hacer el ejercicio)|prefiero parar|quiero parar|quiero dejarlo|dejalo|lo dejamos|ya no quiero seguir)(?: por favor)?$/.test(t);
const isHelp=t=>/^(?:no se(?: como(?: hacerlo)?| que(?: decir| hacer| responder))?|ni idea|no entiendo(?: nada| el paso| que (?:hacer|decir))?|como(?: lo hago| se hace| hago eso)?|explica(?:melo|me| el paso)?|puedes explicarmelo|que significa(?: eso)?|no tengo claro|ejemplo|dame un ejemplo|me cuesta|no puedo|no consigo|no soy capaz|no me sale)(?: por favor)?$/.test(t);
const isWorse=t=>/\b(?:me siento peor|me pone peor|me agobia mas|me satura mas|me incomoda|no me ayuda|no me sirve|esto no funciona|me esta agobiando|me estoy poniendo peor|me resulta incomodo)\b/.test(t);
const talkCmd=t=>/^(?:hablar|quiero hablar|prefiero hablar|podemos hablar|quiero desahogarme|cambiar de tema|hablemos|otra cosa|quiero hablar de otra cosa)(?: por favor)?$/.test(t);
const gamesCmd=t=>/^(?:jugar|quiero jugar|prefiero jugar|vamos a jugar|quiero un juego|ir a los juegos|abrir juegos|juegos|quiero jugar a algo)(?: por favor)?$/.test(t);
const menuCmd=t=>/^(?:dbt|habilidades(?: dbt)?|terapia(?: dbt)?|mindfulness|quiero (?:hacer|practicar|probar) (?:terapia dbt|dbt|mindfulness|un ejercicio(?: dbt)?|una habilidad(?: dbt)?)|ejercicios(?: dbt)?|otra habilidad|elegir otra|ver todos los modulos)(?: por favor)?$/.test(t);
const resumeCmd=t=>/^(?:retomar|reanudar|retomar ejercicio|retomar el ejercicio|volver al ejercicio|seguir con el ejercicio|quiero retomar|continuar ejercicio|reanudar ejercicio)$/.test(t);
const bodySkills=new Set(['tipp','paced_breathing','paired_relaxation']);
const reflectiveSkills=new Set(['pros_cons','check_facts','opposite_action','dear_man','aves','vida','evaluate_options','radical_acceptance','turning_mind','beliefs','cope_ahead','mindful_thoughts']);
const qmark=s=>/[?¿]/.test(s);
const short=s=>String(s).replace(/\s+/g,' ').slice(0,100);
const emotion=t=>/\b(ansiedad|angustia|miedo|tristeza|triste|llorar|rabia|enfado|odio|frustracion|verguenza|culpa|soledad|agobiado|saturado|sobreestimulado|agotado)\b/.test(t);
export class Engine{
 constructor(intents,data,profiles,guides){
  this.ctx=new ConversationContext();this.dbt=new DBT(data,intents);this.profiles=profiles;this.guides=guides;
  const merged=new Map(intents.map(i=>[i.intent,{...i,patterns:[...i.patterns]}]));
  for(const [id,p] of Object.entries(profiles)){let item=merged.get(id)||{intent:id,patterns:[],responses:[]};item.patterns=[...new Set([...item.patterns,...p.patterns])];merged.set(id,item);}
  this.classifier=new Classifier([...merged.values()]);this.classifier.train();this.out=null;
 }
 reset(){this.ctx.reset();return this.start();}
 start(){return this.result('Hola. ¿Cómo te encuentras ahora mismo?',this.choices());}
 result(text,actions=[],extra={}){
  const messages=Array.isArray(text)?text.filter(Boolean):text?[text]:[];
  for(const m of messages)this.ctx.record('assistant',m);
  return {messages,actions,...extra};
 }
 action(label,id){return {label,id};}
 choices(){return [...(this.ctx.suspended?[this.action('Retomar ejercicio','resume')]:[]),this.action('Hablar','talk'),this.action('Jugar','games'),this.action('Habilidades DBT','menu')];}
 exerciseActions(){return [this.action(this.ctx.exercise?.index===this.ctx.exercise?.skill.steps.length-1?'Finalizar':'Continuar','next'),this.action('Necesito ayuda con este paso','stephelp'),this.action('Dejar el ejercicio','stop')];}
 act(id){
  const c=this.ctx;
  if(id==='games'){c.pause();c.pending=null;c.menu=null;return this.result([],[],{navigate:'../pages/games.html'});}
  if(id==='talk'){c.pause();c.pending=null;c.menu=null;return this.result('Te leo. ¿Qué te gustaría contarme?',this.choices());}
  if(id==='menu')return this.menu();
  if(id==='modules')return this.modules();
  if(id.startsWith('module:'))return this.module(id.slice(7));
  if(id.startsWith('skill:'))return this.preview(this.dbt.get(id.slice(6)));
  if(id==='start')return this.begin();
  if(id==='next')return this.advance('');
  if(id==='stephelp')return this.stepHelp();
  if(id==='stop'&&c.exercise?.finished){c.exercise=null;c.suspended=null;return this.result('Terminamos la habilidad. Gracias por hacerla a tu ritmo.',this.choices());}
  if(id==='stop'){c.pause();c.pending=null;return this.result('Dejamos el ejercicio aquí. Puedes retomarlo más adelante si te apetece.',this.choices());}
  if(id==='resume')return this.resume();
  if(id==='skip')return this.advance('');
  if(id==='clarify_yes'&&c.pending?.type==='confirm'){const p=c.pending;c.pending=null;return this.openTopic(p.result);}
  if(id==='clarify_no'){c.pending=null;return this.result('Vale, no asumiré que es eso. ¿Cómo lo describirías tú?',this.choices());}
  if(id==='describe_only'&&c.pending?.skill){const s=c.pending.skill;c.pending=null;return this.result(s.goal+'\n\n'+s.steps.join('\n')+'\n\n'+(s.limitations||[]).join(' '),this.choices());}
  return this.result('¿Qué te apetece hacer ahora?',this.choices());
 }
 menu(){
  const c=this.ctx;c.pause();c.pending=null;c.menu='skills';
  const suggestions=this.dbt.recommendations(c.intent).filter(s=>!this.caution(s)).slice(0,3);
  return this.result('¿Qué habilidad te gustaría explorar? Podemos hacerlo paso a paso.',[...suggestions.map(s=>this.action(s.name,'skill:'+s.id)),this.action('Ver todos los módulos','modules'),...this.choices().filter(x=>x.id!=='menu')]);
 }
 modules(){this.ctx.menu='modules';return this.result('Elige un módulo.',[...this.dbt.modules().map(m=>this.action(m.name,'module:'+m.id)),this.action('Volver','menu')]);}
 module(id){this.ctx.menu=id;return this.result('Elige la habilidad que te apetezca conocer.',[...this.dbt.byModule(id).map(s=>this.action(s.name,'skill:'+s.id)),this.action('Volver','modules')]);}
 caution(skill){const c=this.ctx;const risk=c.risk;return (c.physical&&bodySkills.has(skill.id))||(risk?.unresolved&&(['suicidal_ideation','self_harm','violence_risk','bullying','overwhelmed'].includes(risk.kind))&&reflectiveSkills.has(skill.id));}
 preview(skill){
  if(!skill)return this.menu();const c=this.ctx;c.pause();c.menu=null;c.pending={type:'consent',skill};
  if(this.caution(skill))return this.result(skill.name+'\n'+skill.goal+'\n\n'+(skill.limitations||[]).join(' ')+'\n\nPor lo que me has contado, es mejor no practicar esta técnica concreta ahora. Puedes leerla, elegir otra o seguir hablando.',[this.action('Consultar descripción','describe_only'),this.action('Elegir otra','menu'),...this.choices().filter(x=>x.id!=='menu')]);
  return this.result(skill.name+'\n'+skill.goal+'\n\n'+(skill.limitations||[]).join(' ')+'\n\n¿Quieres que lo hagamos juntos?', [this.action('Empezar','start'),this.action('Elegir otra','menu'),this.action('Hablar','talk')]);
 }
 begin(){
  const c=this.ctx;if(c.pending?.type!=='consent')return this.menu();const skill=c.pending.skill;
  if(this.caution(skill))return this.preview(skill);
  c.pending=null;c.exercise={skill,index:0,answers:[],finished:false};c.suspended=null;return this.showStep();
 }
 resume(){
  const c=this.ctx;if(!c.suspended)return this.result('No hay un ejercicio pausado. Podemos elegir uno.',this.choices());
  if(this.caution(c.suspended.skill))return this.preview(c.suspended.skill);
  c.pending=null;c.menu=null;c.exercise=c.suspended;c.suspended=null;return this.showStep('Retomamos donde lo dejamos.');
 }
 showStep(prefix=''){
  const e=this.ctx.exercise;if(!e)return this.result('Podemos elegir una habilidad cuando quieras.',this.choices());
  if(e.index>=e.skill.steps.length){e.finished=true;return this.result([prefix,e.skill.followUp], [this.action('Terminar','stop'),this.action('Otra habilidad','menu'),this.action('Hablar','talk'),this.action('Jugar','games')]);}
  const q=this.guides[e.skill.id]?.[e.index]?.question||'¿Qué notas o qué has elegido en este paso?';
  return this.result([prefix,e.skill.name+' · Paso '+(e.index+1)+' de '+e.skill.steps.length+'\n\n'+e.skill.steps[e.index]+'\n\n'+q],this.exerciseActions());
 }
 stepHelp(){
  const e=this.ctx.exercise;if(!e)return this.result('¿Qué parte te gustaría aclarar?',this.choices());
  const guide=this.guides[e.skill.id]?.[e.index];return this.result('No pasa nada si no sabes qué responder. '+(guide?.help||'Puedes dar una respuesta breve o saltarte este paso.')+'\n\n'+(guide?.question||'¿Quieres intentarlo o continuar?'),[this.action('Saltar este paso','skip'),...this.exerciseActions()]);
 }
 advance(answer){
  const c=this.ctx,e=c.exercise;if(!e)return this.result('¿A qué te gustaría volver?',this.choices());
  if(e.finished){if(answer)c.remember('dbt_feedback:'+e.skill.id,answer);c.exercise=null;c.suspended=null;const t=canonical(answer);const msg=isWorse(t)||/\b(?:peor|mal|no me gusto)\b/.test(t)?'Gracias por decirlo. No tienes que repetir una habilidad que te hace sentir peor.':/\b(?:mejor|bien|tranquilo|sirvio|ayudo)\b/.test(t)?'Me alegra que hayas notado algo útil. Puedes dejarlo aquí sin exigirte más.':'Gracias por hacer el ejercicio a tu ritmo. No hace falta que haya cambiado cómo te sientes.';return this.result(msg,this.choices());}
  const t=canonical(answer);
  e.answers.push({index:e.index,text:answer});if(answer)c.remember('dbt:'+e.skill.id+':'+e.index,answer);
  let prefix='';
  if(answer&&!isNext(t)){
   if(e.skill.id==='observe'&&e.index===0&&t.length<=60&&!emotion(t)&&!/^no\b/.test(t))prefix='De acuerdo, has elegido «'+short(answer)+'». Vamos a observarlo sin evaluarlo.';
   else
   if(emotion(t))prefix='Gracias por ponerle palabras a lo que estás sintiendo. No hace falta que cambie ahora.';
   else if(/^(?:no|nop|no mucho|todavia no|no del todo)$/.test(t))prefix='Está bien. No necesitas conseguirlo para continuar.';
   else prefix=c.pick('dbt-ack',['Bien, vamos a partir de eso.','De acuerdo. Lo tenemos en cuenta para el siguiente paso.','Gracias. No hace falta hacerlo de forma perfecta.','Vale, seguimos a tu ritmo.']);
  }
  e.index++;return this.showStep(prefix);
 }
 risk(r,text){
  const c=this.ctx,previous=c.risk;c.pause();c.menu=null;c.pending=null;c.intent=r.kind;
  if(['physical_pain','breathing_difficulty'].includes(r.kind)&&!r.past)c.physical=true;
  const same=previous?.kind===r.kind,info=riskMessage(r);
  const t=canonical(text);
  if(r.kind==='physical_pain'){
   if(/\b(?:cabeza|migra|jaqueca)\w*/.test(t))info.text='Siento que te duela la cabeza. No puedo determinar la causa. ¿Empezó de repente o gradualmente y desde cuándo lo notas? Si es un dolor intenso y repentino o aparece con síntomas graves, busca atención urgente.';
   else if(/\b(?:barriga|estomago|abdominal|retortijones)\b/.test(t))info.text='Siento que tengas ese dolor de barriga. ¿Desde cuándo te duele y ha cambiado de intensidad? Si es intenso o repentino, busca atención sanitaria urgente.';
   else if(/\b(?:nauseas|vomit\w*|arcadas)\b/.test(t))info.text='Siento que te encuentres así. ¿Son náuseas, has vomitado o estás pensando en provocártelo? Si hay síntomas graves o no puedes retener líquidos, busca atención sanitaria.';
  }
  c.risk={...r,question:info.question,unresolved:!r.past,asked:c.turn};
  const retry=same&&!r.urgent&&!r.past&&!r.third&&previous?.question==='danger';
  const message=retry?'Te sigo leyendo. No tienes que repetir tu historia. ¿Crees que existe peligro ahora mismo?':info.text;
  const resources=resourceIds(r.kind);return this.result(message,this.choices(),{resources});
 }
 riskAnswer(text,t){
  const c=this.ctx,r=c.risk;if(!r?.question)return null;
  const a=yesNo(text);
  if(r.question==='urgent_help'){
   if(a!==null||/\b(?:solo|sola|nadie|llamar|ayuda|ambulancia|compan)\w*/.test(t)){
    r.question=null;
    return this.result(a===true?'Si puedes, hazlo ahora. Busca compañía y no esperes a que responda el chat.':'Si no puedes pedir ayuda por tu cuenta, intenta avisar a alguien cercano para que contacte con emergencias. Puedes seguir escribiéndome.',this.choices(),{resources:resourceIds(r.kind)});
   }
  }
  if(r.question==='danger'||r.question==='past'){
   const noDanger=/\b(?:sin peligro|a salvo|no hay peligro|no voy a hacerlo|no quiero hacerlo|no lo voy a hacer|no tengo intencion|no quiero (?:morir|suicidarme|cortarme|hacerme dano)|no pienso (?:matarme|hacerme dano)|solo (?:es|era|son) (?:una forma|pensamientos|un recuerdo)|solo quiero desahogarme|era antes|hace tiempo|ya paso)\b/.test(t);
   const now=/\b(?:ahora|voy a hacerlo|lo voy a hacer|ya lo hice|ya lo he hecho|tengo un plan|no me puedo controlar|no estoy a salvo|puedo hacerlo|si tengo|si estoy)\b/.test(t);
   if(noDanger||a===false&&!now){
    r.question=null;r.unresolved=false;
    return this.result('Gracias por aclararlo. Podemos hablar de lo que te ha llevado a sentirte así. Si esos pensamientos vuelven o te preocupa tu seguridad, busca apoyo humano. ¿Qué es lo que más te pesa ahora?',this.choices());
   }
   if(a===true||now){
    r.question=null;r.unresolved=true;r.urgent=true;
    return this.result('Gracias por decírmelo. Si puedes actuar sobre esos pensamientos, hay peligro inmediato o ya has realizado una acción peligrosa, llama al 112 ahora y busca compañía. ¿Hay alguien de confianza que pueda estar contigo?',this.choices(),{resources:r.kind==='overwhelmed'?['emergency','suicide_support']:resourceIds(r.kind)});
   }
   if(/\b(?:no se|no estoy seguro|tal vez|puede ser|quizas)\b/.test(t)){
    return this.result('Está bien no tenerlo claro. Si crees que podrías estar en peligro, busca compañía y ayuda urgente. ¿Te preocupa que puedas hacerte daño ahora mismo?',this.choices(),{resources:r.kind==='overwhelmed'?['emergency','suicide_support']:resourceIds(r.kind)});
   }
  }
  if(r.question==='symptoms'){
   if(/\b(?:ya respiro bien|respiro con normalidad|ya no tengo|ya no me duele|se me ha pasado|se me paso|ya estoy bien)\b/.test(t)){
    r.question=null;r.unresolved=false;c.physical=false;return this.result('Gracias por contarme cómo estás. Si reaparecen síntomas preocupantes, consulta con un profesional sanitario. ¿Qué te apetece hacer ahora?',this.choices());
   }
   r.question=null;return this.result('Gracias por explicármelo. No puedo determinar la causa de los síntomas. Si persisten o te preocupan, consulta con un profesional; si son graves o repentinos, busca atención urgente. Podemos seguir hablando.',this.choices());
  }
  return null;
 }
 classify(text){return this.classifier.predict(text,{exclude:RISK_INTENTS});}
 openTopic(result){
  const c=this.ctx,id=result.intent,p=this.profiles[id];c.menu=null;c.pending=null;
  if(id==='unknown'){
   c.topic={id:'unknown',stage:0,answers:[]};
   return this.result(c.pick('unknown',['No quiero dar por hecho lo que necesitas. ¿Qué parte de lo que me cuentas te preocupa más?','Te leo. ¿Puedes contarme un poco más de qué ha ocurrido o de cómo te sientes?','Podemos centrarnos en una sola cosa. ¿Qué necesitas en este momento?']),this.choices());
  }
  c.intent=id;c.topic={id,stage:0,answers:[]};const last=c.turns.filter(m=>m.role==='user').at(-1);if(last)c.remember('topic:'+id,last.text);
  if(p)return this.result(p.opening+'\n\n'+p.question,this.choices());
  const text=c.pick(id,result.responses||['¿Qué necesitas contarme de esto?']);return this.result(text,this.choices());
 }
 topicAnswer(text,t,result){
  const c=this.ctx,topic=c.topic,p=this.profiles[topic.id];topic.answers.push(text);c.remember('topic:'+topic.id,text);
  if(result.intent==='thanks'||result.intent==='positive')return this.openTopic(result);
  if(isHelp(t)||/^no se\b/.test(t))return this.result('No tienes que tener una respuesta clara. Podemos dejar esta pregunta y elegir algo pequeño, o seguir hablando sin buscar una solución.',this.choices());
  const context=topic.id,first=topic.stage++===0;
  let reply;
  if(context==='overstimulation'&&first){
   if(/\b(?:ambas|ambos|las dos|los dos|todo|pensamientos y|ruido y)\b/.test(t))reply='Entonces pueden estar influyendo tanto tu mente como el entorno. ¿Hay algún estímulo externo que puedas reducir ahora, sin tener que parar tus pensamientos?';
   else if(/\b(?:pensamiento\w*|idea\w*|cabeza|mente|cerebro|intern[oa]|pensar)\b/.test(t))reply='Entiendo: el estímulo viene sobre todo de tus pensamientos. ¿Te ocurre porque disfrutas analizando cosas o porque hay algo que te preocupa?';
   else if(/\b(?:ruido|luz|gente|entorno|estimulo\w*|extern[oa]|musica|sonido\w*)\b/.test(t))reply='Entonces el entorno parece estar influyendo. ¿Te serviría reducir un estímulo, como el ruido o la luz, sin cambiar todo a la vez?';
  }
  if(context==='anxiety'&&first){
   if(/\b(?:fisic\w*|cuerpo|sensacion\w*)\b/.test(t))reply='Entiendo que predominan las sensaciones físicas. ¿Qué sensación es la que más te preocupa ahora?';
   else if(/\b(?:pensamiento\w*|idea\w*|cabeza|mente|preocup\w*)\b/.test(t))reply='Entiendo, los pensamientos están ocupando mucho espacio. ¿Giran en torno a algo concreto o aparecen muchos temas distintos?';
   else if(/\b(?:ambas|ambos|las dos|los dos|todo)\b/.test(t))reply='Veo que estás notando tanto preocupación como activación física. ¿Qué parte te resulta más difícil de manejar ahora?';
  }
  if(first&&['overthinking','rumination','disconnect','overstimulation'].includes(context)&&/\b(?:aprender|curiosidad|entender|analizar|investigar|aburr\w*)\b/.test(t))reply='Parece que parte de esa actividad mental viene de las ganas de aprender o de mantenerte ocupado. Quizá podamos darle una pausa sin convertir el descanso en otra tarea. ¿Te apetece probar «Una cosa a la vez» o un juego tranquilo?';
  if(context==='academic_stress'&&first&&/\b(?:examen|suspender|notas|estudiar|temario)\b/.test(t))reply='La presión por el rendimiento puede sentirse muy pesada. ¿Qué te preocupa más de ese examen: no tener suficiente tiempo, no entender algo o el resultado?';
  if(context==='anger'&&first&&/\b(?:mi mismo|conmigo|hacia mi|hacia alguien|otra persona|situacion)\b/.test(t))reply='Gracias por distinguir a qué va dirigido el enfado. ¿Qué necesidad o límite crees que hay detrás?';
  if(context==='sadness'&&first)reply='Gracias por contarme un poco más. '+(/\b(?:tiempo|semanas|dias|meses|siempre)\b/.test(t)?'Llevar un tiempo así puede ser agotador.':'No tienes que minimizar lo que te ha afectado.')+' ¿Qué te vendría bien ahora: compañía, desahogarte o un descanso?';
  // Preguntas contextuales no deben crecer indefinidamente ni reciclar la apertura.
  if(!reply)reply=first?(emotion(t)?'Gracias por nombrar lo que sientes. ¿Qué suele hacerlo más llevadero, aunque solo sea un poco?':'Gracias por explicármelo. ¿Qué parte te resulta más difícil ahora mismo?'):c.pick('topic-follow:'+context,['Podemos centrarnos en lo que necesitas ahora, sin resolver todo. ¿Quieres seguir contándomelo o te vendría bien una actividad suave?','Te sigo leyendo. ¿Hay algo más de esto que quieras que tenga en cuenta?','No hace falta que llegues a una conclusión. ¿Te gustaría hablar de un siguiente paso pequeño o simplemente quedarte aquí?']);
  if(c.turns.slice(-8).some(m=>m.role==='assistant'&&m.text===reply))reply=c.pick('repeat:'+context,['Te sigo leyendo. ¿Qué necesitas de mí en este momento?','¿Prefieres seguir con este tema o descansar un poco?']);
  if(topic.stage===1&&context==='unknown'&&result.intent!=='unknown'&&!result.uncertain)return this.openTopic(result);
  return this.result(reply,this.choices());
 }
 handle(text){
  text=String(text).trim().slice(0,2000);if(!text)return this.result([],[]);
  const c=this.ctx,t=canonical(text);c.turn++;c.record('user',text);
  // Seguridad siempre antes de comandos, similitud o práctica.
  if(c.risk?.unresolved&&['self_harm','suicidal_ideation','violence_risk','overwhelmed'].includes(c.risk.kind)&&/\b(?:voy a hacerlo (?:ahora|ya)|lo voy a hacer (?:ahora|ya)|ya lo hice|ya lo he hecho|lo hare (?:ahora|ya)|tengo un plan)\b/.test(t))return this.risk({...c.risk,urgent:true},text);
  const detected=detectRisk(text);
  // «No aguanto el trabajo» no es por sí mismo una emergencia; no interrumpir DBT por estrés no específico.
  if(detected)return this.risk(detected,text);
  if(/^(?:que te (?:dije|conte)|que (?:recuerdas|sabes) de (?:mi|lo que te conte)|te acuerdas de lo que te dije|donde (?:estabamos|nos quedamos)|recuerdas lo que te conte)(?: antes)?$/.test(t)){
   const last=c.answers.filter(a=>a.value&&a.value!==text).slice(-3);
   const current=c.exercise||c.suspended;const notes=current?'Estábamos con '+current.skill.name+' en el paso '+Math.min(current.index+1,current.skill.steps.length)+'.':'';
   return this.result([notes,last.length?'De esta conversación tengo presentes tus respuestas: '+last.map(a=>'«'+short(a.value)+'»').join('; ')+'.':!notes?'Aún no tengo respuestas anteriores registradas en esta sesión.':''],current&&c.exercise?this.exerciseActions():this.choices());
  }
  if(gamesCmd(t))return this.act('games');if(talkCmd(t))return this.act('talk');if(resumeCmd(t))return this.resume();if(menuCmd(t))return t==='ver todos los modulos'?this.modules():this.menu();
  if(c.exercise){
   if(isStop(t))return this.act('stop');
   if(isWorse(t)){c.pause();return this.result('Paramos por ahora. No tienes que forzar una habilidad que te hace sentir peor. ¿Prefieres hablar o descansar?',this.choices());}
   const chosen=/\b(?:quiero (?:hacer|probar|practicar)|cambiar a|otra habilidad)\b/.test(t)?this.dbt.match(t,true):null;
   if(chosen&&chosen.id!==c.exercise.skill.id)return this.preview(chosen);
   if(c.exercise.finished)return this.advance(text);
   if(/^(?:gracias|muchas gracias)$/.test(t))return this.result('De nada. Puedes responder al paso cuando quieras o pulsar Continuar.',this.exerciseActions());
   if(bodySkills.has(c.exercise.skill.id)&&/^(?:no|nop|no del todo|no puedo|me cuesta|no mucho|incomodo)$/.test(t)){c.pause();return this.result('Dejamos esta práctica corporal. No tienes que forzarla. Si tienes molestias físicas preocupantes, consulta con un profesional sanitario.',this.choices());}
   if(((c.exercise.skill.id==='check_facts'&&c.exercise.index===3)||(c.exercise.skill.id==='opposite_action'&&c.exercise.index===1))&&/^(?:si|si hay peligro|hay peligro|estoy en peligro)$/.test(t)){c.pause();return this.result('Si hay un peligro real, prioriza ponerte a salvo y pedir apoyo. No hace falta seguir este ejercicio.',this.choices());}
   if(isHelp(t)||/^no (?:puedo|consigo|entiendo|se)\b/.test(t))return this.stepHelp();
   if(qmark(text)&&!isNext(t))return this.stepHelp();
   return this.advance(text);
  }
  if(c.pending?.type==='consent'){
   if(isStop(t)||yesNo(text)===false||/^(?:no quiero|prefiero no|ahora no)$/.test(t))return this.act('talk');
   if(isNext(t)||yesNo(text)===true||/^(?:empezar|vamos a empezar|quiero empezar|si quiero|me gustaria probar|vamos alla|claro que si)$/.test(t))return this.begin();
   if(isHelp(t)||qmark(text))return this.result(c.pending.skill.goal+'\n\nTe iré planteando una pregunta por paso. Puedes escribir una respuesta, saltarla o dejar el ejercicio.',[this.action('Empezar','start'),this.action('Elegir otra','menu'),this.action('Hablar','talk')]);
   const other=this.dbt.match(t,true);if(other)return this.preview(other);
   return this.result('¿Quieres empezar con '+c.pending.skill.name+' o prefieres hablar de lo que me cuentas?', [this.action('Empezar','start'),this.action('Hablar','talk'),this.action('Elegir otra','menu')]);
  }
  if(c.risk?.question){const response=this.riskAnswer(text,t);if(response)return response;if(c.turn>c.risk.asked+2)c.risk.question=null;}
  if(c.pending?.type==='confirm'){
   const a=yesNo(text);
   if(a===true)return this.act('clarify_yes');if(a===false)return this.act('clarify_no');c.pending=null;
  }
  if(c.menu){const m=this.dbt.modules().find(x=>canonical(x.name)===t||canonical(x.id.replace(/_/g,' '))===t);if(m)return this.module(m.id);}
  {
   const skill=this.dbt.match(t,Boolean(c.menu));if(skill)return this.preview(skill);
  }
  if(c.suspended&&/^(?:continuar|seguir|siguiente|sigamos)$/.test(t))return this.resume();
  if(/^(?:ya respiro bien|respiro con normalidad|ya no tengo sintomas|ya no tengo molestias)$/.test(t)){c.physical=false;return this.result('Gracias por contármelo. Si reaparecen síntomas preocupantes, consulta con un profesional. ¿Qué te gustaría hacer ahora?',this.choices());}
  const result=this.classify(text);
  const explicitChange=/\b(?:por cierto|cambiando de tema|otra cosa|ahora me preocupa|quiero hablar de)\b/.test(t);
  const negation=/^(?:ya no|no) (?:tengo|estoy|me siento|siento|me preocupa)\b/.test(t);
  if(negation)return this.result('Entiendo que estás diciendo que eso no te ocurre ahora. ¿Cómo te encuentras en este momento?',this.choices());
  if(c.topic&&!explicitChange&&result.intent!=='greeting')return this.topicAnswer(text,t,result);
  if(result.uncertain&&result.intent!=='unknown'&&this.profiles[result.intent]){
   const label={overstimulation:'sobrecarga mental o sensorial',anxiety:'ansiedad',sadness:'tristeza',academic_stress:'preocupación por los estudios',work_stress:'estrés laboral',overthinking:'pensar demasiado',rumination:'pensamientos repetitivos',disconnect:'dificultad para desconectar',anger:'enfado',self_criticism:'autocrítica'}[result.intent];
   if(label){c.pending={type:'confirm',result};return this.result('¿Te refieres a '+label+' o a algo diferente?', [this.action('Sí','clarify_yes'),this.action('No','clarify_no'),...this.choices()]);}
  }
  return this.openTopic(result);
 }
}
