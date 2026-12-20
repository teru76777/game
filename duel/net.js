'use strict';
// Online play: both sides run the whole game. Each guesses the other's keys, then rewinds and replays if the guess was wrong.
const DELAY=2,AHEAD=12,KEEP=56;
Object.assign(net,{tap:0,other:true,joined:false,n:0,run:0,seen:null,rb:null});
const take=()=>structuredClone({actors,balls,pads,phase,tick,stop,round,seconds,elapsed,win,wins,msg,cut});
const put=o=>{({actors,balls,pads,phase,tick,stop,round,seconds,elapsed,win,wins,msg,cut}=structuredClone(o))};
const digest=()=>{let h=tick;for(const a of actors)for(const v of[a.x,a.y,a.hp,a.meter,a.stun])h=Math.imul(h,31)+Math.round(v*16)|0;return h};
function feed(i,bits){const p=pads[i],was=p.bits;p.bits=bits;sample(i);for(let j=4;j<8;j++)if(bits>>j&1&&!(was>>j&1)&&phase==='play')attackButton(i,j,keyName(keys[i][j]))}
function newRb(){return{f:0,mine:Array(DELAY).fill(0),theirs:[],used:[],conf:-1,rf:0,adv:0,cool:12,st:[take()],sum:{},bad:false,back:0,wait:0}}
function simFrame(R,f){
 const g=f<=R.conf?R.theirs[f]:R.conf>=0?R.theirs[R.conf]&15:0;R.used[f]=g;
 const me=+net.guest;feed(me,R.mine[f]||0);feed(1-me,g);physics();R.st[f+1]=take();delete R.st[f-70];
}
function netStep(){
 const R=net.rb;if(!R)return false;
 if(R.f-R.conf>AHEAD){R.wait++;return false}R.wait=0;
 if(--R.cool<=0){R.cool=10;if(((R.f-R.rf)-R.adv)/2>1.2)return false}
 const k=keys[+net.guest];let bits=net.tap;net.tap=0;for(let j=0;j<8;j++)if(held.has(k[j]))bits|=1<<j;
 R.mine[R.f+DELAY]=bits;simFrame(R,R.f);R.f++;
 const c=Math.floor(R.conf/60)*60;if(c>0&&c<R.f&&R.sum[c]===undefined&&R.st[c]){const now=take();put(R.st[c]);R.sum[c]=digest();put(now)}
 return true
}
// the match is over only once it is over in a frame built from both sides' real keys
const netSettled=()=>{const R=net.rb;return!!R&&R.st[Math.min(R.conf+1,R.f)]?.phase==='over'};
function netTake(R,p){
 if(!p||!Array.isArray(p.i)||p.i.length>KEEP||!Number.isInteger(p.f))return;
 const base=p.f-p.i.length+1;let bad=-1;
 p.i.forEach((v,k)=>{const f=base+k;if(f!==R.conf+1)return;R.conf=f;R.theirs[f]=v&255;if(f<R.f&&R.used[f]!==R.theirs[f]&&bad<0)bad=f});
 if(p.f-DELAY>R.rf)R.rf=p.f-DELAY;R.adv=+p.d||0;
 if(Array.isArray(p.c)&&R.sum[p.c[0]]!==undefined&&R.sum[p.c[0]]!==p.c[1])R.bad=true;
 if(bad>=0){R.back=Math.max(R.back,R.f-bad);put(R.st[bad]);for(let f=bad;f<R.f;f++)simFrame(R,f)}
}
// One whole packet about 30 times a second over an unreliable channel: losing one never matters.
function packet(){const R=net.rb,n=R?R.mine.length:0,c=R?Math.floor(R.conf/60)*60:0;return{v:2,h:hero,k:arrowMode,n:net.n,g:net.run,t:Math.round(performance.now()),e:net.seen?.t||0,r:R?{f:n-1,i:R.mine.slice(-KEEP).map(v=>v|0),d:R.f-R.rf,c:R.sum[c]!==undefined?[c,R.sum[c]]:0}:0}}
function onPacket(p){
 if(!p||p.v!==2)return;if(p.full){leaveRoom('這個房間已經有兩個人了。');return}
 net.last=performance.now();net.seen=p;if(p.e)net.rtt=clamp(Math.round(net.last-p.e),0,9999);
 if(net.n>net.run&&p.n>=net.n){ // both ready: start the same match from frame 0
  net.run=net.n;if(net.guest)hero=p.h?1:0;net.other=!!p.k;net.active=true;net.tap=0;held.clear();seenEv.clear();clearTimeout(net.timer);
  $('lobby').hidden=true;paused=book=false;$('guide').hidden=true;pads=null;resetPads();tick=0;start();tick=0;net.rb=newRb()
 }
 if(net.rb&&p.g===net.run&&p.r)netTake(net.rb,p.r);
 if(screen==='done'&&p.n>net.run&&net.n===net.run)$('detail').textContent='對手想再打一場';
}
function roomMenu(message=''){
 Snd.on();$('lobby').hidden=false;$('localKeys').textContent='本機鍵位　'+(arrowMode?'方向鍵 ＋ Z X A S':'WASD ＋ J K U I')+'　　 房主選手　'+names[hero];
 $('roomStatus').textContent=message||'建立房間後，把房號傳給朋友即可。';$('roomChoices').hidden=false;$('roomNumber').hidden=true;$('pin').value='';$('backRoom').textContent='返回選單　Esc'
}
function leaveRoom(message=''){
 const p=net.peer,was=net.active;net.gen++;clearTimeout(net.timer);clearInterval(net.beat);
 Object.assign(net,{active:false,guest:false,peer:null,conn:null,code:'',rtt:null,rb:null,seen:null,n:0,run:0});
 if(p)p.destroy();$('lobby').hidden=$('netNote').hidden=true;$('again').disabled=false;if(was||screen!=='menu')home();else options();if(message)roomMenu(message)
}
const netFail={'peer-unavailable':'找不到房間，請確認房號及房主是否仍在線。','unavailable-id':'房號重複，請再建立一次。',webrtc:'雙方網路無法直連，請更換網路後重試。'};
function connectRoom(guest){
 if($('roomChoices').hidden)return;
 const code=guest?$('pin').value.trim():String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
 if(!/^\d{6}$/.test(code)){$('roomStatus').textContent='請輸入朋友的六位數房號';return}
 Snd.on();const gen=++net.gen,mine=()=>gen===net.gen,name='tp-duel-impact-'+code,opt=Object.assign({debug:0},globalThis.PEER_OPT||{});
 Object.assign(net,{guest,code,n:1,run:0,rb:null,seen:null});$('roomChoices').hidden=true;$('roomStatus').textContent='連線中…';$('backRoom').textContent='取消連線　Esc';
 const limit=()=>{clearTimeout(net.timer);net.timer=setTimeout(()=>{if(mine()&&!net.active)leaveRoom('連線逾時，請檢查房號和雙方網路。')},21000)};limit();
 Promise.allSettled(photos.map(n=>art[n].decode())).then(()=>{
  if(!mine())return;const peer=net.peer=guest?new Peer(opt):new Peer(name,opt);
  const bind=c=>{net.conn=c;const up=()=>{if(!mine()||net.beat&&net.beatGen===gen)return;net.beatGen=gen;net.last=performance.now();$('roomStatus').textContent='已連上，準備開戰…';
    net.beat=setInterval(()=>{if(!mine())return;if(performance.now()-net.last>10000){leaveRoom('超過 10 秒沒有收到對方訊號，連線中斷。');return}try{c.send(packet())}catch(e){}netInfo()},33)};
   c.on('open',up);c.on('data',d=>{if(mine()){up();onPacket(d)}});c.on('close',()=>{if(mine())leaveRoom('對方已離開。可重新建立房間。')});if(c.open)up()};
  peer.on('open',()=>{if(!mine()||net.conn)return;if(guest){$('roomStatus').textContent='正加入房間 '+code+'…';bind(peer.connect(name,{reliable:false,serialization:'json'}))}else{clearTimeout(net.timer);$('roomNumber').textContent=code;$('roomNumber').hidden=false;$('roomStatus').textContent='將上方房號傳給朋友，等待 2P 加入…'}});
  peer.on('connection',c=>{if(net.conn&&net.conn!==c){c.on('open',()=>{c.send({v:2,full:1});setTimeout(()=>c.close(),400)});return}bind(c);limit()});
  peer.on('error',e=>{if(mine()&&!net.active)leaveRoom(netFail[e.type]||'連線失敗，請檢查網路後重試。')});peer.on('disconnected',()=>{if(mine())try{peer.reconnect()}catch(e){}})
 })
}
function netInfo(){if(!net.active)return;const R=net.rb,w=R&&R.wait>25;$('netNote').hidden=!(w||R&&R.bad);$('netNote').textContent=w?'等待對手的訊號…':'兩邊畫面不同步，建議重開一場';$('brief').textContent='房號 '+net.code+'　你是 '+(net.guest?'2P':'1P')+'　'+names[hero^+net.guest]+(net.rtt===null?'':'　延遲 '+Math.round(net.rtt/2)+' ms')}
function rematch(){if(!net.active){start();return}if(net.n>net.run)return;net.n=net.run+1;$('again').textContent='等待對手…';$('again').disabled=true;if(net.seen)onPacket(net.seen)}
$('backRoom').onclick=()=>leaveRoom();$('createRoom').onclick=()=>connectRoom(false);$('joinRoom').onclick=()=>connectRoom(true);
$('pin').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);addEventListener('pagehide',()=>net.peer&&net.peer.destroy());
