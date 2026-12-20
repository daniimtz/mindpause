// Memoria exclusiva de la sesión, sin persistencia de datos sensibles.
export class ConversationContext{
 constructor(){this.reset();}
 reset(){this.intent=null;this.topic=null;this.pending=null;this.exercise=null;this.suspended=null;this.menu=null;this.risk=null;this.physical=false;this.turns=[];this.answers=[];this.used=new Map();this.turn=0;}
 record(role,text){this.turns.push({role,text:String(text).slice(0,2000)});if(this.turns.length>60)this.turns.shift();}
 remember(kind,value){this.answers.push({kind,value:String(value).slice(0,500)});if(this.answers.length>40)this.answers.shift();}
 pick(key,items){if(!items?.length)return '';const n=this.used.get(key)||0;this.used.set(key,n+1);return items[n%items.length];}
 pause(){if(this.exercise){this.suspended=this.exercise;this.exercise=null;}}
}
