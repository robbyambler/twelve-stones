'use strict';
/* ---------- settings you may want to change ---------- */
const MAX_PLAYERS=8, ROOM='twelve-stones-v1-';
const PEER_URLS=['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
/* the browser refuses the file if a CDN ever serves anything else. Update it with the version: openssl dgst -sha384 -binary peerjs.min.js | openssl base64 -A */
const PEER_SRI='sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const CATS=[
 {name:'Beginnings',stone:'ruby',many:'rubies',about:'Genesis to Deuteronomy'},
 {name:'Judges & Kings',stone:'topaz',many:'topazes',about:'Joshua to Esther'},
 {name:'Poets & Prophets',stone:'emerald',many:'emeralds',about:'Job to Malachi'},
 {name:'Life of Jesus',stone:'turquoise',many:'turquoises',about:'The Gospels'},
 {name:'Early Church',stone:'sapphire',many:'sapphires',about:'Acts to Revelation'},
 {name:'Places & Nations',stone:'amethyst',many:'amethysts',about:'Across the whole Bible'}];
const HEX=['#c4213b','#f0ae1f','#0e7c55','#45c4cb','#2b55d9','#7d3bb3'];
const ANY=6, AGAIN=7;
const TRACK=[ANY,0,1,2,3,4,ANY,5,0,AGAIN,1,2,ANY,3,4,5,0,1,ANY,2,3,AGAIN,4,5];
const QS=document.getElementById('questions').textContent.trim().split(/^#.*$/m).map(b=>b.trim()).filter(Boolean)
  .map(b=>b.split('\n').map(l=>l.split('|').map(s=>s.trim().replace(/'/g,'’').replace(/"([^"]*)"/g,'“$1”'))).filter(l=>l.length===6));

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rnd=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const store=(area,k,v)=>{try{const s=window[area];if(v===undefined)return JSON.parse(s.getItem(k));v===null?s.removeItem(k):s.setItem(k,JSON.stringify(v))}catch(e){return null}};
const LS=(k,v)=>store('localStorage','twelve-'+k,v), SS=(k,v)=>store('sessionStorage','twelve-'+k,v);
const newId=()=>Array.from({length:10},()=>rnd(36).toString(36)).join('');
const cleanName=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,14);
const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
const me=SS('me')||newId(); SS('me',me);
const myKey=SS('key')||newId(); SS('key',myKey);
const okId=s=>typeof s==='string'&&/^[a-z0-9]{10}$/.test(s);

/* ---------- motion. Classes starting fx- play once: draw$ ignores them when deciding to re-render ---------- */
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fxSeen=new Set(), once=k=>!fxSeen.has(k)&&!!fxSeen.add(k);
function confetti(n){if(calm)return;let L=$('#fx');if(!L){L=document.createElement('div');L.id='fx';document.body.append(L)}
  const W=innerWidth,H=innerHeight;
  for(let i=0;i<n;i++){const e=document.createElement('i'),x=(Math.random()-.5)*W*1.1,top=-(H*.35+Math.random()*H*.45),r=Math.random()*900-450;
    e.style.background=HEX[i%6];L.append(e);
    e.animate([{transform:'translate(0,0) rotate(0)'},{transform:`translate(${x*.7}px,${top}px) rotate(${r*.5}deg)`,offset:.45},{transform:`translate(${x}px,${top*.2}px) rotate(${r}deg)`,opacity:0}],
      {duration:1500+Math.random()*700,easing:'cubic-bezier(.15,.7,.45,1)',delay:Math.random()*120}).onfinish=()=>e.remove()}}
const bump=(el,frames,ms)=>{if(el&&!calm)el.animate(frames,{duration:ms,easing:'cubic-bezier(.3,1.5,.5,1)'})};

/* ---------- stones ---------- */
const P=(n,r,rot=0)=>Array.from({length:n},(_,i)=>{const a=(rot+i*360/n)*Math.PI/180;return[50+r*Math.sin(a),50-r*Math.cos(a)]});
const CUT=[P(8,50,22.5),[[50,0],[96,50],[50,100],[4,50]],[[24,0],[76,0],[94,18],[94,82],[76,100],[24,100],[6,82],[6,18]],
  P(14,48),P(6,50),[[34,6],[66,6],[98,74],[84,96],[16,96],[2,74]]];
function gem(c,ghost){
  const o=CUT[c],k=c===5?[50,60]:[50,50],n=o.map(([x,y])=>[k[0]+(x-k[0])*.56,k[1]+(y-k[1])*.56]),p=a=>a.map(q=>q.map(v=>v.toFixed(1)).join()).join(' ');
  if(ghost)return`<svg class="gem" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${p(o)}" fill="none" stroke="#6b4c0c" stroke-width="7" stroke-linejoin="round"/></svg>`;
  let f='';
  o.forEach((a,i)=>{const j=(i+1)%o.length,b=o[j],mx=(a[0]+b[0])/2-50,my=(a[1]+b[1])/2-50,l=(-mx*.5-my*.86)/Math.hypot(mx,my);
    f+=`<polygon points="${p([a,b,n[j],n[i]])}" fill="${l>0?'#fff':'#000'}" fill-opacity="${(Math.abs(l)*(l>0?.42:.34)).toFixed(2)}"/>`});
  return`<svg class="gem" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${p(o)}" fill="${HEX[c]}"/>${f}<polygon points="${p(n)}" fill="#fff" fill-opacity=".1"/></svg>`;
}
const need=g=>g/6;
/* socket i holds category i%6; the 12-stone game uses two sockets per category */
function plate(st,goal,anim){
  let left=[...st],h='';
  for(let i=0;i<goal;i++){const c=i%6,has=left[c]>0;if(has)left[c]--;
    h+=`<i class="${has?'':'empty'}">${has&&anim?`<div class="set" style="--n:${i}">${gem(c)}</div>`:gem(c,!has)}</i>`}
  const t=st.reduce((a,b)=>a+b,0);
  return`<div class="plate${goal===6?' six':''}" role="img" aria-label="${t} of ${goal} stones set">${h}</div>`;
}
const total=p=>p.st.reduce((a,b)=>a+b,0), full=(p,g)=>total(p)>=g;

/* ================= HOST: the only copy of the rules ================= */
let S=null, X=null, K={keys:{},kicked:[]}, conns={}, seen={}, timer=0, hosting=false;
const byId=id=>S.players.find(p=>p.id===id), cur=()=>S.players[S.turn], up=p=>p.local||p.on;
function mkPlayer(id,name,local){return{id,name,local:!!local,on:true,pos:0,st:[0,0,0,0,0,0],right:0,asked:0}}
function uniq(n){n=n||'Player';let k=n,i=2;while(S.players.some(p=>p.name.toLowerCase()===k.toLowerCase()))k=n.slice(0,12)+' '+i++;return k}
function hostNew(name){
  hosting=true;conns={};
  S={code:Array.from({length:4},()=>'BCDFGHJKLMNPQRSTVWXZ'[rnd(20)]).join(''),host:me,phase:'lobby',turn:0,players:[],set:{goal:6,secs:30,steal:true},rolls:0,moves:0,qs:0};
  X={}; K={keys:{},kicked:[]}; S.players.push(mkPlayer(me,name)); SS('hosting',1); openRoom(false); push();
}
function hostResume(){
  const s=LS('host');if(!s)return false;
  hosting=true;S=s.S;X=s.X;K=s.K||{keys:{},kicked:[]};S.host=me;
  const h=S.players.find(p=>p.id===s.me);if(h)h.id=me;
  remap(s.me,me);
  S.players.forEach(p=>{if(p.id!==me&&!p.local)p.on=false});
  SS('hosting',1);openRoom(true);
  if(S.phase==='moving')timer=setTimeout(land,300);
  if(S.phase==='question')arm(); push(); return true;
}
/* a player's id changed (rejoined from a new tab): update every place that names them */
function remap(o,n){
  if(S.q&&X.elig)S.q.elig=X.elig;
  if(o===n)return;
  if(S.picker===o)S.picker=n;if(S.winner===o)S.winner=n;if(S.res&&S.res.got===o)S.res.got=n;if(S.mv&&S.mv.id===o)S.mv.id=n;
  if(X.ans&&X.ans[o]){X.ans[n]=X.ans[o];delete X.ans[o]}
  if(X.elig)X.elig=X.elig.map(i=>i===o?n:i);
  if(S.q){if(X.elig)S.q.elig=X.elig;if(X.ans)S.q.done=Object.keys(X.ans);if(S.q.picks&&o in S.q.picks){S.q.picks[n]=S.q.picks[o];delete S.q.picks[o]}}
  delete K.keys[o];
}
/* once the turn player has answered (or dropped), the others get at most 8 more seconds */
function capTime(){if(S.phase!=='question'||!(X.ans[cur().id]||!up(cur())))return;const cap=Date.now()+8000;if(!X.ends||X.ends>cap){X.ends=cap;S.q.span=8000}arm()}
function push(){
  LS('host',{S,X,K,me,at:Date.now()});
  const v={...S}; if(S.q){v.q={...S.q,left:X.ends?Math.max(0,X.ends-Date.now()):null}}
  const m={t:'state',v};
  Object.values(conns).forEach(c=>{try{c.send(m)}catch(e){}});
  receive(JSON.parse(JSON.stringify(v)));
}
function handle(from,m){
  if(!S||!m||typeof m!=='object')return;
  let id=from; if(m.as&&from===me){const g=byId(m.as);if(g&&g.local)id=g.id}
  const p=byId(id), mine=S.phase!=='lobby'&&cur()&&cur().id===id, host=from===me;
  if(!p)return;
  switch(m.t){
    case'set': if(host&&S.phase==='lobby'){if([6,12].includes(m.goal))S.set.goal=m.goal;if([0,20,30,45].includes(m.secs))S.set.secs=m.secs;if(typeof m.steal==='boolean')S.set.steal=m.steal;push()}break;
    case'guest': if(host&&S.phase==='lobby'&&S.players.length<MAX_PLAYERS){S.players.push(mkPlayer(newId(),uniq(cleanName(m.name)),true));push()}break;
    case'kick': if(host&&S.phase==='lobby'&&m.id!==me){const c=conns[m.id];if(c){try{c.send({t:'bye',why:'The host removed you from this game.'})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},600);delete conns[m.id]}
      if(!byId(m.id)?.local&&!K.kicked.includes(m.id))K.kicked.push(m.id);S.players=S.players.filter(q=>q.id!==m.id);push()}break;
    case'start': if(host&&S.phase==='lobby'){S.players=shuffle(S.players);S.players.forEach(q=>Object.assign(q,{pos:0,st:[0,0,0,0,0,0],right:0,asked:0}));S.turn=-1;S.winner=null;nextTurn()}break;
    case'roll': if(mine&&S.phase==='roll'){S.die=1+rnd(6);S.rolls++;S.phase='move';push()}break;
    case'move': if(mine&&S.phase==='move'&&(m.d===1||m.d===-1)){p.pos=(p.pos+m.d*S.die+24)%24;S.mv={n:++S.moves,id:p.id,d:m.d,k:S.die};S.phase='moving';push();clearTimeout(timer);timer=setTimeout(land,S.die*180+450)}break;
    case'cat': if(id===S.picker&&(S.phase==='pick'||S.phase==='final')&&m.c>=0&&m.c<6&&Number.isInteger(m.c))ask(m.c,S.phase==='final');break;
    case'ans': if(S.phase==='question'&&m.q===S.q.id&&X.elig.includes(id)&&!X.ans[id]&&Number.isInteger(m.i)&&m.i>=0&&m.i<4){
      X.ans[id]={i:m.i,at:Date.now()};S.q.done=Object.keys(X.ans);
      const waiting=X.elig.filter(e=>!X.ans[e]&&up(byId(e)));
      if(!waiting.length)return reveal();
      capTime();push()}break;
    case'next': if((mine||host)&&S.phase==='reveal'){if(S.res.won){S.phase='over';S.winner=cur().id;push()}else if(S.res.again){S.phase='roll';S.q=null;push()}else nextTurn()}break;
    case'skip': if(host&&!['lobby','over'].includes(S.phase))nextTurn();break;
    case'end': if(host){S.phase='over';S.winner=null;S.q=null;clearTimeout(timer);push()}break;
    case'again': if(host&&S.phase==='over'){S.phase='lobby';S.q=null;S.players=S.players.filter(up);push()}break;
  }
}
function nextTurn(){
  clearTimeout(timer);S.q=null;S.die=0;S.picker=null;
  const n=S.players.length;
  for(let i=1;i<=n;i++){const k=(S.turn+i+n)%n;if(up(S.players[k])){S.turn=k;break}}
  const p=cur();
  if(full(p,S.set.goal)){
    S.phase='final';S.picker=null;
    for(let i=1;i<n;i++){const o=S.players[(S.turn+i)%n];if(up(o)){S.picker=o.id;break}}
    if(!S.picker)return ask(rnd(6),true);
  }else S.phase='roll';
  push();
}
function land(){
  if(S.phase!=='moving')return;
  const t=TRACK[cur().pos];
  if(t===AGAIN){S.phase='roll';S.note='again';push();S.note=null}
  else if(t===ANY){S.phase='pick';S.picker=cur().id;push()}
  else ask(t,false);
}
function draw(c){
  const used=LS('used')||{};let u=(used[c]||[]).filter(i=>i<QS[c].length);
  if(u.length>=QS[c].length)u=u.slice(-5);
  const free=QS[c].map((_,i)=>i).filter(i=>!u.includes(i)),i=free[rnd(free.length)];
  u.push(i);used[c]=u;LS('used',used);return QS[c][i];
}
function ask(c,final){
  const r=draw(c),o=shuffle(r.slice(1,5)),p=cur();
  X={ans:{},right:o.indexOf(r[1]),ref:r[5],ends:S.set.secs?Date.now()+S.set.secs*1000+600:0};
  X.elig=[p.id].concat(final||!S.set.steal?[]:S.players.filter(q=>q!==p&&!q.local&&q.on&&!(p.local&&q.id===me)).map(q=>q.id));
  S.q={id:++S.qs,c,text:r[0],opts:o,final,done:[],elig:X.elig,span:S.set.secs*1000||null};
  S.phase='question';S.picker=null;
  if(!X.elig.some(e=>up(byId(e))))return reveal();
  push();arm();
}
function arm(){clearTimeout(timer);if(X.ends)timer=setTimeout(reveal,Math.max(0,X.ends-Date.now())+350)}
function reveal(){
  if(S.phase!=='question')return;clearTimeout(timer);
  const p=cur(),c=S.q.c,cap=need(S.set.goal),a=X.ans[p.id],ok=!!a&&a.i===X.right;
  p.asked++;if(ok)p.right++;
  const res={ok,late:!a};
  if(S.q.final)res.won=ok;
  else if(ok){if(p.st[c]<cap){p.st[c]++;res.got=p.id}else res.again=true}
  else{const t=X.elig.filter(i=>i!==p.id&&X.ans[i]&&X.ans[i].i===X.right&&byId(i).st[c]<cap).sort((x,y)=>X.ans[x].at-X.ans[y].at)[0];
    if(t){byId(t).st[c]++;res.got=t}}
  S.res=res;S.q.right=X.right;S.q.ref=X.ref;X.ends=0;
  S.q.picks=Object.fromEntries(Object.entries(X.ans).map(([k,v])=>[k,v.i]));
  S.phase='reveal';push();
}

/* ================= CONNECTIONS (browser to browser, no database) ================= */
let fresh=false, peer=null, link=null, net='', netTry=0, joinInfo=null, lastMsg=0, joined=false, retryT=0;
function loadPeer(){
  if(window.Peer)return Promise.resolve();
  const get=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.integrity=PEER_SRI;s.crossOrigin='anonymous';s.onload=()=>window.Peer?ok():no();s.onerror=no;document.head.append(s)});
  return get(PEER_URLS[0]).catch(()=>get(PEER_URLS[1]));
}
function setNet(n){net=n;draw$()}
function openRoom(resume){
  if(peer){peer.destroy();peer=null}
  setNet('opening');const code=S.code;
  loadPeer().then(()=>{
    if(!hosting||S.code!==code)return;
    const p=peer=new Peer(ROOM+code);
    p.on('open',()=>{netTry=0;setNet('open')});
    p.on('connection',c=>{
      let id=null;
      c.on('data',m=>{
        if(!m||typeof m!=='object')return;
        if(m.t==='hello'&&!id){
          const nid=m.id,name=cleanName(m.name);if(!okId(nid)||!okId(m.key)||nid===me)return;
          if(K.kicked.includes(nid)){c.send({t:'bye',why:'The host removed you from this game.'});return}
          if(K.keys[nid]&&K.keys[nid]!==m.key)return;
          let q=byId(nid)||S.players.find(q=>!q.on&&!q.local&&q.name.toLowerCase()===name.toLowerCase());
          if(q&&q.local)return;
          if(q&&q.id!==nid){remap(q.id,nid);q.id=nid}
          if(!q){if(S.players.length>=MAX_PLAYERS){c.send({t:'bye',why:'This game is full. It holds '+MAX_PLAYERS+' players.'});return}
            q=mkPlayer(nid,uniq(name));S.players.push(q)}
          id=nid;K.keys[id]=m.key;const old=conns[id];conns[id]=c;if(old&&old!==c)try{old.close()}catch(e){}
          q.on=true;seen[id]=Date.now();push();
        }else if(id&&conns[id]===c){seen[id]=Date.now();if(m.t!=='pong')handle(id,{...m,as:null})}
      });
      c.on('close',()=>{if(id&&conns[id]===c)drop(id)});
    });
    p.on('disconnected',()=>{if(p===peer&&!p.destroyed){setNet('retry');setTimeout(()=>{if(p===peer&&!p.destroyed&&p.disconnected)p.reconnect()},2500)}});
    p.on('error',e=>{if(p!==peer)return;
      if(e.type==='unavailable-id'){
        if(!resume&&S.players.length===1&&S.phase==='lobby'){S.code=Array.from({length:4},()=>'BCDFGHJKLMNPQRSTVWXZ'[rnd(20)]).join('');push()}
        setNet('retry');setTimeout(()=>{if(p===peer)openRoom(resume)},resume?4000:300);
      }else if(['network','server-error','socket-error','socket-closed'].includes(e.type)){setNet('fail');if(netTry++<20)setTimeout(()=>{if(p===peer&&!p.open)openRoom(resume)},6000)}
      else if(e.type==='browser-incompatible')setNet('fail')});
  }).catch(()=>setNet('fail'));
}
function drop(id){delete conns[id];const p=byId(id);if(!p)return;p.on=false;
  if(S.phase==='question'&&!X.elig.some(e=>!X.ans[e]&&up(byId(e))))return reveal();
  capTime();
  if(S.phase==='final'&&S.picker===id){const o=S.players.find(q=>up(q)&&q!==cur());if(o)S.picker=o.id;else return ask(rnd(6),true)}
  push()}
setInterval(()=>{
  const now=Date.now();
  if(hosting&&S)Object.entries(conns).forEach(([id,c])=>{try{c.send({t:'ping'})}catch(e){}if(now-seen[id]>16000){try{c.close()}catch(e){}if(conns[id])drop(id)}});
  if(joined&&now-lastMsg>14000)rejoin();
},4000);

function join(code,name){
  joinInfo={code,name};hosting=false;netTry=0;LS('name',name);SS('join',joinInfo);screen='joining';connect();draw$();
}
function connect(){
  clearTimeout(retryT);const info=joinInfo;if(!info)return;
  if(peer){peer.destroy();peer=null}link=null;lastMsg=Date.now();
  const fail=why=>{if(joinInfo!==info)return;if(joined&&netTry++<12){retryT=setTimeout(rejoin,3000);return}
    const was=joined;leave();screen=was?'home':'join';formErr=was?'Lost the connection to game '+info.code+'. If the host still has it open, join again with the same name to keep your stones.':why;draw$()};
  loadPeer().then(()=>{
    if(joinInfo!==info)return;
    const p=peer=new Peer();
    if(!joined)retryT=setTimeout(()=>{if(p===peer)fail('Couldn’t reach that phone. Check that the host still has the game open, and try putting both phones on the same Wi-Fi.')},20000);
    p.on('open',()=>{if(p!==peer)return;fresh=true;
      const c=link=p.connect(ROOM+info.code,{reliable:true});
      c.on('open',()=>c.send({t:'hello',id:me,key:myKey,name:info.name}));
      c.on('data',m=>{if(c!==link||!m)return;lastMsg=Date.now();
        if(m.t==='ping')c.send({t:'pong'});
        else if(m.t==='bye'){const w=m.why;leave();screen='home';formErr=String(w);draw$()}
        else if(m.t==='state'){clearTimeout(retryT);joined=true;netTry=0;if(net!=='open')net='open';receive(m.v)}});
      c.on('close',()=>{if(c===link&&joinInfo)rejoin()});
    });
    p.on('error',e=>{if(p!==peer)return;fail(e.type==='peer-unavailable'?'No open game has the code '+info.code+'. Check the code with the host.':'Couldn’t connect. Check your internet connection and try again.')});
  }).catch(()=>fail('Couldn’t connect. Check your internet connection and try again.'));
}
function rejoin(){if(!joinInfo)return;setNet('retry');connect()}
function leave(){clearTimeout(retryT);clearTimeout(timer);joinInfo=null;joined=false;hosting=false;S=null;V=null;net='';link=null;conns={};if(peer){peer.destroy();peer=null}SS('join',null);SS('hosting',null);
  if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;awake();
  if(joined&&Date.now()-lastMsg>6000)rejoin();
  if(hosting&&peer&&peer.disconnected&&!peer.destroyed)peer.reconnect();
  if(hosting&&S){Object.keys(seen).forEach(k=>seen[k]=Date.now());push()}});
let lock=null;async function awake(){try{if(V&&navigator.wakeLock)lock=await navigator.wakeLock.request('screen')}catch(e){}}

/* ================= SCREENS ================= */
let V=null, screen='home', formErr='', shown={}, lastRoll=0, lastMove=0, rolling=false, qEnds=0, qSeen=0, myPick=null, lastTurn='';
const act=(t,d={})=>{const who=actor();const m={t,...d,as:who!==me?who:null};if(hosting){handle(me,m);return true}if(link&&link.open){link.send(m);return true}return false};
const vp=id=>V.players.find(p=>p.id===id);
const ctl=id=>!!id&&(id===me||(hosting&&vp(id)&&vp(id).local));
function actor(){if(!V||V.phase==='lobby')return me;const id=(V.phase==='pick'||V.phase==='final')?V.picker:V.players[V.turn]&&V.players[V.turn].id;return ctl(id)?id:me}
function receive(v){
  const first=!V;V=v;screen='game';
  if(v.q&&fresh&&v.phase==='question'&&!v.q.done.includes(actor()))myPick=null;
  fresh=false;
  if(v.q){if(v.q.id!==qSeen){qSeen=v.q.id;myPick=null}qEnds=v.q.left==null?0:Date.now()+v.q.left}
  if(v.phase==='reveal'&&v.q&&v.res&&(v.res.ok||v.res.got)&&once('cf'+v.code+v.q.id))setTimeout(()=>confetti(v.res.won?70:34),250);
  if(v.phase==='over'&&v.winner&&once('win'+v.code+v.qs))setTimeout(()=>confetti(110),300);
  if(first){awake();v.players.forEach(p=>shown[p.id]=p.pos);lastRoll=v.rolls;lastMove=v.moves}
  if(v.rolls!==lastRoll){lastRoll=v.rolls;rolling=true;setTimeout(()=>{rolling=false;draw$()},750)}
  if(v.mv&&v.moves!==lastMove&&v.phase==='moving'){lastMove=v.moves;walk(v.mv)}
  else if(v.phase!=='moving')v.players.forEach(p=>shown[p.id]=p.pos);
  v.players.forEach(p=>{if(shown[p.id]===undefined)shown[p.id]=p.pos});
  const tk=v.phase==='roll'?v.turn+'/'+v.qs:'';
  if(tk&&tk!==lastTurn&&ctl(v.players[v.turn].id)&&navigator.vibrate)try{navigator.vibrate(60)}catch(e){}
  if(tk)lastTurn=tk;
  draw$();
}
function walk(m){let k=m.k;(function step(){if(!V||k<=0)return;k--;shown[m.id]=(shown[m.id]+m.d+24)%24;pawns();
  const n=document.getElementById('pw-'+m.id);
  bump(n&&n.firstChild,[{transform:'none'},{transform:'translateY(-55%) scale(1.15)',offset:.45},{transform:'scale(1.12,.86)',offset:.85},{transform:'none'}],190);
  if(k)setTimeout(step,180);else bump(app.querySelector(`.tile[data-i="${shown[m.id]}"]`),[{transform:'none'},{transform:'scale(1.3) rotate(-4deg)'},{transform:'none'}],420)})()}
const cell=i=>i<7?[0,i]:i<13?[i-6,6]:i<19?[6,18-i]:[24-i,0];
const ini=n=>{const w=n.split(' ');return esc((w[1]?w[0][0]+w[1][0]:n.slice(0,2)).toUpperCase())};
const tok=p=>`<span class="tok${p.id===me?' me':''}${p.on||p.local?'':' off'}" aria-hidden="true">${ini(p.name)}</span>`;
const shareUrl=()=>/^https?:$/.test(location.protocol)&&window.top===window?location.origin+location.pathname+'#'+V.code:null;

function home(){
  const s=LS('host'),ok=s&&s.S&&!['over','lobby'].includes(s.S.phase)&&Date.now()-s.at<6*36e5;
  return`<div class="wrap home"><div>${plate([2,2,2,2,2,2],12,true)}</div>
  <div><h1>Twelve Stones</h1><p>Bible trivia around the board. Answer in every category and fill your breastpiece first.</p></div>
  <div class="stack">${formErr?`<div class="err" role="alert">${esc(formErr)}</div>`:''}
  ${ok?`<button class="btn gold" data-a="resume">Resume game ${esc(s.S.code)}</button>`:''}
  <button class="btn ${ok?'line':'gold'}" data-a="to-new">Start a game</button><button class="btn line" data-a="to-join">Join a game</button>
  <button class="text" data-a="rules">How to play</button></div></div>`;
}
function form(kind){
  const code=cleanCode(location.hash.slice(1));
  return`<div class="wrap"><button class="text" data-a="home" style="align-self:flex-start;margin-left:-10px">Back</button>
  <form class="form sec" data-f="${kind}"><h1 style="font-size:40px">${kind==='new'?'Start a game':'Join a game'}</h1>
  ${formErr?`<div class="err" role="alert">${esc(formErr)}</div>`:''}
  ${kind==='join'?`<div><label for="code">Game code</label><input class="field code-in" id="code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" placeholder="ABCD" value="${esc(code)}" required></div>`:''}
  <div><label for="name">Your name</label><input class="field" id="name" name="name" maxlength="14" autocomplete="given-name" value="${esc(LS('name')||'')}" required></div>
  <button class="btn">${kind==='new'?'Start a game':'Join a game'}</button></form></div>`;
}
function lobby(){
  const h=hosting,u=h&&shareUrl(),m=u&&qrMatrix(u),s=V.set;
  let path='';if(m)m.forEach((r,y)=>r.forEach((b,x)=>{if(b)path+=`M${x} ${y}h1v1h-1z`}));
  const st={opening:'Opening the room…',open:'Friends can join from their own phones.',retry:'Reconnecting the room…',fail:'Can’t open the room online. You can still play by passing this phone around.'}[net]||'';
  const seg=(k,arr)=>`<div class="seg">${arr.map(([v,l])=>`<button data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${s[k]===v}">${l}</button>`).join('')}</div>`;
  return`<div class="wrap"><div class="room"><div><small>Game code</small><b>${esc(V.code)}</b><small>${h?st:'You’re in.'}</small></div>
  ${m?`<div class="qr"><svg viewBox="0 0 ${m.length} ${m.length}" shape-rendering="crispEdges" role="img" aria-label="QR code to join"><path d="${path}" fill="#141b4d"/></svg></div>`:'<span></span>'}
  ${u?'<button class="btn" data-a="share">Send invite link</button>':''}</div>
  <div class="sec"><h2>${V.players.length===1?'1 player':V.players.length+' players'}</h2>
  ${V.players.map(p=>`<div class="who${once('who'+V.code+p.id)?' fx-new':''}">${tok(p)}<span>${esc(p.name)}</span><small>${p.id===V.host?'Host':p.local?(h?'This phone':'On host’s phone'):p.on?'':'Offline'}</small>${h&&p.id!==me?`<button class="text" data-a="kick" data-v="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button>`:''}</div>`).join('')}
  ${h&&V.players.length<MAX_PLAYERS?'<button class="text" style="margin-left:-10px;color:var(--blue)" data-a="guest">Add someone on this phone</button>':''}</div>
  ${h?`<div class="sec"><h2>Game settings</h2><div class="opt"><span>Stones to win</span>${seg('goal',[[6,'6'],[12,'12']])}</div>
  <div class="opt"><span>Answer time</span>${seg('secs',[[20,'20s'],[30,'30s'],[45,'45s'],[0,'Off']])}</div>
  <div class="opt"><span>Steal missed stones</span>${seg('steal',[[true,'On'],[false,'Off']])}</div></div>
  <div class="foot"><button class="btn" data-a="start">${V.players.length===1?'Play solo':'Start with '+V.players.length+' players'}</button></div>`
  :`<div class="sec"><h2>Waiting for ${esc(vp(V.host)?vp(V.host).name:'the host')} to start</h2><p class="note">${+s.goal} stones to win. ${s.secs?+s.secs+' seconds per question.':'No time limit.'} ${s.steal?'Miss a question and someone can steal the stone.':''}</p></div>
  <div class="foot"><button class="btn line" data-a="leave">Leave game</button></div>`}</div>`;
}
const tname=t=>t===ANY?'Any category':t===AGAIN?'Roll again':CATS[t].name;
const DIE=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function game(){
  const p=V.players[V.turn],mine=ctl(p.id),canMove=V.phase==='move'&&!rolling,pick=canMove&&mine;
  const dest={};if(canMove){dest[(p.pos+V.die)%24]=1;dest[(p.pos-V.die+24)%24]=-1}
  const tiles=TRACK.map((t,i)=>{const[r,c]=cell(i),d=dest[i],go=d&&pick;
    return`<${go?'button':'div'} class="tile ${t===ANY?'any':t===AGAIN?'again':'k'+t}${d?' pick':''}" data-i="${i}" style="grid-area:${r+1}/${c+1};--i:${i}" ${go?`data-a="move" data-v="${d}" aria-label="Move to ${esc(tname(t))}"`:''}>${t===ANY?'<span>Any</span>':t===AGAIN?'Roll<br>again':gem(t)}</${go?'button':'div'}>`}).join('');
  const deal=once('deal'+V.code+':'+gameNo), sk=[V.phase,V.turn,V.rolls,V.qs,rolling].join('/'), pop=sk!==lastSay;lastSay=sk;
  const who=p.id===me?'Your turn':esc(p.name)+'’s turn', nm=p.id===me?'You':esc(p.name);
  let say='';
  if(V.phase==='roll')say=`<h2${p.id===me||mine?' class="me"':''}>${who}</h2>${V.note==='again'?'<p>Landed on Roll again.</p>':''}${mine?'<button class="btn gold" data-a="roll">Roll the die</button>':`<p>${up$(p)?'Waiting for the roll.':esc(p.name)+' lost connection.'}</p>`}`;
  else if(V.phase==='move'&&rolling)say=`<h2>Rolling…</h2>`;
  else if(V.phase==='move'){
    const way=d=>{const t=TRACK[(p.pos+d*V.die+24)%24],cap=need(V.set.goal),own=t<6&&p.st[t]>=cap;
      return`<${mine?'button':'div'} class="way k${t}" ${mine?`data-a="move" data-v="${d}"`:''}><span>${esc(tname(t))}</span><small>${t<6?(own?'Already full: roll again':'For '+(CATS[t].stone[0].match(/[aeiou]/)?'an ':'a ')+CATS[t].stone):t===ANY?'You choose':'Free roll'}</small></${mine?'button':'div'}>`};
    say=`<h2>${mine?'Choose where to land':esc(p.name)+' rolled '+V.die}</h2><div class="ways">${way(-1)}${way(1)}</div>`}
  else if(V.phase==='moving')say=`<h2>${nm} moved ${V.die}</h2>`;
  else if(V.phase==='pick'||V.phase==='final'){
    const f=V.phase==='final',k=vp(V.picker),m=ctl(V.picker);
    say=m?`<h2>${f?(k.local||k.id!==me?esc(k.name)+', pick':'Pick')+' '+esc(p.name)+'’s final category':'Choose any category'}</h2>${cats(f?null:p)}`
      :`<h2>${f?(p.id===me?'Your breastpiece is full':esc(p.name)+'’s breastpiece is full'):esc(p.name)+' can choose any category'}</h2><p>${f&&k?esc(k.name)+' is picking the final category. '+(p.id===me?'Answer it to win.':''):''}</p>`}
  return`<div class="wrap game"><div class="strip">${V.players.map((q,i)=>{let l=[...q.st],d='';for(let j=0;j<V.set.goal;j++){const c=j%6;d+=l[c]>0?`<i style="background:${HEX[c]}"></i>`:'<i></i>';if(l[c]>0)l[c]--}
    return`<div class="chip${i===V.turn?' turn':''}">${tok(q)}<b>${esc(q.name)}</b><span class="dots" role="img" aria-label="${total(q)} of ${V.set.goal} stones">${d}</span></div>`}).join('')}
    <button class="menu" data-a="menu" aria-label="Game menu"><svg width="22" height="16" viewBox="0 0 22 16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M2 2h18M2 8h18M2 14h18"/></svg></button></div>
  <div class="board${deal?' fx-deal':''}">${tiles}<div class="mid${V.set.goal===6?' stack6':''}"><b class="whose">${p.id===me?'Your':esc(p.name)+'’s'} breastpiece</b>${plate(p.st,V.set.goal)}<div class="die${rolling?' roll':''}${V.die?'':' idle'}" role="img" aria-label="${V.die?'Rolled '+(+V.die):'Die'}">${Array.from({length:9},(_,i)=>`<i class="${DIE[V.die||5].includes(i)?'on':''}"></i>`).join('')}</div></div><div id="pawns"></div></div>
  <div class="say${pop?' fx-pop':''}" aria-live="polite">${say}</div></div>${V.q&&(V.phase==='question'||V.phase==='reveal')?question():''}`;
}
const up$=p=>p.on||p.local;
const cats=p=>`<div class="six-pick">${CATS.map((c,i)=>`<button class="k${i}" data-a="cat" data-v="${i}">${gem(i)}<span>${esc(c.name)}${p&&p.st[i]>=need(V.set.goal)?'<small>Already full</small>':''}</span></button>`).join('')}</div>`;
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Correct"><path d="M4 13l5 5L20 6"/></svg>',
 CROSS='<svg viewBox="0 0 24 24" fill="none" stroke="#c4213b" stroke-width="3.4" stroke-linecap="round" role="img" aria-label="Your answer, incorrect"><path d="M5 5l14 14M19 5L5 19"/></svg>';
let qAnim=0, lastSay='', gameNo=0;
function question(){
  const q=V.q,p=V.players[V.turn],rev=V.phase==='reveal',as=actor(),can=q.elig.includes(as)&&!rev,done=q.done.includes(as)||myPick!==null;
  const pk=rev?(q.picks[as]===undefined?null:q.picks[as]):myPick,c=CATS[q.c],mine=ctl(p.id),nm=esc(p.name),r=V.res,st=c.stone;
  const enter=qAnim!==q.id;qAnim=q.id;const rvIn=rev&&once('rv'+V.code+q.id);
  let msg='';
  if(rev){const g=r.got&&vp(r.got);
    msg=r.won?`${p.id===me?'You win':nm+' wins'} the game.`:q.final?`Not this time. ${p.id===me?'You':nm} can try again next turn.`
     :r.ok?(r.again?`Correct. ${p.id===me?'You already have':nm+' already has'} every ${st}, so roll again.`:`Correct. ${p.id===me?'You set':nm+' sets'} ${/^[aeiou]/.test(st)?'an':'a'} ${st}.`)
     :(r.late?`${p.id===me?'You':nm} ran out of time. `:`${p.id===me?'You':nm} missed it. `)+(g?`${g.id===me?'You were':esc(g.name)+' was'} fastest and ${g.id===me?'take':'takes'} the ${st}.`:'');
  }else if(!can)msg=`${nm} is answering.`;
  else if(done){const w=q.elig.filter(i=>!q.done.includes(i)&&i!==as&&vp(i)&&up$(vp(i))).map(i=>esc(vp(i).name));msg=w.length?'Waiting for '+w.join(', ')+'.':'Answer locked in.'}
  else if(p.id!==as)msg=`Answer too. If ${nm} misses, the fastest correct answer takes the ${st}.`;
  return`<div class="ask k${q.c}${enter?' fx-in':''}${rvIn?' fx-rv':''}${rev&&(r.ok||r.got)?' win':''}"><div class="wrap"><div class="big">${gem(q.c)}</div>
  <div class="top"><b>${esc(c.name)}</b><span>${q.final?'Final question for ':'For '}${p.id===me?'you':nm}</span></div>
  <div class="time" ${rev||q.left==null?'style="visibility:hidden"':''}><i id="tbar"></i></div>
  <h2>${esc(q.text)}</h2><div class="opts">${q.opts.map((o,i)=>{const good=rev&&i===q.right,bad=rev&&pk===i&&!good;
    return`<button class="o${good?' good':''}${bad?' bad':''}${!rev&&pk===i?' sel':''}${(rev&&!good&&!bad)||(!rev&&done&&pk!==i)?' dim':''}" style="--n:${i}" data-a="ans" data-v="${i}" ${can&&!done?'':'disabled'}><b class="l" aria-hidden="true">${'ABCD'[i]}</b><span>${esc(o)}</span>${good?CHECK:bad?CROSS:''}</button>`}).join('')}</div>
  <div class="res" aria-live="polite">${rev?`<div class="stamp">${r.won?'Winner!':r.ok?'Correct!':r.got?'Stolen!':r.late?'Time’s up':'Not quite'}</div>`:''}<p>${msg}</p>${rev?`<a class="ref" href="https://www.esv.org/${encodeURIComponent(q.ref).replace(/%20/g,'+').replace(/%3A/g,':')}/" target="_blank" rel="noopener">Read ${esc(q.ref)} (ESV)</a>`:''}${rev&&(mine||hosting)?`<button class="btn" data-a="next">${r.won?'See the results':r.again&&mine?'Roll again':'Continue'}</button>`:''}</div></div></div>`;
}
function over(){
  const w=vp(V.winner),l=[...V.players].sort((a,b)=>(b.id===V.winner)-(a.id===V.winner)||total(b)-total(a)||b.right-a.right),t=w||l[0];
  return`<div class="wrap home over" style="justify-content:flex-start"><div>${plate(t.st,V.set.goal,true)}</div><h1>${w?(w.id===me?'You win':esc(w.name)+' wins'):'Game over'}</h1>
  <p>${w?'Breastpiece full, final question answered.':esc(t.name)+' finished with the most stones.'}</p>
  <div style="margin:18px 0">${l.map(p=>`<div class="who">${tok(p)}<span>${esc(p.name)}</span><small>${total(p)} ${total(p)===1?'stone':'stones'}, ${p.right}/${p.asked} right</small></div>`).join('')}</div>
  <div class="stack" style="margin-top:auto">${hosting?'<button class="btn gold" data-a="again">Play again</button>':'<p style="text-align:center">The host can start another game.</p>'}<button class="btn line" data-a="leave">Leave game</button></div></div>`;
}
function pawns(){
  const el=$('#pawns');if(!el||!V)return;const at={},sum={};V.players.forEach(p=>{const s=shown[p.id]||0;sum[s]=(sum[s]||0)+1});
  V.players.forEach((p,i)=>{
    let n=document.getElementById('pw-'+p.id);
    if(!n){n=document.createElement('div');n.id='pw-'+p.id;el.append(n)}
    n.className='pawn'+(i===V.turn?' turn':'');const t=tok(p);if(n._t!==t){n.innerHTML=t;n._t=t}
    const s=shown[p.id]||0,[r,c]=cell(s),k=at[s]=(at[s]||0)+1,o=k-1;
    const m=sum[s],w=m>4?3:2,z=m>4?.46:m>1?.66:1,sp=m>4?30:46,x=m>1?(o%w-(w-1)/2)*sp:0,y=m>1?(Math.floor(o/w)-(Math.ceil(m/w)-1)/2)*sp:0;
    n.style.transform=`translate(${c*100+x}%,${r*100+y}%) scale(${z})`;
  });
}
let lastHtml='',stripAt='',lastKind='';
function draw$(){
  const kind=screen==='game'&&V?V.phase==='lobby'?'lobby':V.phase==='over'?'over':'game':screen;if(kind==='game'&&lastKind!=='game')gameNo++;lastKind=kind;
  const h=screen==='game'&&V?(V.phase==='lobby'?lobby():V.phase==='over'?over():game()):screen==='new'||screen==='join'?form(screen)
    :screen==='joining'?'<div class="wrap" style="justify-content:center"><h1 style="font-size:36px">Joining '+esc(joinInfo?joinInfo.code:'')+'…</h1><p class="note" style="margin:10px 0 24px">Connecting to the host’s phone.</p><button class="btn line" data-a="leave">Cancel</button></div>':home();
  const stage=['home','game','over'].includes(kind),bl=stage?'#22318c':'#eef1f7';document.body.classList.toggle('stage',stage);$('meta[name=theme-color]').content=V&&V.q?HEX[V.q.c]:bl;
  const plain=h.replace(/ fx-[a-z]+/g,'');
  if(plain!==lastHtml){
    const f=document.activeElement,key=f&&f.dataset&&f.dataset.a?[f.dataset.a,f.dataset.k,f.dataset.v]:null,sx=$('.strip')?$('.strip').scrollLeft:0,ax=$('.ask')?$('.ask').scrollTop:0;
    const keep=$('#pawns');app.innerHTML=h;lastHtml=plain;
    if(keep&&$('#pawns'))$('#pawns').replaceWith(keep);
    const sp=$('.strip'),tc=$('.chip.turn');if(sp){sp.scrollLeft=sx;const tk=V.turn+':'+V.phase;if(tc&&tk!==stripAt&&V.phase==='roll')sp.scrollLeft=tc.offsetLeft-16;stripAt=tk}if($('.ask'))$('.ask').scrollTop=ax;
    if(key){const n=[...app.querySelectorAll('[data-a="'+key[0]+'"]')].find(e=>e.dataset.k===key[1]&&e.dataset.v===key[2]);if(n)n.focus({preventScroll:true})}
  }
  pawns();
  const b=$('#bar');b.hidden=!(V&&V.phase!=='lobby'&&(net==='retry'&&!hosting));b.textContent='Reconnecting to the host…';
}
let flick=0;
(function tick(){const dd=rolling&&!calm&&$('.die');if(dd&&performance.now()-flick>75){flick=performance.now();const f=1+rnd(6);dd.querySelectorAll('i').forEach((e,i)=>e.className=DIE[f].includes(i)?'on':'')}
  const b=$('#tbar');if(b&&V&&V.q&&V.phase==='question'&&V.q.span)b.style.transform='scaleX('+Math.max(0,Math.min(1,(qEnds-Date.now())/V.q.span))+')';requestAnimationFrame(tick)})();

const dlg=$('dialog');
function openDlg(h){dlg.innerHTML=h;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const RULES=()=>`<h2>How to play</h2><ul><li>Roll, then choose which way to go round the board.</li><li>Answer the question for the category you land on. Get it right and you set that stone in your breastpiece.</li><li>Everyone else answers at the same time. If the player whose turn it is misses, the fastest correct answer takes the stone.</li><li>Land on a category you’ve already filled and a correct answer earns another roll.</li><li>With a full breastpiece, your next turn is the final question. Another player picks the category. Answer it to win.</li></ul><p class="note">The host’s phone runs the game, so keep it open and awake.</p><h3>Privacy</h3><p class="note">No accounts, ads or tracking. The name you type goes only to the phones in your game, over an encrypted direct connection. To introduce the phones, the free PeerJS service and Google’s connection servers see each phone’s internet address and the game code, never names or answers. This phone remembers your name for next time, and the host’s phone keeps the game for up to six hours so a reload can resume it.</p>${V?'':'<button class="text" style="margin-left:-10px" data-a="forget">Forget me on this phone</button>'}<p class="legal">Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. ESV Text Edition: 2025. The ESV text may not be quoted in any publication made available to the public by a Creative Commons license. The ESV may not be translated in whole or in part into any other language. Used by permission. All rights reserved. <a href="https://www.esv.org" target="_blank" rel="noopener">www.esv.org</a></p><div class="stack"><button class="btn" data-a="close">Close</button></div>`;
const ACT={
  home(){formErr='';screen='home';draw$()},'to-new'(){formErr='';screen='new';draw$()},'to-join'(){formErr='';screen='join';draw$()},
  resume(){formErr='';hostResume()},rules(){openDlg(RULES())},forget(d,el){['name','used','host'].forEach(k=>LS(k,null));el.textContent='Done. Nothing from this game is stored here.';el.disabled=true},close(){dlg.close()},
  leave(){dlg.close();const h=hosting;
    if(h)Object.values(conns).forEach(c=>{try{c.send({t:'bye',why:'The host ended the game.'})}catch(e){}});leave();if(h)LS('host',null);formErr='';screen='home';draw$()},
  set(d){act('set',{[d.k]:JSON.parse(d.v)})},kick(d){act('kick',{id:d.v})},
  guest(){openDlg(`<h2>Add someone on this phone</h2><p class="note" style="margin-bottom:14px">Pass them the phone when it’s their turn.</p><form data-f="guest"><label for="g">Their name</label><input class="field" id="g" name="name" maxlength="14" autocomplete="off" required><div class="stack"><button class="btn">Add player</button><button type="button" class="btn line" data-a="close">Cancel</button></div></form>`)},
  async share(d,el){const url=shareUrl();try{if(navigator.share)return await navigator.share({title:'Twelve Stones',text:'Join my Bible trivia game. Code: '+V.code,url});await navigator.clipboard.writeText(url);el.textContent='Invite link copied'}catch(e){if(e.name!=='AbortError')openDlg(`<h2>Invite link</h2><input class="field" readonly value="${esc(url)}"><div class="stack"><button class="btn" data-a="close">Close</button></div>`)}},
  start(){act('start')},roll(){act('roll')},move(d){act('move',{d:+d.v})},cat(d){act('cat',{c:+d.v})},next(){act('next')},again(){act('again')},
  ans(d){if(myPick!==null)return;if(act('ans',{i:+d.v,q:V.q.id}))myPick=+d.v;draw$()},
  skip(){dlg.close();act('skip')},end(){dlg.close();act('end')},
  menu(){const p=V.players[V.turn];openDlg(`<h2>Game ${esc(V.code)}</h2><p class="note">${hosting?'Anyone can still join with this code. New players start with no stones.':'If you leave, rejoin with the same name to get your stones back.'}</p><div class="stack">${hosting?`<button class="btn line" data-a="skip">Skip ${p.id===me?'my':esc(p.name)+'’s'} turn</button><button class="btn line" data-a="end">End game and show scores</button>`:'<button class="btn line" data-a="leave">Leave game</button>'}<button class="btn line" data-a="rules">How to play</button><button class="btn" data-a="close">Back to game</button></div>`)}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)ACT[b.dataset.a](b.dataset,b)});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,name=cleanName(f.elements.name.value);if(!name)return;
  if(f.dataset.f==='guest'){dlg.close();act('guest',{name})}
  else if(f.dataset.f==='new'){LS('name',name);formErr='';hostNew(name)}
  else{const c=cleanCode(f.elements.code.value);if(c.length!==4){formErr='The game code is four letters.';draw$();return}formErr='';join(c,name)}});
window.addEventListener('hashchange',()=>{if(!V&&cleanCode(location.hash.slice(1)).length===4){screen='join';draw$()}});

(function boot(){
  const old=LS('host');if(old&&(!old.S||['over','lobby'].includes(old.S.phase)||Date.now()-old.at>6*36e5)&&!SS('hosting'))LS('host',null);
  if(SS('hosting')&&hostResume())return;
  const j=SS('join');if(j&&j.code)return join(j.code,j.name);
  if(cleanCode(location.hash.slice(1)).length===4)screen='join';
  draw$();
})();
