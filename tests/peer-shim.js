(()=>{class Em{constructor(){this.h={}}on(e,f){(this.h[e]=this.h[e]||[]).push(f)}emit(e,...a){(this.h[e]||[]).forEach(f=>f(...a))}}
const bc=new BroadcastChannel('peers');
class Conn extends Em{constructor(p,peer,id){super();this.p=p;this.peer=peer;this.id=id;this.open=false}
 send(d){if(!this.open)throw Error('closed');bc.postMessage({k:'d',to:this.peer,from:this.p.id,id:this.id,d})}
 close(){if(!this.open)return;this.open=false;bc.postMessage({k:'c',to:this.peer,id:this.id});this.emit('close')}}
window.Peer=class extends Em{constructor(id){super();this.id=id||'r'+Math.random();this.c={};this.destroyed=false;
 this.L=e=>{const m=e.data;if(m.to!==this.id||this.destroyed)return;
  if(m.k==='o'){const c=this.c[m.id]=new Conn(this,m.from,m.id);c.open=true;this.emit('connection',c);bc.postMessage({k:'a',to:m.from,id:m.id})}
  const c=this.c[m.id];if(!c)return;if(m.k==='a'){c.open=true;c.emit('open')}if(m.k==='d')c.emit('data',m.d);if(m.k==='c'&&c.open){c.open=false;c.emit('close')}};
 bc.addEventListener('message',this.L);setTimeout(()=>{this.open=true;this.emit('open',this.id)},50)}
 connect(to){const id='c'+Math.random(),c=this.c[id]=new Conn(this,to,id);bc.postMessage({k:'o',to,from:this.id,id});setTimeout(()=>{if(!c.open&&!this.destroyed)this.emit('error',{type:'peer-unavailable'})},800);return c}
 destroy(){this.destroyed=true;Object.values(this.c).forEach(c=>c.close())}reconnect(){}}})();
