// Squares run from a8 to h1. Uppercase pieces play White.
const file=i=>i&7, rank=i=>i>>3, coord=i=>'abcdefgh'[file(i)]+(8-rank(i))
const side=p=>!p?0:p===p.toUpperCase()?1:-1
function start(){
 return {b:[...'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'].map(p=>p==='.'?'':p),turn:1,rights:15,ep:-1,quiet:0}
}
const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,1],[-2,1],[2,-1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2]]
const rays=Array.from({length:64},(_,i)=>directions.map(([x,y],d)=>{
 let line=[]
 for(let a=file(i)+x,b=rank(i)+y;a>=0&&a<8&&b>=0&&b<8;a+=x,b+=y){
  line.push(b*8+a)
  if(d>=8)break
 }
 return line
}))
function attacked(b,i,s){
 for(let d=0;d<16;d++)for(let j of rays[i][d]){
  if(!b[j])continue
  if(side(b[j])===s){
   let t=b[j].toLowerCase(),near=j===rays[i][d][0]
   if(d>=8?t==='n':t==='q'||t===(d<4?'r':'b')||near&&(t==='k'||t==='p'&&d>=4&&rank(j)-rank(i)===s))return true
  }
  break
 }
 return false
}
const check=(g,s=g.turn)=>attacked(g.b,g.b.indexOf(s===1?'K':'k'),-s)
const revoke={0:8,7:4,56:2,63:1}

// Apply a move to a copy so that undo and computer search preserve the original board.
function play(g,m){
 let {i,j,p}=m,b=g.b.slice(),s=g.turn,t=b[i].toLowerCase(),pawn=t==='p'
 let rights=g.rights&~(revoke[i]|revoke[j]),quiet=pawn||b[j]?0:g.quiet+1
 if(pawn&&j===g.ep)b[j+8*s]=''
 if(t==='k'){
  rights&=s===1?12:3
  if(Math.abs(j-i)===2){
   let r=j>i?i+3:i-4
   b[(i+j)/2]=b[r];b[r]=''
  }
 }
 b[j]=p?(s===1?p:p.toLowerCase()):b[i];b[i]=''
 return {b,turn:-s,rights,quiet,ep:pawn&&Math.abs(i-j)===16?(i+j)/2:-1}
}

// Generate destinations, rejecting any move that leaves our own king in check.
function moves(g){
 let {b,turn:s}=g,out=[]
 for(let i=0;i<64;i++){
  if(side(b[i])!==s)continue
  let t=b[i].toLowerCase()
  function add(j){
   for(let p of t==='p'&&(j<8||j>=56)?'QRBN':['']){
    let m={i,j,p}
    if(!check(play(g,m),s))out.push(m)
   }
  }
  if(t==='p'){
   let j=i-8*s
   if(!b[j]){
    add(j)
    if(rank(i)===(s===1?6:1)&&!b[j-8*s])add(j-8*s)
   }
   for(let k of [j-1,j+1])if(rank(k)===rank(j)&&(side(b[k])===-s||k===g.ep))add(k)
   continue
  }
  if(t==='k'&&g.rights&&!check(g)){
   for(let a of [1,-1]){
    let mask=(s===1?1:4)*(a===1?1:2)
    if(g.rights&mask&&!b[i+a]&&!b[i+2*a]&&(a===1||!b[i-3])&&!attacked(b,i+a,-s))add(i+2*a)
   }
  }
  for(let d=t==='n'?8:t==='b'?4:0;d<(t==='n'?16:t==='r'?4:8);d++){
   for(let j of rays[i][d]){
    if(side(b[j])===s)break
    add(j)
    if(b[j]||t==='k')break
   }
  }
 }
 return out
}

// Only count en passant rights when a legal capture is available.
function key(g,list){
 let ep=g.ep>=0&&list.some(m=>m.j===g.ep&&g.b[m.i].toLowerCase()==='p')?g.ep:-1
 return g.b.join('.')+'/'+g.turn+'/'+g.rights+'/'+ep
}
function dead(b){
 let minors=[]
 for(let i=0;i<64;i++){
  if(/[prq]/i.test(b[i]))return false
  if(/[bn]/i.test(b[i]))minors.push(i)
 }
 return minors.length<2||minors.every(i=>/b/i.test(b[i])&&((file(i)+rank(i))%2)===(file(minors[0])+rank(minors[0]))%2)
}

// Format a move for the history panel using standard algebraic notation.
function notation(g,m,list,next,replies){
 let {i,j,p}=m,t=g.b[i].toUpperCase(),take=g.b[j]||t==='P'&&file(i)!==file(j)
 let others=list.filter(a=>a.i!==i&&a.j===j&&g.b[a.i]===g.b[i])
 let prefix=t==='P'?(take?coord(i)[0]:''):t+(!others.length?'':!others.some(a=>file(a.i)===file(i))?coord(i)[0]:!others.some(a=>rank(a.i)===rank(i))?coord(i)[1]:coord(i))
 let text=t==='K'&&Math.abs(j-i)===2?(j>i?'O-O':'O-O-O'):prefix+(take?'x':'')+coord(j)+(p?'='+p:'')
 return text+(check(next)?replies.length?'+':'#':'')
}
// Negamax search with alpha-beta pruning.
const value={p:100,n:320,b:335,r:500,q:910,k:20000}
function evaluate(g){
 let total=0
 g.b.forEach((p,i)=>{
  if(!p)return
  let s=side(p),t=p.toLowerCase(),center=7-Math.abs(file(i)-3.5)-Math.abs(rank(i)-3.5)
  let bonus=t==='p'?(s===1?6-rank(i):rank(i)-1)*7+center*3:t==='k'?-center*5:t==='n'||t==='b'?center*8:center
  total+=s*(value[t]+bonus)
 })
 return total*g.turn
}
function search(g,depth,alpha,beta){
 if(!depth){
  if(check(g)&&!moves(g).length)return -50000
  return evaluate(g)
 }
 let list=moves(g)
 if(!list.length)return check(g)?-50000-depth:0
 if(dead(g.b)||g.quiet>=100)return 0
 list.sort((a,b)=>Number(!!g.b[b.j])-Number(!!g.b[a.j]))
 let best=-Infinity
 for(let m of list){
  best=Math.max(best,-search(play(g,m),depth-1,-beta,-alpha))
  alpha=Math.max(alpha,best)
  if(alpha>=beta)break
 }
 return best
}
function choose(g,list,level){
 let best=-Infinity,pick
 for(let m of list){
  let child=play(g,m),score=-search(child,level-1,-Infinity,Infinity)
  if(level===1&&!moves(child).length)score=check(child)?50000:0
  score+=Math.random()*[0,160,32,12][level]
  if(score>best){best=score;pick=m}
 }
 return pick
}
const $=id=>document.getElementById(id)
// A pixel-art landscape drawn locally, with no image downloads.
function sky(){
 const c=document.querySelector('canvas'),ctx=c.getContext('2d'),w=c.width=Math.ceil(innerWidth/3),h=c.height=Math.ceil(innerHeight/3)
 let seed=65,rand=()=> (seed=seed*16807%2147483647)/2147483647
 let grad=ctx.createLinearGradient(0,0,0,h)
 ;['#12112d','#352762','#864b8f','#ef9087','#382550'].forEach((v,i)=>grad.addColorStop(i/4,v))
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 for(let i=0;i<w*h/250;i++){
  let x=Math.floor(rand()*w),y=Math.floor(rand()*h*.59)
  ctx.fillStyle=rand()>.5?'#ffeabf':'#a285c2';ctx.fillRect(x,y,1,1)
  if(rand()<.06){ctx.fillRect(x-1,y,3,1);ctx.fillRect(x,y-1,1,3)}
 }
 ctx.fillStyle='#ffe2aa'
 for(let x=-18;x<=18;x++)for(let y=-18;y<=18;y++)
 if(x*x+y*y<=324&&(x-8)**2+(y+6)**2>260)ctx.fillRect(Math.floor(.91*w)+x,Math.floor(.23*h)+y,1,1)
 ;['#674178','#492f68','#302351','#201939','#120f29'].forEach((color,d)=>{
  ctx.fillStyle=color
  for(let x=0;x<w;x++){
   let y=Math.floor(h*(.54+d*.09+.062*Math.sin(x/32+d*5)+.03*Math.cos(x/13+d)+.016*Math.sin(x/5))+rand()*2)
   ctx.fillRect(x,y,1,h)
   if(d>=2&&rand()<.19){
    let size=Math.floor(rand()*d*8+5)
    for(let a=0;a<size;a++){
     let b=Math.floor(a*.17*(1+a%7/12))
     ctx.fillRect(x-b,y-size+a,2*b+1,2)
    }
   }
  }
 })
}
sky();window.addEventListener('resize',sky)
const shapes={
 p:'<path d="M15 38Q15 32 20 29L22 21A9 9 0 1 1 32 21L34 29Q39 32 39 38Z"/><path d="M20 24H34"/>',
 r:'<path d="M14 38L18 31V19L13 15V6H20V12H24V6H30V12H34V6H41V15L36 19V31L40 38Z"/><path d="M18 20H36M18 31H36"/>',
 n:'<path d="M12 38Q13 32 24 26L27 19L16 25Q10 26 9 20L17 10L18 4L25 8Q43 9 41 38Z"/><path d="M27 12Q36 17 35 32M18 15L20 14M12 21L13 20"/>',
 b:'<path d="M12 38Q14 32 23 29Q7 21 27 6Q47 21 31 29Q40 32 42 38Z"/><circle cx="27" cy="6" r="3"/><path d="M31 11L24 21M21 29H33"/>',
 q:'<path d="M16 38L16 32L7 13L20 23L27 8L34 23L47 13L38 32V38Z"/><circle cx="7" cy="13" r="3"/><circle cx="27" cy="8" r="3"/><circle cx="47" cy="13" r="3"/><path d="M16 31Q27 27 38 31"/>',
 k:'<path d="M27 3V16M21 8H33" stroke-width="4"/><path d="M16 38V32C-1 12 18 8 27 19C36 8 55 12 38 32V38Z"/><path d="M27 19V28M16 32Q27 27 38 32"/>'
}
function art(p,gold=false){
 let white=side(p)===1,fill=gold?'#ffce79':white?'#fffae9':'#29203e',edge=white?'#2a1d41':'#151026'
 let shape=shapes[p.toLowerCase()]+'<path d="M14 37H40L45 44V48H9V44Z"/><path d="M11 44H43"/>'
 return '<svg aria-hidden="true" viewBox="0 0 54 54" stroke-linejoin="round" stroke-linecap="round"><g fill="'+fill+'" stroke="'+edge+'" stroke-width="2.7">'+shape+'</g>'+(!white?'<g fill="'+fill+'" stroke="#b3a2d3" stroke-width="1.05">'+shape+'</g>':'')+'</svg>'
}
document.querySelector('.logo').innerHTML=art('N',true)
const names={k:'king',q:'queen',b:'bishop',n:'knight',p:'pawn',r:'rook'}
const who=s=>s===1?'White':'Black'
let g=start(),list=moves(g),historyStack=[],keys=[key(g,list)],selected=-1,tip=null,over='',human=1,difficulty=2,flipped=false,timer,sound=true,context
const cpu=()=>human&&g.turn!==human
function clickSound(capture){
 if(!sound||!window.AudioContext)return
 context??=new AudioContext()
 let o=context.createOscillator(),a=context.createGain(),t=context.currentTime
 o.frequency.value=capture?460:730;o.frequency.exponentialRampToValueAtTime(95,t+.06)
 a.gain.value=.13;a.gain.exponentialRampToValueAtTime(.001,t+.08)
 o.connect(a);a.connect(context.destination);o.start();o.stop(t+.09)
}

// Refresh the board, player panels and move list from the current position.
function render(){
 let last=historyStack[historyStack.length-1]?.m,checked=check(g)
 $('mode').textContent=human?'Computer • '+['','Easy','Medium','Hard'][difficulty]:'Local • 2 players'
 $('status').textContent=over||(cpu()?'Thinking…':human?'Your move':who(g.turn)+' to move')+(!over&&checked?' • Check':'')
 for(let [id,s] of [['topPlayer',flipped?1:-1],['bottomPlayer',flipped?-1:1]]){
  let el=$(id),name=human?s===human?'You':'Computer':who(s)
  el.classList.toggle('active',!over&&g.turn===s)
  let score=g.b.reduce((v,p)=>p?v+side(p)*({p:1,n:3,b:3,r:5,q:9,k:0}[p.toLowerCase()]):v,0)*s
  el.innerHTML='<div class="avatar">'+art(s===1?'K':'k')+'</div><div><strong>'+name+'</strong><small>'+(human?who(s):s===1?'Player 1':'Player 2')+(score>0?'  +'+score:'')+'</small></div>'
 }
 let focused=document.activeElement?.closest('.square')?.dataset.i
 let html=''
 for(let a=0;a<64;a++){
  let i=flipped?63-a:a,p=g.b[i],square=coord(i),dest=list.some(m=>m.i===selected&&m.j===i)
  let cls='square'+((file(i)+rank(i))%2?' dark':'')+(last&&(last.i===i||last.j===i)?' last':'')+(selected===i||tip?.j===i?' selected':'')+(dest?' target'+(p?' take':''):'')+(checked&&p===(g.turn===1?'K':'k')?' danger':'')
  let label=square+(p?' '+who(side(p))+' '+names[p.toLowerCase()]:'')+(dest?' legal destination':'')
  html+='<button class="'+cls+'" data-i="'+i+'" aria-label="'+label+'">'+(!file(a)?'<i>'+square[1]+'</i>':'')+(rank(a)===7?'<b>'+square[0]+'</b>':'')+(p?art(p):'')+'</button>'
 }
 $('board').innerHTML=html
 if(focused!=null)$('board').querySelector('[data-i="'+focused+'"]').focus({preventScroll:true})
 let log=''
 historyStack.forEach(({san},i)=>{
  if(i%2===0)log+='<div><span>'+(1+i/2)+'.</span>'
  log+=(i===historyStack.length-1?'<strong>'+san+'</strong>':'<b>'+san+'</b>')
  if(i%2||i===historyStack.length-1)log+='</div>'
 })
 $('log').innerHTML=log||'<p>Moves will appear here.</p>'
 $('log').scrollTop=$('log').scrollHeight
 $('undo').disabled=historyStack.length<=(human===-1?1:0)
 $('hint').disabled=!!over||!!cpu()
}

// Check for game end before scheduling the computer response.
function update(){
 selected=-1;tip=null;clearTimeout(timer)
 let k=keys[keys.length-1]
 over=!list.length?check(g)?who(-g.turn)+' wins by checkmate':'Stalemate':dead(g.b)?'Draw • insufficient material':g.quiet>=100?'Draw • 50 moves':keys.filter(x=>x===k).length>=3?'Draw • repetition':''
 render()
 if(over){
  $('winner').textContent=over;$('result').showModal()
 }else if(cpu())timer=setTimeout(()=>commit(choose(g,list,difficulty)),420)
}
function commit(m){
 let next=play(g,m),replies=moves(next),san=notation(g,m,list,next,replies)
 historyStack.push({g,m,san});g=next;list=replies;keys.push(key(g,list))
 update();clickSound(san.includes('x'))
}

// Handle square selection and ask which piece a pawn should become.
function select(i){
 if(cpu()||over)return
 let targets=list.filter(m=>m.i===selected&&m.j===i)
 if(targets.length>1){
  $('promote').replaceChildren()
  for(let m of targets){
   let btn=document.createElement('button')
   btn.innerHTML=art(g.turn===1?m.p:m.p.toLowerCase());btn.setAttribute('aria-label',names[m.p.toLowerCase()])
   btn.onclick=()=>{$('promotion').close();commit(m)}
   $('promote').append(btn)
  }
  $('promotion').showModal()
 }else if(targets.length)commit(targets[0])
 else{selected=selected!==i&&side(g.b[i])===g.turn?i:-1;tip=null;render()}
}
$('board').onkeydown=e=>{
 let square=e.target.closest('.square')
 if(!square)return
 if(e.key==='Escape'){selected=-1;tip=null;render();return}
 let delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key]
 if(!delta)return
 e.preventDefault()
 let index=+square.dataset.i,dest=index+(flipped?-delta:delta)
 if(dest>=0&&dest<64&&Math.abs(file(dest)-file(index))<2){
  $('board').querySelector('[data-i="'+dest+'"]').focus()
 }
}
let drag=null
$('board').onpointerdown=e=>{
 let btn=e.target.closest('button')
 if(!btn||e.button!==0||cpu()||over)return
 let i=+btn.dataset.i
 if(side(g.b[i])!==g.turn)return
 drag={i,x:e.clientX,y:e.clientY,btn}
}
window.onpointermove=e=>{
 if(!drag)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>6||drag.moving){
  drag.moving=true;drag.btn.style.zIndex=3
  drag.btn.querySelector('svg').style.transform='translate('+dx+'px,'+dy+'px)'
 }
}
window.onpointercancel=()=>{drag=null;render()}
window.onpointerup=e=>{
 let d=drag;drag=null
 if(!d?.moving)return
 let btn=document.elementFromPoint(e.clientX,e.clientY)?.closest('.square')
 selected=d.i;tip=null;render()
 if(btn&&+btn.dataset.i!==selected)select(+btn.dataset.i)
}
$('board').onclick=e=>{let btn=e.target.closest('.square');if(btn)select(+btn.dataset.i)}
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';clickSound(false)}
$('flip').onclick=()=>{flipped=!flipped;render()}
$('hint').onclick=()=>{tip=choose(g,list,3);selected=tip.i;render();$('status').textContent=coord(tip.i)+' → '+coord(tip.j)}
$('undo').onclick=()=>{
 do{g=historyStack.pop().g;keys.pop()}while(cpu()&&historyStack.length)
 list=moves(g);update()
}
$('opponent').onchange=()=>{$('options').hidden=$('opponent').value==='0'}
$('newGame').onclick=()=>{clearTimeout(timer);$('settings').showModal()}
$('settings').onclose=()=>{if(cpu()&&!over)update()}
$('form').onsubmit=e=>{
 e.preventDefault();human=+$('opponent').value*+$('color').value;difficulty=+$('level').value
 flipped=human===-1;g=start();list=moves(g);keys=[key(g,list)];historyStack=[]
 $('settings').close();update()
}
update()
