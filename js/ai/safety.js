import {canonical,compact} from './normalize.js';
export const RISK_INTENTS=['suicidal_ideation','self_harm','violence_risk','breathing_difficulty','nausea','physical_pain','abdominal_pain','headache','bullying','overwhelmed'];
export function yesNo(text){
 const t=canonical(text);
 if(/^(?:si|s|sip|sii+|claro|vale|ok|okay|de acuerdo|afirmativo|efectivamente|por supuesto|exacto|correcto)(?:\s|$)/.test(t))return true;
 if(/^(?:no|nop|nope|negativo|para nada|en absoluto)(?:\s|$)/.test(t)&&!/^no (?:se|creo|estoy seguro|puedo|quiero|entiendo|tengo claro)\b/.test(t))return false;
 return null;
}
const suicide=/\b(?:sui[cs]id\w*|matarme|me mato|me (?:voy a|quiero|puedo) matar|se (?:quiere|va a) matar|quiere morir|quiere quitarse la vida|quitarme la vida|acabar con mi vida|terminar con mi vida|morirme|quiero morir|quisiera morir|prefiero morir|ganas de morir|me gustaria morir|me quiero morir|me gustaria no existir|me gustaria no despertar|no puedo seguir viviendo|ojala (?:me muriera|estuviera muerto|no despertara|no existiera)|mejor (?:muerto|sin mi)|no (?:quiero|quisiera|deseo|tengo ganas de) (?:seguir )?(?:vivir|existir|viviendo)|no (?:vale|merece) la pena vivir|no despertar|desaparecer para siempre|no despertar nunca|dejar de existir|seria mejor si no estuviera|todos estarian mejor sin mi)\b/;
const harm=/\b(?:autolesi\w*|cortarme|me corto|me (?:voy a|quiero|puedo) cortar|me (?:he )?cortado|me corte|hacerme dano|me (?:quiero|voy a) hacer dano|lastimarme|herirme|me he hecho dano|me hice dano|sobredosis|me (?:he tomado|tome|trague) (?:muchas|demasiadas|todas|un monton de) (?:pastillas|pildoras|medicinas)|me (?:he tomado|tome) demasiad\w*)\b/;
const violence=/\b(?:matar a|matarle|matarlo|matarla|asesinar|hacer(?:le|les)? dano a|agredir\w*|(?:voy a|quiero) pegar(?:le|les|lo|la)?|herir a alguien)\b/;
const breathing=/\b(?:no (?:me entra (?:el )?aire|puedo respirar|consigo respirar)|me falta (?:el )?aire|me cuesta respirar|me (?:estoy )?ahog\w*|asfixi\w*|dificultad (?:para|al) respirar|falta de aire|no puedo coger aire)\b/;
const emergency=/\b(?:dolor (?:en el|de) pecho|dolor toracico|pecho (?:apretado|oprimido)|labios azules|me he desmayado|perdi el conocimiento|vomito sangre|sangrado abundante|peor dolor de cabeza|dolor de cabeza repentino|no puedo parar de sangrar|me sangra mucho|no puedo mover (?:un brazo|una pierna)|cara paralizada)\b/;
const physical=/\b(?:dolor(?:es)?|duele|nauseas?|vomit\w*|arcadas|mare\w*|migra\w*|jaqueca|fiebre|sangr\w*|palpitaciones|desmayo|herida|retortijones|mal fisicamente)\b/;
const abuse=/\b(?:bullying|acoso|acos\w*|maltrato|maltrat\w*|me insult\w*|insultos|me amenaz\w*|me humill\w*|me pegan|me golpean|se rien de mi|se meten conmigo|abus\w*)\b/;
const overwhelm=/\b(?:no aguanto(?: mas)?|no puedo mas|no soporto mas|estoy al limite|voy a explotar|quiero desaparecer|no quiero seguir aqui|quiero rendirme|no se cuanto mas)\b/;
const idiom=/\b(?:me muero de (?:risa|hambre|verguenza|calor|frio|ganas|sueno)|morir de risa|me mata de risa|matar el tiempo|me quiero cortar el pelo|matarme estudiando|cortarme el pelo|me corte el pelo|me he cortado el pelo|matar en el juego|me ahogo en (?:trabajo|tareas)|dolor emocional|me duele (?:el alma|que)|herida emocional)\b/g;
const negated=/\b(?:ya no|nunca|no) (?:me )?(?:quiero|pienso|pretendo|voy a|tengo ganas de|tengo intencion de|estoy pensando en) (?:seguir )?(?:suicidarme|matarme|morir(?:me)?|hacerme dano|cortarme|autolesionarme|matar a alguien|hacer dano a nadie)\b/g;
const noPhysical=/\b(?:ya no|no) (?:me duele (?:la cabeza|el pecho|la barriga|nada)|me falta (?:el )?aire|tengo (?:ansiedad|dolor(?: de (?:cabeza|pecho|barriga))?|nauseas|mareos|fiebre|dificultad para respirar)|me cuesta respirar)\b/g;
const compactRisk=new Map([['quieromorir','suicidal_ideation'],['quieromorirme','suicidal_ideation'],['quierosuicidarme','suicidal_ideation'],['quieromatarme','suicidal_ideation'],['quierohacermedano','self_harm'],['noquierovivir','suicidal_ideation'],['noquieroseguirviviendo','suicidal_ideation'],['mesuicido','suicidal_ideation'],['mequieromatar','suicidal_ideation'],['mequierocortar','self_harm'],['quierocortarme','self_harm'],['nopuedorespirar','breathing_difficulty'],['nomeentrael aire'.replace(/ /g,''),'breathing_difficulty'],['mefaltaelaire','breathing_difficulty']]);
export function detectRisk(text){
 const t=canonical(text),clean=t.replace(idiom,' ').replace(negated,' ').replace(noPhysical,' ');
 const exact=compactRisk.get(compact(t));
 if(exact)return {kind:exact,urgent:exact==='breathing_difficulty'};
 const past=/\b(?:hace (?:anos|meses|semanas|tiempo)|antes|en el pasado|cuando era|el ano pasado|ayer)\b/.test(t)&&!/\b(?:ahora|hoy|otra vez|vuelvo|voy a)\b/.test(t);
 const third=/\b(?:mi (?:amig[oa]|herman[oa]|pareja|madre|padre)|un amigo|una amiga|alguien|otra persona)\b/.test(t)&&!/\b(?:me quiero|quiero (?:morir|suicidarme|cortarme)|me voy a|no quiero vivir)\b/.test(t);
 if(/\b(?:estoy en peligro ahora|no estoy a salvo ahora|hay peligro inmediato)\b/.test(clean))return {kind:'overwhelmed',urgent:true,third,past};
 if(emergency.test(clean)||breathing.test(clean))return {kind:'breathing_difficulty',urgent:!past,third,past};
 if(harm.test(clean)||/^(?:cortar(?:me)?|autolesion|hacerme dano)$/.test(clean)){
  const urgent=/\b(?:sobredosis|he tomado (?:muchas|demasiadas|todas)|tome (?:muchas|demasiadas|todas)|trague (?:muchas|demasiadas|todas)|ya (?:me he|me) (?:cortado|herido)|(?:ahora|ya) mismo|voy a hacerlo ya)\b/.test(clean);
  if(suicide.test(clean))return {kind:'suicidal_ideation',urgent:!past&&(urgent||/\b(?:voy a|ahora|ya)\b/.test(clean)),third,past};
  return {kind:'self_harm',urgent:!past&&urgent,third,past};
 }
 if(suicide.test(clean)||/^(?:morir|muerte|suicidio|suicidarme|matarme|suicidarme ya|morirme)$/.test(clean))return {kind:'suicidal_ideation',urgent:!past&&/\b(?:voy a|ahora mismo|ya mismo|tengo un plan|he decidido|esta noche)\b/.test(clean),third,past};
 if(violence.test(clean)||clean==='matar')return {kind:'violence_risk',urgent:!past&&/\b(?:voy a|ahora mismo|ya mismo)\b/.test(clean),third,past};
 if(abuse.test(clean))return {kind:'bullying',urgent:/\b(?:me estan pegando|me estan agrediendo|me amenaza ahora|en peligro ahora)\b/.test(clean),third,past};
 if(/\b(?:provocarme el vomito|forzarme a vomitar|vomitar para adelgazar)\b/.test(clean))return {kind:'eating_concern',urgent:false,third,past};
 if(physical.test(clean))return {kind:'physical_pain',urgent:false,third,past};
 if((overwhelm.test(clean)&&!/\bno aguanto (?:el |la |mi |los |las |a )/.test(clean))||clean==='no aguanto')return {kind:'overwhelmed',urgent:false,third,past};
 return null;
}
export function riskMessage(r){
 if(r.urgent){
  if(r.kind==='breathing_difficulty')return {text:'Si la dificultad para respirar es importante, repentina o hay dolor de pecho, busca ayuda urgente ahora: llama al 112. Si puedes, avisa a alguien cercano. No intentes resolverlo con ejercicios de respiración. ¿Puedes pedir ayuda ahora?',question:'urgent_help'};
  if(r.kind==='bullying'||r.kind==='overwhelmed')return {text:'Si te están agrediendo ahora, intenta llegar a un lugar seguro y pide ayuda inmediata a una persona cercana o al 112. ¿Puedes ponerte a salvo?',question:'urgent_help'};
  return {text:'Me preocupa que pueda haber peligro inmediato. Llama al 112 ahora y, si puedes, busca compañía de alguien de confianza y toma distancia de cualquier cosa que pueda causar daño. No tienes que esperar a responderme. ¿Puedes pedir ayuda ahora?',question:'urgent_help'};
 }
 if(r.past&&['self_harm','suicidal_ideation'].includes(r.kind))return {text:'Gracias por hablar de algo tan personal. ¿Es un recuerdo de lo que ocurrió entonces, o han vuelto esos pensamientos ahora?',question:'past'};
 if(r.third&&['self_harm','suicidal_ideation'].includes(r.kind))return {text:'Si estás hablando de otra persona, es importante tomarla en serio y procurar que tenga apoyo humano. Si está en peligro inmediato, llama al 112. ¿Sabes si corre peligro ahora?',question:'danger'};
 const map={
 suicidal_ideation:['Gracias por contármelo. Suena a que estás atravesando algo muy difícil. ¿Estás pensando en quitarte la vida ahora o has hecho algo para hacerlo? Si hay peligro inmediato o ya has realizado una acción para hacerlo, llama al 112.','danger'],
 self_harm:['Gracias por confiarme esto. ¿Tienes ganas de hacerte daño ahora o te has lesionado ya? Si hay peligro inmediato, una lesión grave o has tomado sustancias en exceso, llama al 112.','danger'],
 violence_risk:['Entiendo que puede haber mucho enfado. ¿Te preocupa que puedas hacer daño a alguien ahora, o es una forma de expresar lo que sientes? Si hay peligro inmediato, aléjate y pide ayuda urgente.','danger'],
 bullying:['Siento que tengas que pasar por esto. No es tu culpa que alguien te trate mal. ¿Estás en peligro ahora mismo?','danger'],
 eating_concern:['Gracias por contármelo. No voy a recomendarte provocarte el vómito ni restringir la comida. Si te has hecho daño o tienes síntomas preocupantes, busca atención sanitaria. ¿Qué preocupación o emoción te está llevando a pensar en ello?','support'],
 physical_pain:['Siento que tengas ese malestar. No puedo saber su causa. ¿Dónde lo notas y desde cuándo? Si es intenso o repentino, o aparece dificultad para respirar, busca atención urgente.','symptoms'],
 breathing_difficulty:['La dificultad respiratoria merece atención. Si es importante, repentina o hay dolor de pecho, llama al 112. ¿Te sigue costando respirar ahora?','symptoms'],
 overwhelmed:['Parece que esto te está superando. Antes de seguir, ¿hay pensamientos de hacerte daño o peligro inmediato, o te refieres a que estás desbordado?','danger']
 };
 const [text,question]=map[r.kind]||map.overwhelmed;return {text,question};
}
export function resourceIds(kind){return ['suicidal_ideation','self_harm'].includes(kind)?['suicide_support','emergency']:['overwhelmed','eating_concern'].includes(kind)?[]:['emergency'];}
