// Normalización para castellano informal, sin eliminar negaciones.
const slang={kiero:'quiero',kieres:'quieres',ke:'que',agobiao:'agobiado',cansao:'cansado',fatalillo:'fatal',q:'que',k:'que',pq:'porque',xq:'porque',porq:'porque',cn:'con',d:'de',tmb:'tambien',tb:'tambien',ns:'no se',nose:'no se',ntp:'no te preocupes',insti:'instituto',cole:'escuela',curro:'trabajo',profe:'profesor',ansiosa:'ansioso',nerviosa:'nervioso',agobiada:'agobiado',saturada:'saturado',agotada:'agotado',enfadada:'enfadado',hiperestimulacion:'sobreestimulacion',hiperestimulado:'sobreestimulado',hiperestimulada:'sobreestimulado',sobreestimulada:'sobreestimulado',tripas:'barriga',tripa:'barriga',rayado:'preocupado',rallado:'preocupado'};
export function normalizeText(value){
 return String(value??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
}
export const canonical=t=>normalizeText(t).replace(/\b(?:hiper|sobre)\s+estimul/g,'sobreestimul').split(' ').map(w=>slang[w]||w).join(' ').replace(/\s+/g,' ').trim();
export const compact=t=>canonical(t).replace(/ /g,'');
