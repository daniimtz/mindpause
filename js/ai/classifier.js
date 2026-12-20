import {canonical,compact,normalizeText} from './normalize.js';
const stop=new Set('a al de del el la los las un una unos unas me mi mis se te tu que y o en es estoy tengo siento quiero puedo por para con muy mas lo le les esta esto eso hay ser hacer ahora mismo me ha he'.split(' '));
const terms=t=>[...new Set(canonical(t).split(' ').filter(x=>x&&!stop.has(x)))];
const grams=t=>{const s=' '+compact(t)+' ';const r=new Set();for(let i=0;i<s.length-2;i++)r.add(s.slice(i,i+3));return r;};
const dice=(a,b)=>a.size&&b.size?2*[...a].filter(x=>b.has(x)).length/(a.size+b.size):0;
function near(a,b){
 if(a===b)return true;if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){let d=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])d++;if(d<=1)return true;for(let i=0;i<a.length-1;i++)if(a.slice(0,i)+a[i+1]+a[i]+a.slice(i+2)===b)return true;return false;}
 if(a.length>b.length)[a,b]=[b,a];let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;}else{j++;if(++d>1)return false;}}return true;
}
export class Classifier{
 constructor(intents){this.intents=intents;this.examples=[];this.df=new Map();}
 train(){
  this.examples=this.intents.filter(i=>Array.isArray(i.patterns)).flatMap(item=>item.patterns.map(p=>({item,p:canonical(p),c:compact(p),raw:normalizeText(p).replace(/ /g,''),tokens:terms(p),g:grams(p)}))).filter(e=>e.p);
  for(const e of this.examples)for(const t of e.tokens)this.df.set(t,(this.df.get(t)||0)+1);
 }
 weight(w){return 1+Math.log((this.examples.length+1)/(1+(this.df.get(w)||0)));}
 predict(text,{includeDBT=false,exclude=[]}={}){
  const t=canonical(text),c=compact(t),raw=normalizeText(text).replace(/ /g,''),tokens=terms(t),g=grams(t),best=new Map();
  for(const e of this.examples){
   const id=e.item.intent;
   if(exclude.includes(id)||(!includeDBT&&(id.startsWith('dbt_')||e.item.dbtSkillId)))continue;
   let score=0;
   if(t===e.p||c===e.c||raw===e.raw)score=1;
   else if(e.tokens.length&&tokens.length){
    const hits=e.tokens.filter(x=>tokens.some(y=>near(x,y)));
    const precis=tokens.filter(x=>e.tokens.some(y=>near(x,y))).reduce((s,w)=>s+this.weight(w),0)/tokens.reduce((s,w)=>s+this.weight(w),0);
    const recall=hits.reduce((s,w)=>s+this.weight(w),0)/e.tokens.reduce((s,w)=>s+this.weight(w),0);
    const f=precis+recall?2*precis*recall/(precis+recall):0;
    const phrase=e.p.length>=9&&(' '+t+' ').includes(' '+e.p+' ');
    score=Math.min(.99,.74*f+.26*dice(g,e.g)+(phrase?.12:0));
    // Una palabra corta compartida nunca basta para inferir un tema complejo.
    if(!hits.length)score*=.45;
   }else if(c.length>=5&&e.c.length>=5){score=.6*dice(g,e.g);}
   if(!best.has(id)||best.get(id).score<score)best.set(id,{...e.item,score});
  }
  const ranked=[...best.values()].sort((a,b)=>b.score-a.score);
  const a=ranked[0],b=ranked[1];
  if(!a||a.score<.36)return {intent:'unknown',score:a?.score||0};
  return {...a,uncertain:a.score<.58||(a.score<1&&b&&a.score-b.score<.075),alternatives:ranked.slice(1,3).map(x=>({intent:x.intent,score:x.score}))};
 }
}
