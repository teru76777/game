// Rules, input, menus and HUD. Based on the Street Duel rules in ../fight; nothing there is modified.
'use strict';
const CUT=66;let inSim=false;
const $=id=>document.getElementById(id),cv=document.querySelector('canvas'),pi=Math.PI,
clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=n=>Math.random()*n,sign=Math.sign,abs=Math.abs;
let c=cv.getContext('2d');
const colors=['#44e2ff','#ff5949'],names=['堂堂','中平'],levels=['新手','標準','高手'],art={};
const photos=["rivals","night","tang1","tang2","tang3","guardT","portrait","guardZ","z1","z2","z3"];
const imageSource=n=>["portrait","guardZ","z1","z2","z3","guardT"].includes(n)?n+"-full1.webp":n+".webp";
for(const n of photos){art[n]=new Image();art[n].src=imageSource(n)}
for(const name of [ 'cash','tea','wafer','bird','case','wine','flag','shroom','truck','keyboard','exam','badge','pill','yogurt','flash','heart','steak']){
 let im=art[name]=new Image();im.src='../images/'+name+'.webp';
}
const ok=im=>im?.naturalWidth>0;
const propKeys=[['cash','bird','wine','flag','case','cash','truck','shroom','steak'],['tea','wafer','keyboard','badge','exam','wafer','flash','pill','yogurt']];
const moveNames=[['鈔票飛刃','青鳥升拳','紅酒三連','旗幟旋風腿','行李箱衝撞','萬鈔歸宗','郵務卡車','毒蘑菇','牛排補給'],['無糖茶波','晶圓升龍','鍵盤三連','識別證旋踢','突擊抽考','晶圓風暴','來電轟炸','排糖藥','優酪乳']];
const cmds=[['DF',0,'飛行道具'],['FDX',0,'對空'],['DB',0,'可續兩次'],['DB',1,'旋轉踢'],['FDB',1,'突進'],['DFDF',0,'超必殺'],['DFDB',0,'超必殺'],['DF',1,''],['DD',0,'回血・每局一次']];
const net={active:false,guest:false,peer:null,conn:null,hold:false,gen:0,code:'',rtt:null};
let mode=0,hero=0,level=1,screen='menu',muted=false,book=false,paused=false,dummy=false;
function resize(){
 const density=clamp(Math.min(innerWidth/1280,innerHeight/720)*(globalThis.devicePixelRatio||1),1,1.5);
 cv.width=Math.round(1280*density);cv.height=Math.round(720*density);
 c.setTransform(cv.width/1280,0,0,cv.height/720,0,0);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 $('cab').style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/1280,innerHeight/720)+')' }
addEventListener('resize',resize);resize();
function options(){
 [...$('modes').children].forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));
 $('pick').textContent='◀　'+names[hero]+'　▶';$('level').textContent='◀　'+levels[level]+'　▶';
 if(!$('play').disabled)$('play').innerHTML=(mode===3?'連線大廳':'開戰')+'<small>ENTER　▶</small>';
 $('level').hidden=$('dif').hidden=mode!==0;
 keyset();
}


// Keyboard samples use absolute directions for display and relative directions for recognition.
let keys=[['KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyU','KeyI'],['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Numpad1','Numpad2','Numpad4','Numpad5']],alt=['KeyV','KeyB','KeyN','KeyM'];
let arrowMode=true;
function keyset(){
 const left=['KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyU','KeyI'],right=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Numpad1','Numpad2','Numpad4','Numpad5'];
 keys=mode===1?(arrowMode?[right,left]:[left,right]):[arrowMode?[...right.slice(0,4),'KeyZ','KeyX','KeyA','KeyS']:left,right];
 if(mode===3&&!net.active)keys[1]=[...keys[0]];
 if(net.active){
   const layout=ar=>ar?[...right.slice(0,4),'KeyZ','KeyX','KeyA','KeyS']:left;
   keys=net.guest?[layout(net.other),layout(arrowMode)]:[layout(arrowMode),layout(net.other)]
 }
 const sides=keys.map(k=>k[4]==='KeyZ'?['方向鍵','Z X A S']:k[4]==='KeyJ'?['WASD','J K U I']:['方向鍵','1 2 4 5 或 V B N M']);
 $('layout').textContent=arrowMode?'方向鍵':'WASD';
 $('brief').textContent='1P　'+sides[0].join('　')+(mode===1?'　　 2P　'+sides[1].join('　'):mode===2?'　 G 防守　 R 重置　 無限氣量':'　 後退防禦　 '+(arrowMode?'Z+X':'J+K')+' 翻滾');
 drawGuide()
}
function keyName(k){return ({ArrowUp:'↑',ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→'})[k]||k.replace('Key','').replace('Numpad','')}
function drawGuide(){
 const live=screen==='fight'||screen==='done';
 $('board').innerHTML=[0,1].map(i=>{
  const id=i^hero,p=mode===1||mode===3?i:0,face=live?actors[p].f:p?-1:1;
  const k=keys[p].map(keyName),[up,left,down,right,lp,lk,hp,hk]=k;
  const f=face===1?right:left,b=face===1?left:right;
  const token={D:down,F:f,B:b,X:down+'+'+f},pad=keys[p][4]==='Numpad1';
  let role=(i?(mode===1||mode===3?'2P':'換角後 1P'):'1P')+(net.active&&i===+net.guest?'（你）':'');
  let rows=cmds.map(([path,type,detail],j)=>{
   const text=j===7?(id?'下次傷害提升':'彈跳攻擊'):detail;
   const seq=[...path].map(d=>'<kbd>'+token[d]+'</kbd>').join('');
   let atk=[k[4+type],k[6+type]].map(n=>'<kbd class="atk">'+n+'</kbd>').join('或');
   return '<div class="move'+(j===5||j===6?' super':'')+'"><span>'+moveNames[id][j]+'<i>'+text+'</i></span><b>'+seq+' + '+atk+'</b></div>'
  }).join('');
  const line=items=>'<div>'+items.map(([action,code])=>'<span>'+action+' <strong>'+code+'</strong></span>').join('')+'</div>';
  let basics=line([['輕拳',lp],['重拳',hp],['輕腳',lk],['重腳',hk]])+
  line([['站防',b],['蹲防',down+'+'+b],['跑步',f+' '+f],['後跳',b+' '+b],['跳躍',up]])+
  line([['翻滾',lp+'+'+lk],['吹飛',hp+'+'+hk],['爆氣',lp+'+'+lk+'+'+hp]])+
  line([['貼身投技',left+' 或 '+right+' + '+hp+' 或 '+hk],['大跳',down+'　'+up+'+'+f]]);
  return '<section class="'+(id?'red':'blue')+'"><h3>'+names[id]+'<small>'+role+'　面向'+(face===1?'右':'左')+'　'+(up==='↑'?'方向鍵':'WASD')+(pad?' ＋ 數字鍵盤':'')+'</small></h3>'+rows+'<div class="base">'+basics+'</div></section>'
 }).join('');
 $('tips').innerHTML='<b>由左至右依序按，+ 表示一起按，黃色鍵擇一。</b> 方向已依面向調整。超必殺需一格氣，兩次下前請在 1.2 秒內完成。<br>'+
 (mode===1?'數字鍵盤 1、2、4、5 可改按 V、B、N、M。':mode===3?'兩台電腦可各自選鍵位。連線對戰不會暫停。':mode===2?'練習模式無限氣量。R 重置，G 切換防守。':'按 W 可在選角時換人。')+'　輕點跳躍為小跳，按住為普通跳。防禦中翻滾或吹飛需一格氣。'
}
$('layout').onclick=()=>{arrowMode=!arrowMode;options()};
options();
let pads,held=new Set(),tick=0,clock=0,elapsed=0,round,wins,actors,balls=[],stop=0,seconds,phase,cut=null,finishAt,win,msg;
const resetPads=()=>{if(!net.active)held.clear();const was=pads;pads=[0,1].map(i=>({bits:was?.[i].bits||0,x:0,y:0,dir:5,hist:[],show:[],press:[],queue:null,run:false,jump:0,back:0,last:{},jumpDir:0}))};
resetPads();
const arrows='·↙↓↘←·→↖↑↗';
function hint(p,t){p.show.push({t,at:tick});if(p.show.length>15)p.show.shift()}
function sample(i){
 const p=pads[i],k=keys[i],on=n=>net.active?p.bits>>n&1:+held.has(k[n]);p.x=on(3)-on(1);p.y=on(0)-on(2);
 let d=5+3*p.y+p.x,old=p.dir;
 if(d===old)return;
 p.dir=d;
 let face=actors?.[i].f||1,r=5+3*p.y+p.x*face;
 if(d!==5){
   hint(p,k[0]==='ArrowUp'?arrows[d]:[0,1,2,3].filter(on).map(j=>keyName(k[j])).join('+'));p.hist.push({r,t:tick});if(p.hist.length>24)p.hist.shift();
   if(r===6&&tick-p.last[6]<=13&&old===5)p.run=true;
   if(r===4&&tick-p.last[4]<=13&&old===5)p.back=5;
   if(p.y>0&&old<7){p.jump=6;p.jumpDir=p.x;p.high=tick-p.last.down<10||p.run}
   if(p.y<0)p.last.down=tick;p.last[r]=tick;
 }
 if(!p.x)p.run=false;
}
// Double quarter-circle forward. A keyboard can report 26, 236, or 23
// for a roll. Group held diagonals with the adjacent direction, never count
// the 3->6 transition of a single roll as two forward presses.
function doubleForward(p,at){
 const h=p.hist;
 if(!h.length||at-h.at(-1).t>17)return false;
 let i=h.length-1;
 for(;i>=0;i--){
   if(at-h[i].t>72||i<h.length-1&&h[i+1].t-h[i].t>24||![2,3,6].includes(h[i].r))break
 }
 const path=h.slice(i+1).map(d=>d.r).join('');
 return /2[36]+2+[36]+$|23*6+3+6+$/.test(path)
}
function matches(p,seq,at){
 let h=p.hist,n=h.length-1,t=at;if(n<0||at-h[n].t>17)return false;
 for(let j=seq.length-1;j>=0;j--){
   while(n>=0&&h[n].r!==+seq[j]){if(![1,3,7,9].includes(h[n].r)&&!(j===seq.length-1&&seq==='623'&&h[n].r===6))return false;n--}
   if(n<0||t-h[n].t>24||at-h[n].t>(seq==="22"?26:seq.length>3?72:42))return false;
   t=h[n--].t;
 }return true;
}
function parse(p,a,mask,input){
 let punch=mask&5,heavy=!!(mask&12),m=(...patterns)=>patterns.some(s=>matches(p,s,input.t)),kind;
 if((mask&7)===7)kind='max';
 else if((mask&3)===3)kind='roll';
 else if((mask&12)===12)kind='blow';
 else if(!a.y&&punch&&(doubleForward(p,input.t)))kind='storm';
 else if(!a.y&&punch&&m('2363214','236214','2624','23624'))kind='ultra';
 else if(!a.y&&punch&&m('623'))kind='rise';
 else if(!a.y&&!punch&&m('63214','624','6214','6324'))kind='rush';
 else if(!a.y&&punch&&m('236','26'))kind='wave';
 else if(!a.y&&!punch&&m('236','26'))kind='item';
 else if(!a.y&&punch&&m('22'))kind='heal';
 else if(!a.y&&m('214','24'))kind=punch?'chain':'spin';
 else if(!a.y&&input.low)kind=punch?heavy?'upper':'lowjab':heavy?'sweep':'low';
 else kind=punch?heavy?'cross':'jab':heavy?'high':'kick';
 if(specials.includes(kind))p.hist=[];
 return {kind,heavy,until:tick+9,dir:input.dir};
}
function keyboard(e,down){
 if(!$('viewer').hidden){inspectKey(e,down);return}
 const k=e.code;
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(!$('lobby').hidden){
  if(down&&k==='Escape')leaveRoom();
  if(down&&k==='Enter'&&!$('roomChoices').hidden){e.preventDefault();connectRoom(!!$('pin').value)}
  return
 }
 if(e.repeat){if(['Tab','Space',...keys[1]].includes(k))e.preventDefault();return}
 if(net.active){
  const idx=keys[+net.guest].indexOf(k);
  if(!down){held.delete(k);return}
  if(idx>=0&&screen==='fight'&&!paused&&!book){e.preventDefault();held.add(k);net.tap|=1<<idx;return}
 }
 if(!down){held.delete(k);if(screen==='fight'&&!book&&!paused)for(let i=0;i<(mode===1?2:1);i++)if(keys[i].slice(0,4).includes(k))sample(i);return}
 if(k==='Tab'||k==='KeyH'){e.preventDefault();guide();return}
 if(book){if(k==='Escape'||k==='Enter')guide();return}
 if(paused||screen==='done'){
   if(k==='KeyM'){home();return}
   if(k==='Enter'||k==='Escape'){e.preventDefault();if(paused)pause();else if(k==='Enter')rematch();else home()}return
 }
 if(screen==='menu'){
   if(k==='Enter'||k==='Space'){e.preventDefault();start();return}
   if(k==='KeyQ')arrowMode=!arrowMode;if(k==='KeyW')hero^=1;if(k==='KeyS'&&!mode)level=(level+1)%3;
   if(['ArrowRight','KeyD'].includes(k))mode=(mode+1)%4;
   if(['ArrowLeft','KeyA'].includes(k))mode=(mode+3)%4;options();return;
 }
 if(k==='Escape'){pause();return}if(k==='KeyR'&&mode===2){newRound();return}
 if(k==='KeyG'&&mode===2){dummy=!dummy;return}
 let i=keys[0].includes(k)?0:1,j=keys[i].indexOf(k);if(mode===1&&alt.includes(k)){i=arrowMode?0:1;j=alt.indexOf(k)+4}
 if(mode!==1&&arrowMode&&['KeyJ','KeyK','KeyU','KeyI'].includes(k)){i=0;j=4+['KeyJ','KeyK','KeyU','KeyI'].indexOf(k)}
 if(mode!==1&&arrowMode&&keys[1].indexOf(k)>=4){i=0;j=keys[1].indexOf(k)}
 if(j<0||i===1&&mode!==1)return;e.preventDefault();held.add(k);
 if(j<4)sample(i);else if(phase==='play')attackButton(i,j,keyName(k))
}
function attackButton(i,j,name){
   let p=pads[i];hint(p,name);
   let q=p.press.at(-1);if(q&&tick-q.t<=3&&!(q.mask&(1<<(j-4))))q.mask|=1<<(j-4);
   else p.press.push({mask:1<<(j-4),t:tick,dir:p.x*actors[i].f,low:p.y<0});
}
addEventListener('keydown',e=>keyboard(e,true));addEventListener('keyup',e=>keyboard(e,false));
addEventListener('blur',()=>{if(net.active){held.clear();return}resetPads();if(screen==='fight'&&!book&&!paused)pause()});
function guide(){book=!book;if(book)drawGuide();$('guide').hidden=!book;resetPads();syncMusic();Snd.play('ui')}
function pause(){paused=!paused;resetPads();$('pause').hidden=!paused;$('result').textContent='暫停';$('detail').textContent='第 '+round+' 回合';$('again').textContent='繼續對戰　Enter';syncMusic();Snd.play('ui')}
function home(){screen='menu';if(net.active){leaveRoom();return}syncMusic();paused=false;book=false;resetPads();$('home').hidden=$('top').hidden=false;$('pause').hidden=$('guide').hidden=$('tools').hidden=true;options()}
function start(){
 if(mode===3&&!net.active){roomMenu();return}
 if(photos.some(n=>!ok(art[n]))){
   let need=photos.filter(n=>!ok(art[n])).map(n=>{let im=art[n];if(im.complete)im.src=imageSource(n);return im});
   if(need.length){
    if($('play').disabled)return;
    $('play').disabled=true;$('play').textContent='載入中…';
    Snd.on();Promise.allSettled(need.map(im=>im.decode())).then(()=>{$('play').disabled=false;$('play').innerHTML='開戰<small>ENTER　▶</small>';if(need.some(im=>!ok(im))){$('play').textContent='圖片載入失敗，按 Enter 重試';return}if(!book&&screen==='menu'&&$('lobby').hidden)start()});
    return
   }
 }
 Snd.on();Snd.play('start');Fx.prepare();screen='fight';paused=false;round=1;wins=[0,0];dummy=false;
 $('home').hidden=$('top').hidden=$('pause').hidden=true;$('tools').hidden=false;
 newRound();keyset();syncMusic()
}
function newRound(){
 resetPads();phase=mode===2?'play':'intro';elapsed=0;seconds=60;balls=[];stop=0;cut=null;if(!inSim)Fx.clear();win=-1;msg='';
 actors=[0,1].map(i=>({i,id:i^hero,x:640+(i?1:-1)*(mode===2?110:253),f:i?-1:1,y:0,vy:0,vx:0,hp:100,trail:100,wait:0,meter:mode===2?300:0,max:0,stun:0,block:0,fall:0,inv:0,walk:0,crouch:false,guard:false,act:null,roll:0,combo:0,ct:0,move:'',mt:0,chain:0,link:0,ai:0,aiDir:0,airUsed:false,jt:0,run:false,land:0,back:0}));
}
[...$('modes').children].forEach((b,i)=>b.onclick=()=>{mode=i;options();if(i===3)roomMenu()});
$('play').onclick=start;$('pick').onclick=()=>{hero^=1;options()};$('level').onclick=()=>{level=(level+1)%3;options()};
for(let k of ['manual','close','help','book'])$(k).onclick=guide;
$('stop').onclick=pause;$('again').onclick=()=>paused?pause():rematch();$('exit').onclick=home;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
$('sound').onclick=$('audio').onclick=()=>{muted=!muted;for(let id of ['sound','audio'])$(id).textContent='音效　'+(muted?'關':'開');Snd.on();Snd.play('ui')};





// Fixed 60 Hz. Startup, active, recovery, reach, damage, stun, push, launch, hit height.
const data={
 jab:[4,3,9,159,4,16,4,0,157],kick:[6,4,12,204,6,17,5,0,119],
 cross:[9,5,15,183,10,22,7,0,154],high:[12,5,18,226,12,24,9,0,178],
 lowjab:[4,3,8,150,3,15,3,0,86],low:[5,4,10,184,4,16,3,0,34],
 upper:[7,6,18,155,10,24,4,11,188],sweep:[9,6,19,220,10,24,6,7,30],
 blow:[15,6,22,217,14,26,15,10,133],grab:[2,6,23,109,13,27,11,12,114],
 heal:[27,5,21,0,0,0,0,0,0],item:[15,6,21,0,9,23,6,6,83],wave:[13,1,23,0,10,21,6,0,89],rise:[6,15,20,157,14,27,7,16,190],
 chain:[7,6,16,177,7,21,4,0,147],spin:[8,17,18,203,5,17,4,0,112],
 rush:[10,15,22,157,14,22,9,8,123],storm:[11,1,30,0,5,19,4,0,104],ultra:[8,19,23,166,3,19,2,0,135]
};
const specials=['wave','rise','chain','spin','rush','storm','ultra','item','heal'];
const labels={jab:'輕拳',kick:'輕腳',cross:'重拳',high:'重腳',lowjab:'蹲輕拳',low:'下段踢',upper:'上勾拳',sweep:'掃腿',blow:'吹飛',grab:'背摔',roll:'緊急迴避',max:'爆氣'};
const light=k=>['jab','lowjab','kick','low'].includes(k);
function label(a,str){a.move=str;a.mt=55}


function spend(a){if(a.meter<100)return false;if(mode!==2)a.meter-=100;return true}
function energy(a,n){a.meter=Math.min(300,a.meter+n)}
function begin(a,b,q){
 let k=q.kind,h=q.heavy,superMove=k==='storm'||k==='ultra',air=a.y>0,sp=specials.includes(k),cancel=a.block>0&&(k==='roll'||k==='blow');
 if(a.stun||a.fall||a.roll||a.back||a.land||a.block&&!cancel||a.hp<=0)return false;
 if(cancel){if(!spend(a))return false;a.block=0;a.inv=21}
 if(air&&(sp||k==='max'||k==='roll'||a.airUsed))return false;
 let old=a.act;
 if(old){
  const linked=old.k==='chain'&&k==='chain'&&a.chain<3&&old.t>=11;
  if(!linked&&!(old.hit&&((!old.sp&&k!=='roll'&&k!=='max'&&(sp||light(old.k)&&old.t>=7))||old.sp&&superMove&&!old.superMove)))return false
 }
 if(k==='roll'){
  a.roll=27;a.rollD=q.dir<0?-1:1;a.inv=21;a.guard=false;a.crouch=false;label(a,labels[k]);ev('dust',a.x,a.y);ev('swing',0);return true
 }
 if(k==='max'){
  if(a.max||!spend(a))return false;a.max=540;a.inv=10;label(a,'MAX 爆氣');ev('max',a.x,a.i);stop=12;return true
 }
 if(k==='heal'&&a.ate&&mode!==2){label(a,'本局已補給');return true}
 if(superMove&&!spend(a)){label(a,'需要一格氣');return true}
 if(!old&&!air&&(k==='cross'||k==='high')&&q.dir&&abs(a.x-b.x)<108&&!b.y&&!b.fall&&!b.stun&&!b.block&&!b.inv)k='grab';
 let [pre,active,post,reach,dmg,stun,push,launch,y]=data[k];
 if(a.id&&k==='rush'){pre+=3;dmg+=3;push+=3}
 if(!a.id&&k==='chain')pre-=2;
 if(sp&&h&&!superMove){dmg+=2;pre+=2;post+=3;if(reach)reach+=12}
 if(k==='chain'){a.chain=a.link?a.chain%3+1:1;a.link=39;if(a.chain===3){launch=13;push=10;dmg+=4;a.link=0}}
 else{a.chain=0;a.link=0}
 if(air){a.airUsed=true;y=88;active+=5;reach+=12;if(k!=='blow')launch=0}
 if(cancel)pre=2;
 let enhanced=superMove&&a.max>0;
 if(superMove){a.max=0;stop=CUT;cut={i:a.i,name:moveNames[a.id][specials.indexOf(k)],max:enhanced};a.inv=pre+5;ev('super',a.i)}
 if(k==='rise')a.inv=h?9:6;
 if(k==='grab'&&q.dir<0){let tmp=a.x;a.x=b.x;b.x=tmp;a.f*=-1;b.f*=-1}
 a.act={k,pre,active,post,t:0,reach,dmg,stun,push,launch,y,hit:false,heavy:h,sp,superMove,enhanced,air,count:0};
 a.guard=false;a.crouch=['low','lowjab','sweep','upper'].includes(k);a.walk=0;
 label(a,(air?'跳':'')+(sp?moveNames[a.id][specials.indexOf(k)]+(k==='chain'?'・'+a.chain:''):labels[k]));
 ev('swing',light(k)?0:1);return true
}
function impact(a,b,m,dir,px,py){
 if(b.inv||b.fall||b.hp<=0)return false;
 let low=m.k==='sweep'||m.k==='low',over=m.air,def=b.guard&&!b.stun&&!b.y&&!b.act&&(!low||b.crouch)&&(!over||!b.crouch)&&m.k!=='grab';
 const multi=m.k==='ultra'||m.k==='spin'||m.k==='storm';
 let fin=multi&&m.count+1>=(m.k==='ultra'?m.enhanced?12:9:m.k==='spin'?3:m.enhanced?8:6);
 let heavy=fin||m.dmg>=10,launch=fin?13:m.launch;
 m.hit=true;m.count++;m.hitAt=m.t;
 if(def){
   b.block=heavy?15:10;b.vx=dir*(multi?2:6);if(m.sp)b.hp=Math.max(1,b.hp-1);
   energy(b,5);energy(a,4);ev('guard',px,py,dir,heavy?1:0);stop=heavy?8:5;
   if(m.k==='ultra')m.t=m.pre+m.active;
   return true
 }
 let counter=b.act&&b.act.t<b.act.pre,combo=b.stun>0&&a.ct>0;
 a.combo=combo?a.combo+1:1;a.ct=61;
 const amount=Math.max(1,Math.round((m.dmg+(fin?5:0))*(a.max?1.23:1)*(a.buff?1.5:1)*(counter?1.2:1)*Math.max(m.superMove?.8:.55,1-.065*(a.combo-1))));
 a.buff=false;b.hp=Math.max(0,b.hp-amount);b.wait=25;b.act=null;b.guard=false;b.crouch=false;b.block=0;b.run=false;b.jt=0;b.back=0;
 b.stun=m.stun+(counter?4:0);b.vx=dir*(fin?14:m.push);b.f=-dir;
 if(launch||b.y>0){b.vy=launch||5;b.y=Math.max(1,b.y);b.knock=!!launch||b.knock}
 if(!m.superMove)energy(a,7+amount*.65);energy(b,amount*1.25+2);
 if(m.k==='ultra'&&!fin){m.lock=true;b.x=clamp(a.x+dir*115,93,1187);b.vx=0;b.y=b.vy=0}
 if(counter){a.counter=35}
 const power=fin&&m.superMove?3:fin||m.dmg>=13?2:heavy?1:0;
 stop=power===3?20:power===2?13:power===1?10:multi?3:6;
 ev('hit',px,py,dir,power,a.i,counter?1:0,m.k);
 if(b.hp<=0){
  if(mode===2){b.hp=100;b.trail=100;label(b,'體力回復')}
  else{b.vy=16;b.y=Math.max(2,b.y);b.vx=dir*13;b.knock=true;end(a.i,'K.O.')}
 }return true
}
function attack(a,b){
 let m=a.act;if(!m)return;
 let {k,pre,active,post}=m,t=++m.t,u=t-pre;
 if(t===pre&&k==='heal'){a.ate=true;a.hp=Math.min(100,a.hp+18);a.trail=Math.max(a.trail,a.hp);label(a,'補給 +18');ev('heal',a.x,0)}
 if(t===pre&&k==='item'){
  if(a.id){a.buff=true;label(a,'下次命中 ×1.5');ev('heal',a.x,1)}
  else balls.push({...m,a,x:a.x+a.f*137,h:168,vh:3,f:a.f,speed:m.heavy?11:8,ttl:120,r:29,cd:0})
 }
 if(m.t===pre&&['wave','storm'].includes(k)){
  if(balls.some(o=>o.a===a&&!o.superMove)&&k==='wave')return;
  balls.push({...m,a,x:a.x+a.f*129,h:172,targetH:k==='storm'?141:a.id?130:114,f:a.f,speed:k==='storm'?10:m.heavy?16:11,ttl:130,r:k==='storm'?77:32,cd:0});
  energy(a,k==='wave'?5:0);ev('cast',a.x+a.f*129,403,a.i,k==='storm'?1:0)
 }
 if(k==='rise'&&u===0){a.vy=17;a.y=3;a.airUsed=true;ev('dust',a.x,a.y)}
 if(k==='grab'&&u===0)a.inv=13;
 if(u>=-3&&u<active&&!m.lock){
  let speed=({chain:5,rush:19,spin:7,ultra:26,rise:4,cross:3,high:2,blow:5})[k]||0;
  if(m.air)speed=0;
  a.x+=a.f*speed*(m.heavy?1.13:1);if(speed>6&&t%4===0)ev('dust',a.x,a.y);
 }
 if(u>=0&&u<active&&m.reach){
  let dx=(b.x-a.x)*a.f,py=a.y+m.y,span=k==='rise'?101:k==='ultra'?79:37;
  if(m.lock||dx>=-22&&dx<=m.reach&&py+span>=b.y+8&&py-span<=b.y+(b.crouch?145:254)){
    if(!m.hit||k==='spin'&&m.count<3&&t-m.hitAt>=6||m.lock&&t-m.hitAt>=Math.max(3,6-Math.floor(m.count/2))){
     if(k==='ultra')m.y=80+(m.count*37)%100;
     const contact=({jab:236,cross:228,chain:226,lowjab:132,sweep:58,low:58,kick:152,high:217,spin:180,rise:248,upper:216,rush:204,blow:213})[k]||m.y;
     const height=clamp(a.y+(m.air?m.y:contact*modelScale[a.id]),b.y+23,b.y+(b.crouch?158:246)*modelScale[b.id]);
     impact(a,b,m,a.f,b.x-a.f*(b.guard?48:26),575-height);
     if(m.lock){if(m.count<(m.enhanced?12:9)){m.t=m.hitAt=pre}else{m.lock=false;m.t=pre+active}}
     if(k==='rush'&&m.hit)m.t=pre+active;
    }
  }
 }
 if(m.t>=pre+active+post)a.act=null;
}
function projectiles(){
 for(let o of balls){
  o.t++;o.ttl--;o.cd--;o.x+=o.speed*o.f;if(o.targetH)o.h+=(o.targetH-o.h)*.135;let b=actors[1-o.a.i];
  if(o.k==='item'){o.h+=o.vh;o.vh-=.65;if(o.h<=26){o.h=26;o.vh=12;ev('bounce',o.x)}}
  if(o.cd<=0&&abs(o.x-b.x)<o.r+51&&b.y<o.h+o.r&&b.y+(b.crouch?140:245)>o.h-o.r){
    if(impact(o.a,b,o,o.f,b.x-o.f*48,575-o.h)){
     if(o.superMove&&o.count<(o.enhanced?8:6)){o.cd=Math.max(4,7-o.count);o.x=b.x-o.f*58;o.speed=3}
     else o.ttl=0
    }
  }
  for(let r of balls)if(o.ttl>0&&r.ttl>0&&r.a!==o.a&&abs(r.x-o.x)<o.r+r.r){
    if(!o.superMove||r.superMove)o.ttl=0;if(!r.superMove||o.superMove)r.ttl=0;
    ev('clash',o.x,575-o.h)
  }
 }
 balls=balls.filter(o=>o.ttl>0&&o.x>-80&&o.x<1360)
}


function ai(a,b,p){
 if(mode===2){p.x=dummy?-a.f:0;p.y=dummy&&['sweep','low'].includes(b.act?.k)?-1:0;return}
 let d=abs(b.x-a.x),threat=(b.act&&d<225)||balls.some(o=>o.a===b&&abs(o.x-a.x)<200);
 if(--a.ai>0)return;
 a.ai=Math.floor([19,11,6][level]+rnd([22,13,8][level]));p.x=p.y=0;p.run=false;
 if(a.stun||a.fall)return;
 let chance=rnd(1),doit=(k,dir=0)=>p.queue={kind:k,heavy:rnd(1)<.5,until:tick+8,dir};
 if(a.act?.hit&&rnd(1)<[.12,.5,.85][level]){
  if(a.act.k==='chain')doit('chain');else if(!a.act.sp)doit(rnd(1)<.5?'chain':'rise');return
 }
 if(threat&&chance<[.18,.43,.71][level]){
  p.x=-a.f;if(['sweep','low'].includes(b.act?.k))p.y=-1;
  if(rnd(1)<.22)doit('roll');return
 }
 if(a.meter>=100&&chance<.27){doit(d>450?'storm':'ultra');return}
 if(d>202){
  if(chance<.18&&d>350)doit('wave');
  else if(chance<.29&&d<520)doit('rush');
  else {p.x=a.f;p.run=d>340;if(chance>.78&&d<560){p.jump=5;p.jumpDir=p.x;p.y=1;p.high=d>425}}
 }else if(chance<.15){p.x=-a.f;p.y=rnd(1)>.5?-1:0}
 else if(chance<.3&&d>145)p.x=a.f;
 else if(b.y>35&&rnd(1)<.6)doit('rise');
 else if(d<104&&rnd(1)<.22)doit('grab');
 else{let list=d>160?['high','kick','sweep','spin','blow']:['jab','jab','low','cross','chain','spin','kick','high','low','upper'];doit(list[Math.floor(rnd(list.length))])}
}
function step(a,b){
 let p=pads[a.i];if(a.i===1&&mode!==1&&!net.active)ai(a,b,p);
 for(let x of ['wait','max','stun','block','fall','inv','roll','ct','mt','link','land','back','counter'])if(a[x]>0)a[x]--;
 if(!a.wait)a.trail=Math.max(a.hp,a.trail-1);
 if(!a.ct)a.combo=0;
 if(!a.act&&!a.roll&&!a.y&&!a.stun&&!a.fall&&!a.back)a.f=sign(b.x-a.x)||a.f;
 if(p.press.length&&tick-p.press[0].t>=3){
   let q=p.press.shift();
   // Buffer follow-ups during the last few frames before landing.
   const landing=a.airUsed&&a.vy<0&&a.y<95;
   p.queue=parse(p,landing?{y:0}:a,q.mask,q);
   if(landing){p.queue.land=true;p.queue.until=tick+13}
 }
 if(p.queue&&(tick>p.queue.until||(!(p.queue.land&&a.y)&&begin(a,b,p.queue))))p.queue=null;
 let free=!a.stun&&!a.block&&!a.act&&!a.fall&&!a.roll&&!a.back&&!a.land;
 a.walk=0;
 if(!a.act)a.crouch=!a.y&&free&&p.y<0||a.block>0&&p.y<0;
 a.guard=(free||a.block>0)&&p.x*a.f<0&&!a.y;
 if(a.roll)a.x+=a.f*a.rollD*(a.roll>5?13:4);
 if(a.back)a.x-=a.f*10;
 if(free&&!a.y&&!a.stun){
   if(p.jump){a.fastJump=p.high;a.vy=p.high?21:18.5;a.vx=p.jumpDir*(p.high?10.7:7.4);a.jt=1;a.y=1;a.crouch=false;p.jump=0;ev('dust',a.x,a.y);ev('swing',0)}
   else if(p.back){a.back=15;a.inv=4;p.back=0;ev('dust',a.x,a.y)}
   else if(!a.crouch&&!(mode===2&&a.i===1)){a.run=p.run&&p.x*a.f>0;a.walk=p.x*a.f;a.x+=p.x*(a.run?11:a.guard?3.7:5.3)*(a.id?.96:1.04)}
 }
 if(a.run&&a.walk&&tick%9===0)ev('dust',a.x,a.y);
 if(p.jump)p.jump--;if(p.back)p.back--;
 if(a.y>0){
  if(a.jt&&a.jt++<5&&p.y<=0&&a.vy>9){
    a.vy=Math.min(a.vy,Math.sqrt(1.88*Math.max(0,(a.fastJump?88:72)-a.y)));a.jt=0
  }
  a.vy-=.94;a.y+=a.vy;
  if(a.y<=0){
    a.y=a.vy=a.vx=a.jt=0;a.airUsed=false;a.land=a.act?.air&&a.act.hit?1:2;ev('dust',a.x,a.y);
    if(a.knock){a.knock=false;a.fall=22;a.inv=30;a.stun=0;ev('thud',a.x)}
    if(a.act?.air||a.act?.k==='rise')a.act=null;
  }
 }
 a.x+=a.vx;if(!a.y||a.stun)a.vx*=.83;
}
function separate(){
 let [a,b]=actors;
 for(let f of actors)f.x=clamp(f.x,93,1187);
 if(a.roll||b.roll||abs(a.y-b.y)>116||a.fall||b.fall)return;
 let diff=b.x-a.x,v=sign(diff)||a.f;if(abs(diff)>=96)return;
 let mid=clamp((a.x+b.x)/2,141,1139);
 a.x=mid-v*48;b.x=mid+v*48
}
function end(i,str){
 if(phase!=='play')return;
 phase='end';elapsed=0;win=i;msg=str;if(i>=0)wins[i]++;balls=[];cut=null;stop=i>=0&&actors[1-i].hp<=0?30:14;ev('ko',i);resetPads()
}





const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
function poly(col,...pts){c.fillStyle=col;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()}
function oval(col,x,y,w,h=w){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fill()}
function grad(x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);cols.forEach((z,i)=>g.addColorStop(i/(cols.length-1),z));return g}
function word(t,x,y,size,color='#fff',align='center',slope=false,edge=0){
 c.save();c.translate(x,y);if(slope)c.transform(1,0,-.16,1,0,0);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font='1000 '+size+'px "Arial Black","Microsoft JhengHei",Arial,sans-serif';
 c.lineJoin='round';if(edge){c.lineWidth=edge;c.strokeStyle='#080d1f';c.strokeText(t,0,0)}c.fillText(t,0,0);c.restore()
}
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');fill(g,x-r,y-r,r*2,r*2)}
function thing(n,x,y,r,rot=0,flip=false){let im=art[n];if(!ok(im))return;c.save();c.translate(x,y);c.rotate(rot);if(flip)c.scale(-1,1);c.drawImage(im,-r,-r,2*r,2*r);c.restore()}

// Both busts use the same inward-facing convention, including when swapped.
function bust(id,x,y,h){
 const sheet=id?art.portrait:art.rivals;
 if(!ok(sheet))return;
 c.save();c.translate(x,y);
 // Both source portraits already look to screen right.
 c.drawImage(sheet,0,0,id?sheet.naturalWidth:768,id?sheet.naturalHeight:768,-h*.5,0,h,h);
 c.restore()
}
function portrait(id,x,y,h){
 c.save();c.beginPath();c.rect(x-h*.49,y-h*.49,h*.98,h*.98);c.clip();
 bust(id,x+(id?-.034:.016)*h,y-h*(id?.61:.55),h*(id?1.67:1.31));c.restore()
}
// Region, footing in source pixels, and visible height in world coordinates.
// The simulation keeps the original hit heights, irrespective of the artwork.
const statureCm=[158,176];
const modelScale=[158*1.78*416/(302*405),176*1.78*426/(297*417)];
const atlas=(id,sheet,rows)=>rows.map(([x,y,r,b,axis,h])=>[sheet,x,y,r,b,axis,h/modelScale[id]]);
const restFrames=[
 atlas(0,'guardT',[
 [109,7,527,594,310,158*1.78*587/583],[709,6,1128,594,910,158*1.78*588/584],[1289,17,1708,595,1490,158*1.78*578/574]]),
 atlas(1,'guardZ',[
 [193,15,577,715,368,176*1.78*700/696],[905,14,1288,715,1080,176*1.78*701/697],[1616,16,2000,716,1791,176*1.78*700/696]])
];
const actionFrames=[
 [
 ...atlas(0,'tang1',[
 [72,12,346,421,205,284],[487,13,724,421,600,280],[898,18,1162,418,1020,274],
 [86,495,302,817,178,187],[441,431,781,819,564,271],[823,440,1232,819,988,265],
 [102,832,296,1245,168,280],[436,840,813,1245,534,275],[900,848,1176,1240,1030,273]]),
 ...atlas(0,'tang2',[
 [42,95,385,429,193,242],[513,57,723,355,615,201],[897,6,1200,426,1037,336],
 [57,514,385,781,150,178],[412,514,839,782,535,187],[886,469,1222,791,1042,229],
 [13,910,394,1244,167,244],[410,1134,855,1218,626,60],[968,805,1148,1247,1056,338]]),
 ...atlas(0,'tang3',[
 [104,9,295,414,187,294],[507,26,720,413,605,276],[910,32,1139,414,1027,259],
 [68,436,332,827,188,272],[485,437,755,827,592,275],[904,435,1147,824,1010,267],
 [76,849,400,1247,136,272],[495,1018,717,1236,597,145],[819,978,1230,1235,1014,154]])
 ],[
 ...atlas(1,'z1',[
 [97,7,342,418,205,316],[558,7,709,419,614,308],[930,8,1146,418,1016,301],
 [120,521,320,819,196,207],[469,424,776,824,587,307],[880,432,1208,821,1011,299],
 [115,836,303,1250,174,311],[449,845,809,1248,534,305],[911,843,1213,1248,1048,303]]),
 ...atlas(1,'z2',[
 [43,56,357,408,187,268],[530,26,720,358,625,230],[861,7,1189,417,1026,363],
 [42,511,394,791,154,204],[420,503,829,787,537,206],[855,441,1219,795,1030,266],
 [13,863,380,1238,171,277],[404,1120,849,1205,625,64],[946,827,1149,1249,1043,356]]),
 ...atlas(1,'z3',[
 [129,10,286,423,204,327],[519,13,748,422,622,311],[863,44,1168,419,1000,290],
 [70,438,364,846,222,309],[465,440,788,841,600,303],[877,438,1199,840,1012,303],
 [59,850,400,1246,166,304],[501,1000,722,1245,607,174],[811,971,1246,1234,989,192]])
 ]
];

function poseIndex(a){
 const m=a.act,k=m?.k;
 if(a.fall)return a.fall<6?3:a.fall<12?26:16;
 if(a.knock&&a.y)return a.vy<0?26:8;
 if(a.stun)return a.crouch?3:8;
 if(phase==='end'&&win===a.i&&elapsed>28)return 17;
 if(a.roll)return a.roll>23||a.roll<4?3:25;
 if(a.block||a.guard&&!a.walk)return a.crouch?3:2;
 if(m){
  const u=m.t-m.pre,end=u-m.active,wind=m.t/m.pre;
  if(k==='heal'||k==='item'&&a.id)return u<6?19:18;
  if(k==='wave'||k==='storm'||k==='item'){
   if(u<0)return 14;
   return u<12?15:u<20?22:19
  }
  if(k==='rise'||k==='upper')return u<0?3:end<5?11:a.y?10:19;
  if(k==='lowjab')return u<0||end>2?3:12;
  if(k==='sweep'||k==='low')return u<0||end>3?3:13;
  if(['kick','high','spin','blow'].includes(k)){
    if(u<0)return wind<.27?19:6;
    if(end>=1)return end<m.post*.53?6:19;
    return k==='kick'?24:k==='spin'?[7,6,24,6,7][Math.floor(u/4)%5]:7
  }
  if(k==='ultra'&&m.lock)return [5,4,23,4][m.count%4];
  if(k==='grab')return u<0?19:end<2?15:end<10?23:19;
  if(k==='rush')return u<0?20:end<2?23:19;
  const rear=k==='cross'||k==='ultra'||k==='chain'&&a.chain!==1;
  if(u<0)return wind<.65?(rear?21:19):22;
  if(end<1)return rear?5:4;
  return end<m.post*.42?(rear?23:22):19
 }
 if(a.y||a.back)return 10;
 if(a.crouch)return 3;
 if(a.walk){
   let step=Math.floor(tick/(a.run?4:7))%4;
   return (a.run?[9,20,1,20]:a.guard?[2,1,19,1]:[0,1,19,20])[step]
 }
 if(phase==='intro'&&elapsed<32)return 18;
 return 0
}
// Use a single full photograph per actor. In the neutral stance switch the
// entire frame, hands included. Do not separately transform or overlay a head.
const gazeState=[];
function readyView(a){
 const b=actors[1-a.i];
 if(!b)return 0;
 const dy=b.y+(b.fall?38:b.crouch||b.roll?144:statureCm[b.id]*1.6)-a.y-statureCm[a.id]*1.6;
 const diff=dy/Math.max(160,Math.abs(b.x-a.x));
 const before=gazeState[a.i];
 const last=before&&before.id===a.id&&before.f===a.f&&tick>=before.tick?before:null;
 // Separate entry and exit thresholds to avoid flicker at the jump apex.
 const view=diff>(last?.view===1?.016:.036)?1:diff<(last?.view===2?-.016:-.036)?2:0;
 if(last&&view!==last.view&&tick-last.tick<5)return last.view;
 if(!last||last.view!==view)gazeState[a.i]={id:a.id,f:a.f,tick,view};
 return view
}
function actorFrame(id,n,view){
 return n===0&&view!==null?restFrames[id][view]:actionFrames[id][n]
}
function paintFrame(ctx,fr){
 const [key,x,y,right,baseY,axis,h]=fr;
 const im=art[key];if(!ok(im))return;
 const w=right-x,span=baseY-y,scale=h/span;
 ctx.drawImage(im,x,y,w,span,(x-axis)*scale,-h,w*scale,h)
}


function title(){
 fill('#0a1021',0,0,1280,720);
 for(let s=0;s<2;s++){
  let id=s^hero,col=colors[id];
  c.save();if(s){c.translate(1280,0);c.scale(-1,1)}
  c.beginPath();c.moveTo(0,0);c.lineTo(s?550:730,0);c.lineTo(s?730:550,720);c.lineTo(0,720);c.clip();
  fill(grad(0,0,530,570,id?'#671219':'#053654','#10162d','#090c18'),0,0,1280,720);
  c.globalAlpha=.17;if(ok(art.night))c.drawImage(art.night,0,0,1280,720);c.globalAlpha=1;
  glow(180,317,565,col+'b3');
  c.globalAlpha=.36;for(let j=0;j<60;j++){let y=(j*83+clock*.012)%760;poly(col,0,y,320+j*55%460,y-86,0,y+2+j%7)}c.globalAlpha=1;
  c.fillStyle='#080b1450';for(let j=0;j<68;j++)for(let i=0;i<29;i++){c.beginPath();c.arc(i*10+(j%2)*5,j*10,2.4-i*.078,0,pi*2);c.fill()}
  if(ok(id?art.portrait:art.rivals)){
   bust(id,id?218:221,53+Math.sin(clock*.002+s)*2,id?504:492);
  }else{
   if(s){c.translate(490,0);c.scale(-1,1)}
   word('LOADING',245,280,27,col,'center',true,5)
  }
  c.restore()
 }
 poly('#ffe789',726,0,733,0,557,720,549,720);
 fill(grad(0,0,0,120,'#030717d9','#070a1500'),0,0,1280,120);
 for(let j=0;j<95;j++){let x=(j*397+clock*.012)%1280,y=(j*517+720-clock*.041%720)%720;poly(j%3?'#ffbc4b':'#fff',x,y,x+2,y+2,x+10,y-9)}
 fill(grad(0,375,0,665,'#080c1c00','#080c1c'),0,375,1280,345);
 for(let i=0;i<2;i++){
  let id=i^hero,x=i?1060:220;
  c.save();c.translate(x,448);c.rotate(-.08);
  poly('#0a0c19',-154,-18,140,-21,110,23,-128,23);
  poly(colors[id],-140,18,104,14,119,19,-135,24);
  word((i?(mode===1||mode===3?'2P':mode===2?'練習':'CPU'):'1P')+'   '+names[id],0,-2,31,'#fff','center',true);c.restore()
 }
}




function hud(){
 for(let i=0;i<2;i++){
  let a=actors[i],col=colors[a.id],x=i?1253:27,dir=i?-1:1;
  c.save();if(i){c.translate(1280,0);c.scale(-1,1)}
  poly('#080c17',15,19,571,19,592,52,562,99,105,99,93,108,15,108);
  poly(col,19,23,100,23,120,65,89,104,19,104);
  portrait(a.id,62,65,81);
  fill('#f2f3dd',113,52,447,30);fill('#342031',116,55,441,24);fill('#ff6456',116,55,441*a.trail/100,24);
  fill(grad(0,55,0,79,a.hp<25?'#ffb22b':'#fff9a6',a.hp<25?'#fd3338':'#ffcf23',a.hp<25?'#850c35':'#ed9527'),116,55,441*a.hp/100,24);
  for(let row=0;row<6;row++)for(let x=0;x<55;x++)fill('#210e323d',116+8*x+row%2*4,55+row*4,4,4);
  for(let n=1;n<10;n++)fill('#090b1640',115+44.1*n,55,2,24);
  for(let n=0;n<2;n++){let u=539-n*24;poly(wins[i]>n?'#ffd338':'#596078',u,82,u+11,82,u+5,94,u-6,94)}
  poly('#080c1c',22,614,380,614,356,657,22,657);fill('#292f44',97,625,259,21);
  let e=a.meter===300?100:a.meter%100;
  fill(a.max?'#ffda19':col,97,625,259*(a.max?a.max/540:e/100),21);
  for(let n=1;n<10;n++)fill('#080c1c60',97+n*26,625,2,21);
  c.restore();
  let align=i?'right':'left';
  word(names[a.id],x+dir*94,37,25,'#fff',align,true);word(!i?'1P':mode===0?'CPU':mode===1||net.active?'2P':dummy?'全防禦':'木人',x+dir*530,38,18,col,i?'left':'right',true);
  word(a.hp,x+dir*94,89,14,'#efefff',align);
  word(Math.floor(a.meter/100),x+dir*29,633,39,col,'center',true);word(a.max?'MAX':'POWER',x,602,20,a.max?'#ffdf33':'#fff',align,true,4);
  if(a.buff)thing("pill",x+dir*325,35,19);if(a.mt)word(a.move,x,141,25,'white',align,true,6);
  if(a.ct&&a.combo>1)word(a.combo+' HITS',x,202,44+clamp(a.ct-54,0,7)*1.3,'#ffdc42',align,true,7);
  if(a.counter>0)word('COUNTER',x,249,23,col,align,true,5);
  if(!i||mode===1||net.active)word(pads[i].show.filter(s=>tick-s.at<155).map(s=>s.t).join(' '),x+dir*370,636,20,'#eee',align,false,3)
 }
 poly('#0a0d19',565,12,715,12,685,102,595,102);
 word(mode===2?'∞':Math.ceil(seconds).toString().padStart(2,'0'),640,54,58,seconds<10?'#ff4837':'#fff','center',true);
 word('R '+round,640,91,15,'#ffde64');
 fill('#080a14ed',0,670,1280,50)
}


const music=typeof Audio==='function'?new Audio('rain-street.mp3'):null;
let musicOn=true;
if(music){music.loop=true;music.preload='none';music.volume=.29}
function syncMusic(){
 if(!music)return;
 if(!musicOn||screen!=='fight'||book||paused){music.pause();return}
 music.play().catch(()=>{})
}
$('musicTop').onclick=$('musicFight').onclick=()=>{
 musicOn=!musicOn;for(const id of ['musicTop','musicFight'])$(id).textContent='音樂　'+(musicOn?'開':'關');syncMusic()
};



const viewPoses=['平視','抬頭','低頭','備戰','移步','格擋','蹲下','直拳','重拳','提膝','側踢','受擊','衝刺','跳躍','上勾拳','蹲輕拳','掃腿','蓄力','推掌','倒地','勝利','登場','收拳','踏步','轉肩','刺拳','勾拳','前踢','翻滾','起身'];
let seen=1,frameNo=0;
function inspectDraw(){
 if($('viewer').hidden)return;
 const j=frameNo,id=seen;
 $('fighter').textContent=names[id];$('fighter').style.color=colors[id];$('cm').textContent=statureCm[id]+' CM';
 $('poseName').textContent=String(j+1).padStart(2,'0')+' / 30　'+viewPoses[j];
 const g=$('compare').getContext('2d'),f=j<3?restFrames[id][j]:actionFrames[id][j-3];
 g.setTransform(1.5,0,0,1.5,0,0);
 g.imageSmoothingQuality='high';g.fillStyle='#101729';g.fillRect(0,0,1280,720);
 if(ok(art.night)){g.globalAlpha=.67;g.drawImage(art.night,0,0,1280,720);g.globalAlpha=1}
 const bg=g.createLinearGradient(0,0,640,150);bg.addColorStop(0,colors[id]+'bb');bg.addColorStop(1,'#080c1c');
 g.fillStyle=bg;g.beginPath();g.moveTo(0,0);g.lineTo(659,0);g.lineTo(508,720);g.lineTo(0,720);g.fill();
 g.save();g.clip();
 const face=id?art.portrait:art.rivals;
 if(ok(face))g.drawImage(face,0,0,id?face.width:768,id?face.height:768,-36,80,632,632);
 g.restore();g.strokeStyle='#ffdc57';g.lineWidth=5;g.beginPath();g.moveTo(659,0);g.lineTo(508,720);g.stroke();
 const [key,x,y,r,b,axis,h]=f;
 const factor=Math.min(1.48*modelScale[id],519/h,610*(b-y)/((r-x)*h));
 const mid=932;
 g.fillStyle='#02040b88';g.beginPath();g.ellipse(mid,606,151,15,0,0,Math.PI*2);g.fill();
 g.save();g.translate(mid,605);g.scale(-factor,factor);g.translate((axis-(x+r)/2)*h/(b-y),0);paintFrame(g,f);g.restore()
}
function moveView(n){frameNo=(frameNo+n+viewPoses.length)%viewPoses.length;inspectDraw()}
function exitView(){ $('viewer').hidden=true;$('home').inert=$('top').inert=false;$('inspectOpen').focus() }
$('inspectOpen').onclick=()=>{
 seen=1;frameNo=0;$('viewer').hidden=false;$('home').inert=$('top').inert=true;$('leaveView').focus();inspectDraw();
 Promise.allSettled(photos.map(name=>art[name].decode())).then(inspectDraw)
};
$('switchView').onclick=()=>{seen^=1;inspectDraw()};
$('leaveView').onclick=exitView;
$('stepL').onclick=()=>moveView(-1);$('stepR').onclick=()=>moveView(1);
$('tryNow').onclick=()=>{hero=seen;mode=2;exitView();options();start()};
function inspectKey(e,down){
 if(!down||e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab')return;
 e.preventDefault();if(e.repeat)return;
 if(e.code==='Escape')exitView();
 if(e.code==='KeyW')$('switchView').click();
 if(e.code==='ArrowLeft'||e.code==='ArrowRight')moveView(e.code==='ArrowLeft'?-1:1);
 if(e.code==='Enter')$('tryNow').click();
 if(e.code==='Space'&&document.activeElement?.closest('#viewer button'))document.activeElement.click()
}


function showResult(){syncMusic();$('pause').hidden=false;$('result').textContent=names[actors[win].id]+' 勝利';$('detail').textContent=wins.join('　：　 ')+'　／　三戰兩勝';$('again').textContent='再戰一場　Enter';$('again').disabled=false;Snd.play('start')}
// One 1/60 s step of the rules. Reads and writes only: actors balls pads phase tick stop round seconds elapsed win wins msg cut
function physics(){
 inSim=true;
 try{
  tick++;
  if(stop>0){stop--;if(!stop)cut=null;return}
  if(phase==='over')return;
  elapsed++;
  if(phase==='intro'){if(elapsed===53)ev('fight');if(elapsed>=82){phase='play';elapsed=0}return}
  if(phase==='end'){
   if(win>=0&&elapsed<60&&elapsed%2)return; // slow motion on the finishing blow
   const b=actors[1-win];if(b&&b.hp<=0&&b.y>0){b.vy-=.7;b.y=Math.max(0,b.y+b.vy*.6);b.x=clamp(b.x+b.vx*.6,93,1187);b.vx*=.93;if(b.y===0){b.fall=100;ev('thud',b.x)}}
   if(elapsed>150){if(wins.includes(2))phase='over';else{round++;newRound()}}
   return
  }
  if(mode!==2)seconds=Math.max(0,60-elapsed/60);
  const [a,b]=actors;step(a,b);step(b,a);separate();
  if(!cut){const j=tick%2;attack(actors[j],actors[1-j]);if(phase==='play')attack(actors[1-j],actors[j]);separate();if(phase==='play')projectiles()}
  if(seconds<=0&&phase==='play')end(a.hp===b.hp?-1:a.hp>b.hp?0:1,a.hp===b.hp?'平手':'時間到')
 }finally{inSim=false}
}
