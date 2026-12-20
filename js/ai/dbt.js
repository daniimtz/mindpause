import {canonical,compact} from './normalize.js';
export class DBT{
 constructor(data,intents=[]){this.data=data;this.skills=new Map(data.skills.map(s=>[s.id,s]));this.aliases=[];
 for(const s of this.skills.values())for(const p of [s.name,s.id.replace(/_/g,' '),...(s.patterns||[]),...intents.filter(x=>x.dbtSkillId===s.id).flatMap(x=>x.patterns||[])])this.aliases.push({id:s.id,t:canonical(p),c:compact(p)});}
 get(id){return this.skills.get(id);}
 recommendations(intent){return (this.data.recommendationsByIntent[intent]||['observe','describe','one_thing']).map(id=>this.get(id)).filter(Boolean);}
 modules(){return this.data.modules;}
 byModule(id){return [...this.skills.values()].filter(s=>s.module===id);}
 match(text,menu=false){
  const t=canonical(text),c=compact(t),explicit=/\b(dbt|habilidad|ejercicio|practicar|practica|explicame|que es|como se hace|quiero hacer|quiero probar|ensename)\b/.test(t);
  const ambiguous=new Set(['vida','aves','stop','observar','describir','participar','efectividad','aceptas','cuidar mi cuerpo','actividades agradables','valores y prioridades','identificar emociones','entender mis emociones','concentracion']);
  const norm=t.replace(/^(?:por favor |me gustaria |podemos |quiero |vamos a |quiero que me expliques )+/,'').replace(/^(?:hacer |practicar |probar |explicame |que es |como se hace |ensename |la habilidad |habilidad |el ejercicio |ejercicio de |ejercicio )+/,'').replace(/(?: por favor| dbt| un poco)$/,'').trim();
  const candidates=this.aliases.filter(a=>a.t===t||a.c===c||a.t===norm||a.c===compact(norm)).filter(a=>menu||explicit||!ambiguous.has(a.t));
  const distinct=[...new Set(candidates.map(a=>a.id))];return distinct.length===1?this.get(distinct[0]):null;
 }
}
