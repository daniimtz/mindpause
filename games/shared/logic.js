// MindPause — motor de puzles originales, sin dependencias.
export const copy = x => JSON.parse(JSON.stringify(x));
export function shuffle(a) { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a; }
const range=n=>Array.from({length:n},(_,i)=>i);
export function sudokuValid(board,n,br,bc,i,k){
  const r=Math.floor(i/n),c=i%n;
  for(let j=0;j<n;j++){
    if(j!==c&&board[r*n+j]===k)return false;
    if(j!==r&&board[j*n+c]===k)return false;
  }
  for(let row=r-r%br;row<r-r%br+br;row++)
    for(let col=c-c%bc;col<c-c%bc+bc;col++)
      if(row*n+col!==i&&board[row*n+col]===k)return false;
  return true;
}
export function sudokuCount(grid,n,br,bc,limit=2){
  let a=[...grid],count=0;
  function search(){
    if(count>=limit)return;
    let pos=-1,options=null;
    for(let i=0;i<a.length;i++) if(!a[i]){
      const opts=range(n).map(x=>x+1).filter(k=>sudokuValid(a,n,br,bc,i,k));
      if(!opts.length)return;
      if(options===null||opts.length<options.length){pos=i;options=opts;if(opts.length===1)break;}
    }
    if(pos<0){count++;return;}
    for(const k of options){a[pos]=k;search();a[pos]=0;if(count>=limit)return;}
  }
  search();return count;
}
export function sudoku(level){
  const [n,br,bc,holes]=[[4,2,2,7],[6,2,3,17],[9,3,3,42]][level];
  const rows=shuffle(range(n/br)).flatMap(g=>shuffle(range(br)).map(r=>g*br+r));
  const cols=shuffle(range(n/bc)).flatMap(g=>shuffle(range(bc)).map(c=>g*bc+c));
  const symbols=shuffle(range(n).map(x=>x+1));
  const solution=rows.flatMap(r=>cols.map(c=>symbols[(bc*(r%br)+Math.floor(r/br)+c)%n]));
  const givens=[...solution];let removed=0;
  for(const i of shuffle(range(n*n))){
    if(removed>=holes)break;const old=givens[i];givens[i]=0;
    if(sudokuCount(givens,n,br,bc)===1)removed++;else givens[i]=old;
  }
  return {n,br,bc,solution,givens,board:[...givens]};
}
export function sudokuDone(p){return p.board.every((k,i)=>k>=1&&k<=p.n&&sudokuValid(p.board,p.n,p.br,p.bc,i,k));}
export function clues(line){const a=[];let k=0;for(const x of line){if(x===1)k++;else if(k){a.push(k);k=0;}}if(k)a.push(k);return a.length?a:[0];}
const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export function nonoCount(rowClues,colClues,n,limit=2){
  const patterns=new Map();
  function candidates(c){
    const key=c.join(',');if(patterns.has(key))return patterns.get(key);
    const out=[];
    for(let mask=0;mask<2**n;mask++){const a=range(n).map(i=>(mask>>i)&1);if(equal(clues(a),c))out.push(a);}
    patterns.set(key,out);return out;
  }
  let count=0;const rows=rowClues.map(candidates),cols=colClues.map(candidates);
  function search(r,possible){
    if(count>=limit)return;
    if(r===n){count++;return;}
    for(const a of rows[r]){
      const next=possible.map((p,c)=>p.filter(line=>line[r]===a[c]));
      if(next.every(p=>p.length))search(r+1,next);
      if(count>=limit)return;
    }
  }
  search(0,cols);return count;
}
export function nonogram(level){
  const n=[5,7,10][level];
  let solution,rowClues,colClues;
  for(let attempt=0;attempt<120;attempt++){
    // Soft, connected-looking patterns with a mild horizontal symmetry bias.
    solution=range(n*n).map(()=>Math.random()<.49?1:0);
    if(Math.random()<.7)for(let r=0;r<n;r++)for(let c=0;c<Math.floor(n/2);c++)if(Math.random()<.82)solution[r*n+n-1-c]=solution[r*n+c];
    rowClues=range(n).map(r=>clues(solution.slice(r*n,r*n+n)));
    colClues=range(n).map(c=>clues(range(n).map(r=>solution[r*n+c])));
    if(solution.filter(Boolean).length>n && nonoCount(rowClues,colClues,n)===1)break;
    if(attempt===119){
      // Guaranteed-unique fallback: randomly permuted solid rows/columns.
      const cols=range(n).map(()=>Math.random()<.55?1:0);cols[0]=1;cols[n-1]=0;
      const rows=range(n).map(()=>Math.random()<.7?1:0);rows[0]=1;
      solution=range(n*n).map(i=>rows[Math.floor(i/n)]*cols[i%n]);
      rowClues=range(n).map(r=>clues(solution.slice(r*n,r*n+n)));
      colClues=range(n).map(c=>clues(range(n).map(r=>solution[r*n+c])));
      // Fallback uses a rectangle, which has a unique clue solution.
      if(nonoCount(rowClues,colClues,n)!==1){
        const w=Math.max(2,Math.floor(n*.6)),h=n-1;
        solution=range(n*n).map(i=>Math.floor(i/n)<h&&i%n<w?1:0);
        rowClues=range(n).map(r=>clues(solution.slice(r*n,r*n+n)));
        colClues=range(n).map(c=>clues(range(n).map(r=>solution[r*n+c])));
      }
    }
  }
  return {n,solution,rowClues,colClues,board:Array(n*n).fill(0)};
}
export function nonoDone(p){return range(p.n).every(r=>equal(clues(p.board.slice(r*p.n,r*p.n+p.n)),p.rowClues[r]))&&range(p.n).every(c=>equal(clues(range(p.n).map(r=>p.board[r*p.n+c])),p.colClues[c]));}
export const rotate=(m,k=1)=>{for(let i=0;i<k;i++)m=((m<<1)&15)|(m>>3);return m;};
const DIR=[[-1,0],[0,1],[1,0],[0,-1]];
function neighbor(i,d,n){const r=Math.floor(i/n)+DIR[d][0],c=i%n+DIR[d][1];return r>=0&&r<n&&c>=0&&c<n?r*n+c:-1;}
export function netStatus(p){
  let broken=0;const seen=new Set([p.root]),todo=[p.root];
  for(let i=0;i<p.board.length;i++)for(let d=0;d<4;d++)if(p.board[i]&(1<<d)){
    const j=neighbor(i,d,p.n);if(j<0||!(p.board[j]&(1<<((d+2)%4))))broken++;
  }
  for(let i=0;i<todo.length;i++){const a=todo[i];for(let d=0;d<4;d++)if(p.board[a]&(1<<d)){
    const b=neighbor(a,d,p.n);if(b>=0&&(p.board[b]&(1<<((d+2)%4)))&&!seen.has(b)){seen.add(b);todo.push(b);}
  }}
  return {seen,broken,done:broken===0&&seen.size===p.n*p.n};
}
export function net(level){
  const n=[4,5,7][level],root=Math.floor(n/2)*n+Math.floor(n/2),solution=Array(n*n).fill(0);
  const seen=new Set([root]),frontier=[root];
  while(frontier.length){
    const a=frontier[Math.floor(Math.random()*frontier.length)];
    const options=range(4).map(d=>[d,neighbor(a,d,n)]).filter(([d,b])=>b>=0&&!seen.has(b));
    if(!options.length){frontier.splice(frontier.indexOf(a),1);continue;}
    const [d,b]=options[Math.floor(Math.random()*options.length)];
    solution[a]|=1<<d;solution[b]|=1<<((d+2)%4);seen.add(b);frontier.push(b);
  }
  let board=solution.map(m=>rotate(m,Math.floor(Math.random()*4)));
  if(netStatus({n,root,board}).done)board[solution.findIndex(m=>rotate(m)!==m)]=rotate(solution[solution.findIndex(m=>rotate(m)!==m)]);
  return {n,root,solution,board};
}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const on=(a,b,c)=>Math.abs(cross(a,b,c))<.00001&&c.x>=Math.min(a.x,b.x)-.001&&c.x<=Math.max(a.x,b.x)+.001&&c.y>=Math.min(a.y,b.y)-.001&&c.y<=Math.max(a.y,b.y)+.001;
function intersect(a,b,c,d){return (cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
export function untangleStatus(p){
  const bad=new Set(),near=new Set();let count=0;
  for(let i=0;i<p.edges.length;i++)for(let j=i+1;j<p.edges.length;j++){
    const [a,b]=p.edges[i],[c,d]=p.edges[j];if([a,b].includes(c)||[a,b].includes(d))continue;
    if(intersect(p.board[a],p.board[b],p.board[c],p.board[d])){bad.add(i);bad.add(j);count++;}
  }
  for(let i=0;i<p.board.length;i++)for(let j=i+1;j<p.board.length;j++)if(Math.hypot(p.board[i].x-p.board[j].x,p.board[i].y-p.board[j].y)<.05){near.add(i);near.add(j);}
  for(let i=0;i<p.edges.length;i++){const [a,b]=p.edges[i];for(let j=0;j<p.board.length;j++)if(j!==a&&j!==b&&on(p.board[a],p.board[b],p.board[j])){bad.add(i);near.add(j);}}
  return {bad,near,count,done:!bad.size&&!near.size};
}
export function untangle(level){
  const n=[5,8,11][level],solution=range(n).map(i=>({x:.5+.39*Math.cos(2*Math.PI*i/n-Math.PI/2),y:.5+.39*Math.sin(2*Math.PI*i/n-Math.PI/2)}));
  const edges=range(n).map(i=>[i,(i+1)%n]);
  // Fan diagonals on a convex polygon: a guaranteed planar starting graph.
  const hub=Math.floor(Math.random()*n);
  for(let k=2;k<n-1;k++)if(level!==0||k===2)edges.push([hub,(hub+k)%n]);
  let board=shuffle(solution).map(p=>({...p}));
  for(let q=0;q<50&&untangleStatus({board,edges}).done;q++)board=shuffle(solution).map(p=>({...p}));
  if(untangleStatus({board,edges}).done){[board[1],board[2]]=[board[2],board[1]];}
  return {n,solution,edges,board};
}
export const generators={untangle,sudoku,nonograms:nonogram,net};
export const won={untangle:p=>untangleStatus(p).done,sudoku:sudokuDone,nonograms:nonoDone,net:p=>netStatus(p).done};
