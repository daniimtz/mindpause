import {copy,generators,won,sudokuValid,clues,rotate,netStatus,untangleStatus} from './logic.js';
const $=id=>document.getElementById(id);
const game=document.body.dataset.game,board=$('board'),input=$('game-input'),status=$('status'),levelSelect=$('difficulty');
const meta={
  untangle:{subtitle:'Desenreda las conexiones.',instructions:'Mueve los nodos hasta que ninguna línea cruce a otra. Arrastra con el dedo o el ratón. Con teclado, enfoca un nodo y muévelo con las flechas.'},
  sudoku:{subtitle:'Completa el tablero.',instructions:'Elige una casilla vacía y un número. Cada fila, columna y región debe contener todos los números sin repetir. Puedes borrar una casilla o pedir una pista.'},
  nonograms:{subtitle:'Descubre un patrón oculto.',instructions:'Los números indican grupos consecutivos de casillas llenas. Entre dos grupos debe quedar al menos una casilla vacía. Usa Rellenar o Marcar vacío; toca de nuevo para deshacer la marca.'},
  net:{subtitle:'Conecta todas las piezas.',instructions:'Toca una pieza para girarla 90°. Todas deben quedar conectadas al nodo central y ningún ramal puede quedar abierto. Las piezas conectadas cambian de tono.'}
};
$('subtitle').textContent=meta[game].subtitle;$('instructions').textContent=meta[game].instructions;
const KEY='mindpause.games.v1.'+game;
let level=0,puzzle,initial,history=[],selected=-1,mode=1,drag=null;
const storage={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}};
const persisted=storage.get(KEY+'.level');
if(Number.isInteger(persisted)&&persisted>=0&&persisted<=2)level=persisted;
function save(){
  const ok=storage.set(KEY+'.'+level,{puzzle,initial,history:history.slice(-80)})&&storage.set(KEY+'.level',level);
  $('saved').textContent=ok?'Partida guardada en este navegador.':'El navegador no permite guardar esta partida.';
}
function newPuzzle(){puzzle=generators[game](level);initial=copy(puzzle.board);history=[];selected=-1;drag=null;}
function load(){
  const saved=storage.get(KEY+'.'+level);
  if(saved&&saved.puzzle&&Array.isArray(saved.puzzle.board)&&Array.isArray(saved.initial)&&Array.isArray(saved.history)&&saved.initial.length===saved.puzzle.board.length){
    puzzle=saved.puzzle;initial=saved.initial;history=saved.history;selected=-1;drag=null;
  }else newPuzzle();
  levelSelect.value=String(level);render();save();
}
function push(){history.push(copy(puzzle.board));if(history.length>80)history.shift();}
function changed(fn){if(drag)return;push();fn();render();save();}
function describe(message,complete=false){status.textContent=message;status.classList.toggle('complete',complete);}
function tools(){ $('undo').disabled=!history.length;$('hint').disabled=won[game](puzzle); }
function btn(text,handler,cls='mp-tool'){const e=document.createElement('button');e.type='button';e.className=cls;e.textContent=text;e.addEventListener('click',handler);return e;}
function setInput(nodes){input.replaceChildren(...nodes);}
function cell(label,className='mp-cell'){const b=document.createElement('button');b.type='button';b.className=className;b.setAttribute('aria-label',label);return b;}
function grid(n){const e=document.createElement('div');e.className='mp-grid';e.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';return e;}
function render(){
  const focused=document.activeElement?.dataset?.focusKey;
  board.replaceChildren();
  if(game==='sudoku')renderSudoku();
  else if(game==='nonograms')renderNono();
  else if(game==='net')renderNet();
  else renderGraph();
  tools();
  if(focused)board.querySelector('[data-focus-key="'+focused+'"]')?.focus({preventScroll:true});
}
function finish(defaultMessage){
  if(won[game](puzzle))describe('Tablero resuelto. Puedes dejarlo aquí o crear otro.',true);
  else describe(defaultMessage);
}
function setNumber(k){
  if(selected<0||puzzle.givens[selected]||puzzle.board[selected]===k)return;
  changed(()=>{puzzle.board[selected]=k;});
}
function renderSudoku(){
  const p=puzzle,e=grid(p.n);
  for(let i=0;i<p.board.length;i++){
    const r=Math.floor(i/p.n),c=i%p.n,k=p.board[i],given=!!p.givens[i];
    const b=cell('Fila '+(r+1)+', columna '+(c+1)+': '+(k||'vacía')+(given?', fija':''));
    b.dataset.focusKey='s'+i;b.textContent=k||'';
    b.classList.toggle('given',given);b.classList.toggle('selected',selected===i);
    b.classList.toggle('conflict',!!k&&!sudokuValid(p.board,p.n,p.br,p.bc,i,k));
    if(c%p.bc===0&&c)b.style.borderLeft='2px solid var(--mp-muted)';
    if(r%p.br===0&&r)b.style.borderTop='2px solid var(--mp-muted)';
    b.addEventListener('click',()=>{selected=i;render();board.querySelector('[data-focus-key="s'+i+'"]')?.focus({preventScroll:true});});
    b.addEventListener('keydown',ev=>{
      if(/^[1-9]$/.test(ev.key)&&Number(ev.key)<=p.n){ev.preventDefault();selected=i;setNumber(Number(ev.key));}
      if(ev.key==='Backspace'||ev.key==='Delete'||ev.key==='0'){ev.preventDefault();selected=i;setNumber(0);}
      const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-p.n,ArrowDown:p.n}[ev.key];
      if(d!==undefined){ev.preventDefault();selected=Math.max(0,Math.min(p.board.length-1,i+d));render();board.querySelector('[data-focus-key="s'+selected+'"]')?.focus({preventScroll:true});}
    });
    e.append(b);
  }
  board.append(e);
  const keys=document.createElement('div');keys.className='mp-keypad';
  for(let k=1;k<=p.n;k++){const b=btn(String(k),()=>setNumber(k),'');b.disabled=selected<0||!!p.givens[selected];keys.append(b);}
  const erase=btn('Borrar',()=>setNumber(0));erase.disabled=selected<0||!!p.givens[selected];
  setInput([keys,erase]);
  const conflicts=p.board.some((k,i)=>k&&!sudokuValid(p.board,p.n,p.br,p.bc,i,k));
  finish(conflicts?'Hay números repetidos. Puedes corregirlos cuando quieras.':selected<0?'Selecciona una casilla para empezar.':p.givens[selected]?'Esta casilla forma parte de las pistas.':'Elige un número o borra la casilla.');
}
function same(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i]);}
function makeClue(values,vertical,correct){
  const e=document.createElement('div');e.className='mp-clue'+(vertical?' col':'')+(correct?' correct':'');
  values.forEach(n=>{const s=document.createElement('span');s.textContent=n;e.append(s);});return e;
}
function renderNono(){
  const p=puzzle,e=document.createElement('div');e.className='mp-nono';
  const w=Math.max(...p.rowClues.map(x=>x.length));
  e.style.gridTemplateColumns='minmax('+Math.max(28,w*11+5)+'px,auto) repeat('+p.n+',minmax(0,1fr))';
  e.append(document.createElement('div'));
  for(let c=0;c<p.n;c++){
    const line=Array.from({length:p.n},(_,r)=>p.board[r*p.n+c]);
    e.append(makeClue(p.colClues[c],true,same(clues(line),p.colClues[c])));
  }
  function toggle(i,value){changed(()=>{p.board[i]=p.board[i]===value?0:value;});}
  for(let r=0;r<p.n;r++){
    e.append(makeClue(p.rowClues[r],false,same(clues(p.board.slice(r*p.n,r*p.n+p.n)),p.rowClues[r])));
    for(let c=0;c<p.n;c++){
      const i=r*p.n+c,k=p.board[i],b=cell('Fila '+(r+1)+', columna '+(c+1)+': '+['sin marcar','rellena','marcada vacía'][k]);
      b.dataset.focusKey='n'+i;b.classList.toggle('filled',k===1);b.classList.toggle('marked',k===2);b.textContent=k===2?'×':'';
      b.addEventListener('click',()=>toggle(i,mode));
      b.addEventListener('contextmenu',ev=>{ev.preventDefault();toggle(i,2);});
      b.addEventListener('keydown',ev=>{if(ev.key.toLowerCase()==='x'){ev.preventDefault();toggle(i,2);}if(ev.key.toLowerCase()==='f'){ev.preventDefault();toggle(i,1);}});
      e.append(b);
    }
  }
  board.append(e);
  const fill=btn('■  Rellenar',()=>{mode=1;render();}),mark=btn('×  Marcar vacío',()=>{mode=2;render();});
  fill.setAttribute('aria-pressed',String(mode===1));mark.setAttribute('aria-pressed',String(mode===2));
  setInput([fill,mark]);
  finish('Completa los grupos según las pistas de cada fila y columna.');
}
const SVG_NS='http://www.w3.org/2000/svg';
function svg(tag,attrs={}){const e=document.createElementNS(SVG_NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;}
function renderNet(){
  const p=puzzle,result=netStatus(p),e=grid(p.n);
  const dirs=[[50,0],[100,50],[50,100],[0,50]],names=['arriba','derecha','abajo','izquierda'];
  for(let i=0;i<p.board.length;i++){
    const m=p.board[i],ports=dirs.map((_,d)=>d).filter(d=>m&(1<<d));
    const b=cell('Pieza '+(Math.floor(i/p.n)+1)+', '+(i%p.n+1)+(i===p.root?', origen':'')+'. Conexiones: '+ports.map(d=>names[d]).join(', '),'mp-net-cell');
    b.dataset.focusKey='r'+i;b.classList.toggle('connected',result.seen.has(i));
    const v=svg('svg',{viewBox:'0 0 100 100','aria-hidden':'true'});
    for(const d of ports){const [x,y]=dirs[d];v.append(svg('path',{d:'M50 50 L'+x+' '+y,fill:'none',stroke:'currentColor','stroke-width':12,'stroke-linecap':'square'}));}
    if(i===p.root){v.append(svg('circle',{cx:50,cy:50,r:17,fill:'var(--mp-bg)',stroke:'currentColor','stroke-width':5}));v.append(svg('circle',{cx:50,cy:50,r:7,fill:'currentColor'}));}
    else v.append(svg('circle',{cx:50,cy:50,r:ports.length===1?10:7,fill:'currentColor'}));
    b.append(v);b.addEventListener('click',()=>changed(()=>{p.board[i]=rotate(p.board[i]);}));
    b.addEventListener('contextmenu',ev=>{ev.preventDefault();changed(()=>{p.board[i]=rotate(p.board[i],3);});});e.append(b);
  }
  board.append(e);setInput([]);finish(result.seen.size+' de '+p.board.length+' piezas conectadas al origen.');
}
function renderGraph(){
  const p=puzzle,v=svg('svg',{viewBox:'0 0 360 360',class:'mp-graph',role:'group','aria-label':'Grafo de nodos móviles'});
  const edges=p.edges.map(()=>svg('line',{class:'edge'}));edges.forEach(e=>v.append(e));const nodes=[];
  function position(){
    const s=untangleStatus(p);
    edges.forEach((line,i)=>{
      const [a,b]=p.edges[i].map(j=>p.board[j]);
      for(const [k,val] of Object.entries({x1:a.x*360,y1:a.y*360,x2:b.x*360,y2:b.y*360}))line.setAttribute(k,val);
      line.classList.toggle('bad',s.bad.has(i));
    });
    nodes.forEach((g,i)=>{g.setAttribute('transform','translate('+p.board[i].x*360+' '+p.board[i].y*360+')');g.classList.toggle('near',s.near.has(i));});
    if(s.done)describe('Todas las conexiones están libres. Puedes dejarlo aquí o crear otro.',true);
    else describe(s.count?s.count+' cruces pendientes.': 'Separa los nodos y libera las líneas.');
  }
  function coords(event){
    const rect=v.getBoundingClientRect();
    const m=v.getScreenCTM();
    if(m){const q=v.createSVGPoint();q.x=event.clientX;q.y=event.clientY;const a=q.matrixTransform(m.inverse());return {x:a.x/360,y:a.y/360};}
    return {x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height};
  }
  const clamp=x=>Math.min(.94,Math.max(.06,x));
  p.board.forEach((_,i)=>{
    const g=svg('g',{class:'node',tabindex:'0',role:'button','aria-label':'Nodo '+(i+1),'data-focus-key':'g'+i});
    g.append(svg('circle',{r:20,fill:'transparent'}));g.append(svg('circle',{r:11,class:'dot'}));
    const label=svg('text',{class:'node-label','text-anchor':'middle',y:'3.2'});label.textContent=i+1;g.append(label);
    g.addEventListener('pointerdown',ev=>{if(drag||ev.button!==0)return;ev.preventDefault();const pt=coords(ev);drag={id:ev.pointerId,i,old:copy(p.board),dx:p.board[i].x-pt.x,dy:p.board[i].y-pt.y};v.setPointerCapture(ev.pointerId);});
    g.addEventListener('keydown',ev=>{
      const delta={ArrowLeft:[-.025,0],ArrowRight:[.025,0],ArrowUp:[0,-.025],ArrowDown:[0,.025]}[ev.key];
      if(delta){ev.preventDefault();changed(()=>{p.board[i]={x:clamp(p.board[i].x+delta[0]),y:clamp(p.board[i].y+delta[1])};});}
    });
    nodes.push(g);v.append(g);
  });
  v.addEventListener('pointermove',ev=>{if(!drag||ev.pointerId!==drag.id)return;const q=coords(ev);p.board[drag.i]={x:clamp(q.x+drag.dx),y:clamp(q.y+drag.dy)};position();});
  function end(ev){if(!drag||ev.pointerId!==drag.id)return;const old=drag.old;drag=null;if(JSON.stringify(old)!==JSON.stringify(p.board)){history.push(old);if(history.length>80)history.shift();}position();tools();save();}
  v.addEventListener('pointerup',end);v.addEventListener('pointercancel',end);v.addEventListener('lostpointercapture',end);
  board.append(v);setInput([]);position();
}
function hint(){
  if(won[game](puzzle)||drag)return;
  const p=puzzle;
  changed(()=>{
    if(game==='sudoku'){
      let i=selected>=0&&!p.givens[selected]&&p.board[selected]!==p.solution[selected]?selected:p.board.findIndex((k,j)=>k!==p.solution[j]);
      if(i>=0){p.board[i]=p.solution[i];selected=i;}
    }else if(game==='nonograms'){
      const i=p.board.findIndex((k,j)=>(k===1?1:0)!==p.solution[j]);
      if(i>=0)p.board[i]=p.solution[i]?1:2;
    }else if(game==='net'){
      const i=p.board.findIndex((k,j)=>k!==p.solution[j]);
      if(i>=0)p.board[i]=p.solution[i];
    }else{
      const i=p.board.findIndex((a,j)=>Math.hypot(a.x-p.solution[j].x,a.y-p.solution[j].y)>.006);
      if(i>=0){const target=p.solution[i],old=copy(p.board[i]);const j=p.board.findIndex((a,k)=>k!==i&&Math.hypot(a.x-target.x,a.y-target.y)<.055);if(j>=0)p.board[j]=old;p.board[i]=copy(target);}
    }
  });
}
$('new').addEventListener('click',()=>{if(drag)return;if(history.length&&!won[game](puzzle)&&!confirm('¿Crear otro tablero de esta dificultad?'))return;newPuzzle();render();save();});
$('restart').addEventListener('click',()=>{if(drag)return;changed(()=>{puzzle.board=copy(initial);selected=-1;});});
$('undo').addEventListener('click',()=>{if(history.length&&!drag){puzzle.board=history.pop();render();save();}});
$('hint').addEventListener('click',hint);
levelSelect.addEventListener('change',()=>{if(drag){levelSelect.value=String(level);return;}save();level=Number(levelSelect.value);load();});
load();
