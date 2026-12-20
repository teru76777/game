{
const $=i=>document.getElementById(i),cv=$('cv'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,sleep=ms=>new Promise(r=>setTimeout(r,ms));
let S=null,run=0,sel=0,phase='menu',charge=0,chT=0,objs=[],parts=[],texts=[],trail=[],old=[[],[]],pose=['idle','idle'],poseT=[0,0],say=[null,null],shake=0,truck=null,sky=null,win=null,debris=[],stuck=[],mute=false,mode='cpu',human=0,level=1,camX=1000,wallY=0,flashT=0,W=1,H=1,sc=1,ox=0,oy=0,aiP=null;
try{const s=JSON.parse(localStorage.getItem('throw-fight')||'{}');mode=s.mode||mode;human=s.human??human;level=s.level??level;mute=!!s.mute}catch{}
const save=()=>{try{localStorage.setItem('throw-fight',JSON.stringify({mode,human,level,mute,spd}))}catch{}};
// ---------- 圖片 ----------
const IM={},names=['cash','bird','flag','wine','shroom','case','keyboard','flash','steak','truck','tea','exam','badge','pill','yogurt','heart','wafer','trash','wall','dancer0','dancer1'];
for(const p of['idle','wind','throw','hit','happy','win'])names.push('a_'+p,'b_'+p);names.push('b_phone');
for(const n of names){IM[n]=new Image();IM[n].src='images/'+n+'.webp'}IM.bg=new Image();IM.bg.src='images/bg.jpg';
const ICON={phone:'flash.webp'},ready=i=>i.complete&&i.naturalWidth;
const FACE=[{idle:'a_win',happy:'a_smile',hit:'a_hit',win:'a_smile',sad:'a_hit'},{idle:'b_idle',happy:'b_smile',hit:'b_hit',win:'b_smile',phone:'b_phone',talk:'b_glass',shock:'b_shock',sad:'b_hit'}];
let faceT=[0,0];const face=(s,k,ms)=>{const f=$('f'+s),n=FACE[s][k]||FACE[s].idle;if(!f.src.endsWith('/'+n+'.jpg'))f.src='images/'+n+'.jpg';faceT[s]=ms?performance.now()+ms:0};
// ---------- 聲音 ----------
let ac;const tone=(f,to,d,ty='triangle',v=.14,w=0)=>{if(mute||!ac)return;const t=ac.currentTime+w,o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)};
const noise=(d,v=.2,fq=1200,w=0)=>{if(mute||!ac)return;const n=ac.sampleRate*d,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;f.frequency.value=fq;a.gain.value=v;s.connect(f).connect(a).connect(ac.destination);s.start(ac.currentTime+w)};
const snd={whoosh:()=>noise(.28,.25,900),hit:()=>{noise(.16,.5,700);tone(190,60,.2,'sine',.35)},head:()=>{snd.hit();tone(880,420,.25,'square',.08)},ground:()=>noise(.18,.3,400),glass:()=>{noise(.35,.35,6000);[2100,2700,3300].forEach((f,i)=>tone(f,f*.8,.15,'sine',.07,i*.04))},heal:()=>[523,659,784].forEach((f,i)=>tone(f,f,.22,'sine',.14,i*.09)),love:()=>[784,988,1175].forEach((f,i)=>tone(f,f*1.02,.2,'sine',.1,i*.07)),horn:()=>{tone(311,305,.5,'sawtooth',.12);tone(392,386,.5,'sawtooth',.12)},boom:()=>{noise(.8,.8,500);tone(120,30,.7,'sine',.5)},tick:()=>tone(1200,1200,.04,'square',.04),no:()=>tone(220,140,.35,'sawtooth',.12),win:()=>[523,523,523,698,880,784,698,880,1047].forEach((f,i)=>tone(f,f,.22,'triangle',.18,i*.13))};
// 台詞排隊：一句講完才講下一句，不會互相打斷
let vq=[],vnow=null,spd=1;try{spd=+(JSON.parse(localStorage.getItem('throw-fight')||'{}').spd??1)}catch{}
// 手機的語音引擎會把同樣的倍率唸得快很多，所以依裝置換算；選單的「語速」再微調
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1,DROID=/Android/.test(navigator.userAgent),rate=r=>Math.max(.6,Math.min(3,(1+(r-1)*(IOS?.15:DROID?.5:1))*[.82,1,1.2][spd]));
const nextLine=()=>{const x=vnow=vq.shift()||null;if(!x)return;const done=()=>{if(vnow!==x)return;say[x.s]={t:x.t,e:performance.now()+350};nextLine()};say[x.s]={t:x.t,e:performance.now()+9000};
 try{const q=speechSynthesis,vo=!mute&&q.getVoices().find(v=>/zh[-_]TW/i.test(v.lang));if(vo){const u=x.u=new SpeechSynthesisUtterance(x.t.replace(/～/g,'').replace(/ㄚ/g,'啊').replace(/齁/g,'吼').replace('5 萬','五萬'));u.voice=vo;u.lang='zh-TW';u.rate=rate(x.r);u.onend=u.onerror=done;q.speak(u);setTimeout(done,4500);return}}catch{}
 setTimeout(done,Math.min(1900,500+x.t.length*95))};
const hush=()=>{vq=[];vnow=null;try{speechSynthesis.cancel()}catch{}};
const quiet=async cap=>{const r=run,t=performance.now();while(vnow&&r===run&&performance.now()-t<cap)await sleep(60)};
const talk=(s,t,ms,r=1.35)=>{if(vq.length>1)return;vq.push({s,t,r});if(!vnow)nextLine()},pick=a=>a[Math.floor(Math.random()*a.length)],line=(s,a,ms)=>{const x=pick(a);Array.isArray(x)?talk(s,x[0],ms,x[1]):talk(s,x,ms)};
const BARK=[{good:['安啦安啦！','老爸不是故意的啦～',['你吃你吃！',2.1]],hurt:['唉唷…','少年仔不要這樣','厚，生氣了喔'],miss:['歹勢，老花啦～','風太大啦！']},{good:['砍了他們～','我可以再射 10 秒！','奶奶總說～','我跟你說齁…'],hurt:['ㄚㄚ我沒有那個！','齁！我的滑鼠！','齁！我的鍵盤！','齁齁齁！'],miss:['我們不打中是有原因的','ㄚㄚ我沒有那個…','齁齁齁！']}];
const setPose=(s,p,ms)=>{pose[s]=p;poseT[s]=ms?performance.now()+ms:0};
// ---------- 畫面 ----------
function size(){const r=$('stage').getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;cv._d=d}
new ResizeObserver(size).observe($('stage'));size();
const sh=(x,y,w,a=.34)=>{const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(15,20,30,${a})`);q.addColorStop(.55,`rgba(15,20,30,${a*.7})`);q.addColorStop(1,'rgba(15,20,30,0)');g.save();g.translate(x,y);g.scale(w,w*.16);g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()};
const spr=(n,x,y,w,rot=0,fx=1,a=1)=>{const i=IM[n];if(!ready(i))return;const h=w*i.naturalHeight/i.naturalWidth;g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(rot);g.scale(fx,1);g.drawImage(i,-w/2,-h/2,w,h);g.restore()};
const CW=500;// 角色圖寬；腳底在圖高 711/800
function person(s,T){
 const q=P0[s],n=(s?'b_':'a_')+pose[s],i=IM[n];if(!ready(i))return;const k=CW*(s?1:.98),h=k*i.naturalHeight/i.naturalWidth,br=calm?0:Math.sin(T/480+s*2)*.008;
 sh(q.x,GY,s?170:140,.5);g.save();g.translate(q.x,GY+4);
 if(win!=null&&win!==s){g.translate(q.d*130,-34);g.rotate(-q.d*1.45)}
 else if(pose[s]==='hit'&&!calm)g.translate(Math.sin(T/22)*6,0);
 else if(win===s&&!calm)g.translate(0,-Math.abs(Math.sin(T/170))*34);
 g.scale(q.d*(1-br*.5),1+br);g.drawImage(i,-k/2,-h*711/800,k,h);g.restore();
 if(S&&S.guard[s]&&win==null)spr('case',q.x-q.d*56,GY-256+(calm?0:Math.sin(T/480)*2),150,-.16*q.d,q.d);
 if(phase==='aim'||phase==='charge')if(S.turn===s&&!aiP){const it=ITEMS[s][sel],p=phase==='charge';if(it.kind==='throw')spr(it.k==='phone'?'flash':it.k,q.x-q.d*(p?112:78),GY-(p?292:205),it.sz*.62,-q.d*.5)}
}
function bubble(s){const b=say[s];if(!b||performance.now()>b.e)return;const q=P0[s];g.font='900 34px "Noto Sans TC",sans-serif';const L=[];let l='';for(const c of b.t){if(g.measureText(l+c).width>450){L.push(l);l=''}l+=c}L.push(l);
 const w=Math.max(...L.map(t=>g.measureText(t).width))+48,h=L.length*44+30,yt=oy+(H<430?70:60)/sc,side=GY-355-h<yt,x=side?(q.d>0?q.x+96:q.x-96-w):Math.max(10,Math.min(1990-w,q.x-w/2+q.d*60)),y=side?Math.max(yt,GY-300):GY-355-h;g.fillStyle='#fff';g.strokeStyle='#1c2320';g.lineWidth=5;g.lineJoin='round';g.beginPath();g.roundRect(x,y,w,h,20);g.stroke();g.fill();g.beginPath();if(side){const e=q.x+q.d*99;g.moveTo(e,y+h/2-14);g.lineTo(e-q.d*30,y+h/2+4);g.lineTo(e,y+h/2+16)}else{g.moveTo(q.x+q.d*14,y+h-3);g.lineTo(q.x+q.d*18,y+h+28);g.lineTo(q.x+q.d*52,y+h-3)}g.stroke();g.fill();
 g.fillStyle='#1c2320';g.textAlign='left';g.textBaseline='middle';L.forEach((t,i)=>g.fillText(t,x+24,y+37+i*44))}
function draw(T){
 requestAnimationFrame(draw);const now=performance.now();
 for(const s of[0,1]){if(poseT[s]&&now>poseT[s]){pose[s]=win===s?'win':'idle';poseT[s]=0}if(faceT[s]&&now>faceT[s])face(s,win===s?'win':win!=null?'sad':S&&S.hp[s]<25?'sad':'idle')}
 // 鏡頭：寬螢幕看全景，直式螢幕跟著人或道具走
 const asp=W/H,vw=Math.min(2000,Math.max(1500*asp,Math.min(2000,1880*asp)));sc=W/vw;const lead=objs[0];
 let tx=truck?truck.x:lead?lead.x:S?(win!=null?P0[win].x:P0[S.turn].x+(phase==='charge'||phase==='aim'?P0[S.turn].d*vw*.18:0)):1000;tx=Math.max(vw/2,Math.min(2000-vw/2,tx));camX+=(tx-camX)*(calm?1:.09);if(vw>1995)camX=1000;
 const vh=H/sc;let bot=1000;if(vh<1000)bot=985;if(lead&&vh<1000&&lead.y<bot-vh+90)bot=Math.max(vh-900,lead.y+vh-90);sky=sky==null?bot:sky+(bot-sky)*.15;
 const d=cv._d,sx=shake>0&&!calm?(Math.random()-.5)*shake:0,sy=shake>0&&!calm?(Math.random()-.5)*shake:0;shake*=.9;if(shake<.5)shake=0;
 ox=camX-vw/2+sx;oy=sky-vh+sy;g.setTransform(sc*d,0,0,sc*d,-ox*sc*d,-oy*sc*d);
 g.fillStyle='#3e80c4';g.fillRect(ox,oy,vw,vh);if(ready(IM.bg))g.drawImage(IM.bg,0,-900,2000,1900);
 sh(330-190,GY-30,80,.4);spr('trash',135,GY-92,150);
 const wh=S?S.wallH:400;wallY+=(wh-wallY)*.2;if(ready(IM.wall)){const i=IM.wall,w=168,f=w/i.naturalWidth,full=i.naturalHeight*f,cut=Math.max(0,full-28-wallY);sh(WX,GY+4,130,.5);g.drawImage(i,0,cut>4?cut/f+34:0,i.naturalWidth,(wallY+28)/f,WX-w/2,GY+14-wallY,w,wallY);
  if(cut>20){g.fillStyle='#9d988f';for(let k=0;k<7;k++){g.beginPath();const x=WX-62+k*20;g.moveTo(x-13,GY+20-wallY);g.lineTo(x-4+k%3*5,GY+14-wallY-12-(k*37%22));g.lineTo(x+15,GY+20-wallY);g.fill()}}}
 debris.forEach(o=>{g.save();g.translate(o.x,o.y);g.rotate(o.r);g.fillStyle=o.c;g.fillRect(-o.s/2,-o.s*.35,o.s,o.s*.7);g.fillStyle='#0002';g.fillRect(-o.s/2,o.s*.1,o.s,o.s*.25);g.restore()});
 stuck.forEach(o=>{sh(o.x,GY+o.z,60,.35);spr(o.k,o.x,o.y+o.z,o.w,o.r,o.f)});
 if(S&&(phase==='aim'||phase==='charge')&&!aiP){g.fillStyle='#fff9';for(const p of old[S.turn]){g.beginPath();g.arc(p[0],p[1],5,0,7);g.fill()}}
 if(win!=null)party(T);
 person(0,T);person(1,T);
 if(truck){sh(truck.x,GY+6,330,.5);spr('truck',truck.x,GY-146+(truck.y||0)+Math.sin(T/30)*2,660,truck.r||0,1)}
 for(const o of objs)drawObj(o,T);
 parts=parts.filter(p=>{p.t+=.016;if(p.t>p.l)return false;p.vy+=p.g*.016;p.x+=p.vx*.016;p.y+=p.vy*.016;if(p.y>GY+30&&p.g>0){p.y=GY+30;p.vy*=-.35;p.vx*=.7}const a=1-p.t/p.l;g.globalAlpha=Math.min(1,a*1.6);if(p.im)spr(p.im,p.x,p.y,p.s,p.r+p.t*p.w);else{g.fillStyle=p.c;g.beginPath();p.sq?(g.save(),g.translate(p.x,p.y),g.rotate(p.r+p.t*p.w),g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2),g.restore()):(g.arc(p.x,p.y,p.s*(p.grow?1+p.t*2:a),0,7),g.fill())}g.globalAlpha=1;return true});
 if(flashT>0){if(!calm){g.globalAlpha=flashT*.7;g.fillStyle='#fff';g.fillRect(ox,oy,vw,vh);g.globalAlpha=1}flashT-=.05}
 if(phase==='charge')bar();
 texts=texts.filter(t=>{t.t+=.016;if(t.t>1.3)return false;const e=Math.min(1,t.t*7);g.globalAlpha=Math.min(1,(1.3-t.t)*3);g.font=`900 ${t.s*(1.5-.5*e)}px "Noto Sans TC",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=11;g.strokeStyle='#1c2320';g.strokeText(t.x_,t.x,t.y-t.t*60);g.fillStyle=t.c;g.fillText(t.x_,t.x,t.y-t.t*60);g.globalAlpha=1;return true});
 bubble(0);bubble(1);
 if(phase==='aim'&&!aiP&&S){const q=P0[S.turn],j=calm?0:Math.sin(T/170)*8;g.fillStyle='#f2c230';g.strokeStyle='#1c2320';g.lineWidth=5;g.beginPath();g.moveTo(q.x-22,GY-352+j);g.lineTo(q.x+22,GY-352+j);g.lineTo(q.x,GY-322+j);g.closePath();g.stroke();g.fill()}
}
function bar(){const s=S.turn,q=P0[s],w=56,h=250,x=q.x-q.d*200-w/2,y=GY-330,l=S.last[s];g.fillStyle='#1c2320';g.beginPath();g.roundRect(x-7,y-7,w+14,h+14,16);g.fill();const gr=g.createLinearGradient(0,y+h,0,y);gr.addColorStop(0,'#3fb55b');gr.addColorStop(.6,'#f2c230');gr.addColorStop(1,'#e5393f');g.fillStyle='#48504c';g.fillRect(x,y,w,h);g.fillStyle=ITEMS[s][sel].kind==='truck'?'#8a9690':gr;g.fillRect(x,y+h*(1-charge),w,h*charge);
 if(ITEMS[s][sel].kind==='truck'){g.strokeStyle='#fff';g.lineWidth=6;const z=S.zone;g.fillStyle='#ffe14d';g.fillRect(x,y+h*(1-z-ZW),w,h*ZW);g.fillStyle='#1c2320';g.fillRect(x-14,y+h*(1-charge)-4,w+28,8);g.strokeRect(x-5,y+h*(1-z-ZW),w+10,h*ZW)}else if(l!=null){g.fillStyle='#fff';g.fillRect(x-14,y+h*(1-l)-3,w+28,6)}}
function drawObj(o,T){
 const it=o.it;
 sh(o.x,GY+8,Math.max(26,(it.sz||90)*.45*(1-Math.max(0,GY-o.y)/2200)),.35);
 if(it.k==='phone'&&!o.rain){spr('heart',o.x,o.y,92+Math.sin(T/80+o.i)*10,Math.sin(T/150+o.i)*.3);if(Math.random()<.5)parts.push({x:o.x,y:o.y,vx:0,vy:20,g:0,t:0,l:.5,s:9,c:'#ffc2da'});return}
 const k=it.k,up=k==='flag'||k==='bird';let r=up?Math.atan2(o.vy,o.vx*P0[o.side].d)*P0[o.side].d*(k==='flag'?1:.6)+(k==='flag'?P0[o.side].d*1.1:0):o.t*(it.slow?1.2:k==='cash'?4:7)*P0[o.side].d;
 spr(k==='phone'?'flash':k,o.x,o.y,it.sz,r,k==='bird'?P0[o.side].d:1)}
function party(T){const x=P0[win].x;for(const q of[-1,1]){const f=Math.floor(T/300+(q>0?1:0))%2,dx=x+q*(win?215:205);sh(dx,GY+10,80,.45);spr('dancer'+f,dx,GY-142-(calm?0:Math.abs(Math.sin(T/190+q))*16),250)}
 if(Math.random()<.5&&!calm)parts.push({x:x-420+Math.random()*840,y:GY-760,vx:(Math.random()-.5)*80,vy:120,g:90,t:0,l:3.4,s:18+Math.random()*12,c:pick(['#e5393f','#f2c230','#fff3c4','#e7a320']),sq:1,r:Math.random()*6,w:5})}
const boom=(x,y,c,n=16,v=330,s=12,sq)=>{for(let i=0;i<n;i++){const a=Math.random()*6.3,q=v*(.3+Math.random()*.8);parts.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-120,g:900,t:0,l:.5+Math.random()*.6,s:s*(.5+Math.random()),c:pick(c),sq,r:a,w:8})}};
const num=(x,y,t,c='#fff',s=72)=>texts.push({x,y,x_:t,c,s,t:0});
// ---------- 介面 ----------
function ui(){
 if(!S)return;for(const s of[0,1]){const p=$('p'+s),h=Math.max(0,S.hp[s]);p.classList.toggle('on',S.turn===s&&win==null);const b=p.querySelector('.hp');b.classList.toggle('low',h<=25);b.children[0].style.width=b.children[1].style.width=h+'%';p.querySelector('.fx').textContent=[S.buff[s]?'排糖藥加持 1.5 倍':'',S.guard[s]?'扛著行李箱 傷害少四成':'',{blind:'看不到風向',drunk:'喝醉了',fast:'手忙腳亂'}[S.fx[s]]||''].filter(Boolean).join('、')}
 const bl=S.fx[S.turn]==='blind'&&(mode==='2p'||S.turn===human),w=S.wind;$('wt').textContent=bl?'風向 ？？？':w?`風力 ${Math.abs(w)/10}`:'無風';const l=Math.abs(w)/140*36+(w?8:0),q=w<0?-1:1,c=44;$('wa').setAttribute('d',bl||!w?'':`M${c-q*l} 8H${c+q*(l-9)}V2L${c+q*l} 11L${c+q*(l-9)} 20V14H${c-q*l}Z`);
 const s=mode==='cpu'?human:S.turn,mine=phase==='aim'&&!aiP&&S.turn===s;$('bar').className=s?'b':'';
 const key=[s,mine,sel,S.left[s].join()].join('|');if($('items').dataset.k!==key){$('items').dataset.k=key;const sl=$('items').scrollLeft;$('items').innerHTML=ITEMS[s].map((it,i)=>`<button data-i="${i}" aria-pressed="${i===sel&&mine}" ${!mine||S.left[s][i]===0?'disabled':''}><span>${S.left[s][i]<0?'∞':S.left[s][i]}</span>${it.ult?'<span class="u">大招</span>':''}<img alt="" src="images/${ICON[it.k]||it.k+'.webp'}">${it.name}</button>`).join('');$('items').scrollLeft=sl}
 const it=ITEMS[s][sel],who=['堂堂','中平'][S.turn];
 $('tip').innerHTML=win!=null?`${['堂堂','中平'][win]}獲勝！`:aiP?`${who}（電腦）準備中…`:phase==='aim'?`${mode==='2p'?`<em>${who}</em>的回合　`:''}<em>${it.name}</em>：${it.tip}。${it.kind==='self'?'點畫面使用':'按住畫面蓄力'}`:phase==='charge'?(it.kind==='truck'?'看準，停在黃色區！':'放開就丟！白線是你上次的力道'):objs[0]?.it.dive&&!objs[0].dived&&(mode==='2p'||S.turn===human)?'<em>點畫面俯衝！</em>':'　'}
// ---------- 回合 ----------
async function turn(resume){
 const r=run,s=S.turn;if(!resume&&startTurn(S)){debris=[];num(WX,GY-440,'圍牆修好了','#fff',50);snd.ground()}phase='aim';if(mode==='2p'||s===human&&!S.left[s][sel])sel=0;aiP=mode==='cpu'&&s!==human;ui();
 if(aiP){await sleep(900);if(r!==run)return;const a=ai(S,s);const it=ITEMS[s][a.i];if(it.kind==='throw'||it.kind==='truck'){setPose(s,'wind');await sleep(550);if(r!==run)return}await use(s,it,a.p,a.e)}}
function over(){return S.hp[0]<=0||S.hp[1]<=0}
async function use(s,it,p,ae){
 const r=run,T=1-s,q=P0[s];phase='fly';const i=ITEMS[s].indexOf(it);if(S.left[s][i]>0)S.left[s][i]--;line(s,it.say,2100);if(it.kind!=='self')S.fx[s]=null;ui();let dealt=0;
 const give=(d,x,y,hd)=>{if(!d)return;const gd=S.guard[T];if(gd){d=Math.max(1,Math.round(d*GUARD));boom(x-P0[T].d*50,GY-270,['#c9702a','#f2c230'],8,220,10,1)}S.hp[T]=Math.max(0,S.hp[T]-d);dealt+=d;num(x,y,(gd?'扛住 ':hd?'爆頭 ':'')+'-'+d,hd?'#f2c230':'#fff',hd?86:72);setPose(T,'hit',1200);face(T,'hit',1900);shake=Math.max(shake,d*1.1);ui()};
 if(it.kind==='self'){
  setPose(s,'happy',1100);face(s,'happy',1400);parts.push({x:q.x+q.d*70,y:GY-250,vx:0,vy:-60,g:0,t:0,l:1,s:120,im:it.k,r:0,w:0});snd.heal();
  if(it.heal){S.hp[s]=Math.min(100,S.hp[s]+it.heal);num(q.x,GY-330,'+'+it.heal,'#8df5a0')}else if(it.guard){S.guard[s]=1;num(q.x,GY-360,'傷害少四成！','#f2c230',60)}else{S.buff[s]=1;num(q.x,GY-330,'1.5 倍！','#f2c230')}ui();await sleep(1200);if(r!==run)return;if(it.free){sel=0;return turn(true)}}
 else if(it.kind==='throw'){
  S.last[s]=p;if(it.k==='phone'){setPose(s,'phone',2600);face(s,'phone',3200);snd.love()}else setPose(s,'throw',520);snd.whoosh();if(it.k==='bird')boom(135,GY-190,['#2a2c33','#55605a'],12,260,10,1);if(it.ult)face(T,'shock',1600);
  objs=launch(S,s,it,p);if(it.dive&&ae!=null)objs[0].diveAt=P0[T].x-q.d*45+ae;trail=[];ui();let acc=0,lt=performance.now();
  await new Promise(done=>{const f=()=>{if(r!==run)return done();const n=performance.now();acc+=Math.min(.05,(n-lt)/1000)*1.15;lt=n;while(acc>1/90&&objs.length){acc-=1/90;const nx=[];for(const o of objs){if(!o.sub&&!o.i&&trail.length<90&&Math.round(o.t*90)%5===0)trail.push([o.x,o.y]);const e=step(S,o,1/90);if(!e){nx.push(o);continue}
     if(e==='bounce'){snd.ground();boom(o.x,o.y+20,['#d9d2c0'],5,120,8);nx.push(o);continue}if(e==='split'){snd.love();noise(.25,.5,5000);flashT=1;boom(o.x,o.y,['#fff','#ff5b93','#ffc2da','#ffe14d'],34,520,15);nx.push(...splitUp(o).map(a=>({...a,sub:1})));continue}land(o,e)}objs=nx}
    objs.length?requestAnimationFrame(f):done()};f()});if(r!==run)return;old[s]=trail;
  function land(o,e){const d=damage(S,s,it,e,o),hd=e==='head';if(e==='out')return;give(d,P0[T].x,GY-320-(objs.length%3)*26,hd);
   if(it.k==='wine'){snd.glass();boom(o.x,o.y,['#7c1626','#a01c30','#1c3a22'],26,420,12)}else if(hd)snd.head();else if(e==='ground')snd.ground();else snd.hit();
   if(it.k==='cash')for(let k=0;k<12;k++)parts.push({x:o.x,y:o.y,vx:(Math.random()-.5)*420,vy:-260-Math.random()*260,g:420,t:0,l:1.6,s:38,c:pick(['#7ea6cb','#5b88b5','#a9c5de']),sq:1,r:Math.random()*6,w:6});
   else if(it.k==='tea')boom(o.x,o.y,['#d8a53a','#f0d27a'],16,320,10);else if(it.k==='phone'){snd.love();boom(o.x,o.y,['#ff5b93','#ffc2da'],9,220,9)}else if(it.k==='keyboard'){[0,1,2,3].forEach(i=>tone(1500+i*300,700,.05,'square',.06,i*.04));boom(o.x,o.y-20,['#f1efe9','#f1efe9','#3fb0c9','#e8484f','#1b1c21'],34,600,26,1)}else if(it.k==='shroom')boom(o.x,o.y,['#7d2c9e','#c7f24a','#a65fc4'],24,300,18);else if(it.k==='bird')boom(o.x,o.y,['#2f86d6','#9cc9f2','#fff'],18,300,11,1);else boom(o.x,o.y,['#fff','#f2c230','#e8dcc0'],10,260,9);
   if(it.k==='flag')stuck.push({k:'flag',x:e==='wall'?WX-q.d*50:o.x,y:GY-60,w:150,r:q.d*.15,f:1,z:8});
   if(it.ult){snd.boom();shake=34;boom(o.x,o.y,['#c4101c','#0c0c0f','#fff','#e8484f'],44,620,16,1);if(e==='wall')breakWall(190)}
   if(stuck.length>5)stuck.shift()}}
 else if(it.kind==='truck'){
  const h=truckHit(S,p),d=Math.round(truckDmg(S,p)*(S.buff[s]?BUFF:1));face(T,'shock',1800);setPose(s,'happy',900);snd.horn();num(q.x+200,GY-420,{over:'油門踩過頭！',hit:'完美油門！',graze:'差一點點…',stall:'太小力了…'}[h],h==='hit'?'#8df5a0':'#f2c230',60);truck={x:-380};await go(WX-(h==='over'?520:330),1900);if(r!==run)return;
  if(h==='over'){snd.whoosh();snd.horn();const x0=truck.x,t0=performance.now();setTimeout(()=>r===run&&talk(T,'ㄚㄚ我沒有叫貨！',1600),700);await new Promise(done=>{const f=()=>{if(r!==run||!truck)return done();const u=Math.min(1,(performance.now()-t0)/1500);truck.x=x0+1950*u;truck.y=-Math.sin(u*Math.PI*.82)*760;truck.r=-.5+u*1.15;u<1?requestAnimationFrame(f):done()};f()});if(r!==run)return;truck=null;snd.boom();shake=24}
  else{shake=h==='stall'?12:36;if(h==='stall')snd.ground();else{breakWall(190);snd.boom()}
   if(d){await go(P0[T].x-250,h==='hit'?2100:900);if(r!==run)return;give(d,P0[T].x,GY-330);snd.boom();shake=44;boom(P0[T].x-60,GY-120,['#fff','#f2c230','#9d988f'],34,560,16,1);await sleep(420)}else{num(WX-200,GY-500,'熄火了…','#fff',60);await sleep(700)}
   if(r!==run)return;await go(-420,2400);truck=null}}
 if(it.kind!=='self')S.buff[s]=0;S.guard[T]=0;await sleep(650);if(r!==run)return;
 if(dealt){if(win==null&&!over()){setPose(s,'happy',1300);face(s,'happy',1700);if(it.fx!=='quiz'&&!over())line(...(Math.random()<.5?[s,BARK[s].good]:[T,BARK[T].hurt]))}
  if(it.fx&&!over()){if(it.fx==='quiz')await quiz(T,r);else{S.fx[T]=it.fx;num(P0[T].x,GY-400,{blind:'看不到風向',drunk:'喝醉了',fast:'手忙腳亂'}[it.fx],'#f2c230',54)}}}
 else if(it.kind==='throw'){num(WX,GY-520,'沒中','#fff',60);line(s,BARK[s].miss,1900)}
 if(r!==run)return;ui();await sleep(500);await quiet(5000);if(r!==run)return;
 if(over())return finish();S.turn=T;turn()}
function go(x,v){const r=run;return new Promise(done=>{let lt=performance.now();const f=()=>{if(r!==run||!truck)return done();const n=performance.now(),d=Math.min(.05,(n-lt)/1000)*v;lt=n;const k=x-truck.x;if(Math.abs(k)<=d){truck.x=x;return done()}truck.x+=Math.sign(k)*d;if(Math.random()<.5)parts.push({x:truck.x-280,y:GY-20,vx:-60,vy:-40,g:0,t:0,l:.6,s:14,c:'#b9b4aa',grow:1});requestAnimationFrame(f)};f()})}
function breakWall(h){if(S.wallH<=h)return;S.fix=S.n+5;const a=GY-S.wallH;S.wallH=h;for(let i=0;i<22;i++)parts.push({x:WX+(Math.random()-.5)*110,y:a+Math.random()*200,vx:(Math.random()-.3)*620,vy:-260-Math.random()*420,g:1100,t:0,l:1.7,s:26+Math.random()*30,c:pick(['#a9a49b','#8d887f','#bdb8ae']),sq:1,r:Math.random()*6,w:7});for(let i=0;i<9;i++)debris.push({x:WX+(Math.random()-.5)*300,y:GY+6+Math.random()*26,s:22+Math.random()*24,r:Math.random()*3,c:pick(['#a9a49b','#8d887f','#bdb8ae'])})}
function quiz(T,r){return new Promise(async done=>{
 const z=pick(QUIZ),op=z[1].map((t,i)=>({t,ok:i===z[2]})).sort(()=>Math.random()-.5),cpu=mode==='cpu'&&T!==human;talk(1-T,'你知道嗎？',3000);$('qq').textContent=`${['堂堂','中平'][T]}，你知道嗎？${z[0]}`;$('qa').innerHTML=op.map((o,i)=>`<button data-q="${i}">${o.t}</button>`).join('');$('quiz').hidden=false;phase='quiz';
 let end=0;const bar=$('qt').firstElementChild,t0=performance.now(),fin=async i=>{if(end)return;end=1;const ok=i>=0&&op[i].ok;[...$('qa').children].forEach((b,k)=>{b.disabled=true;b.className=op[k].ok?'ok':k===i?'no':''});ok?snd.heal():snd.no();await sleep(1100);$('quiz').hidden=true;phase='fly';if(r!==run)return done();if(ok)num(P0[T].x,GY-360,'答對了！','#8df5a0',60);else{S.hp[T]=Math.max(0,S.hp[T]-10);num(P0[T].x,GY-360,'答錯 -10','#ff9b8f',66);setPose(T,'hit',1000);face(T,'hit',1600)}ui();done()};
 $('qa').onclick=e=>{const b=e.target.closest('[data-q]');if(b&&!cpu)fin(+b.dataset.q)};
 const f=()=>{if(end||r!==run){if(r!==run){$('quiz').hidden=true;done()}return}const u=(performance.now()-t0)/9000;bar.style.width=(1-u)*100+'%';u>=1?fin(-1):requestAnimationFrame(f)};f();
 if(cpu){await sleep(1700);const good=op.findIndex(o=>o.ok);fin(Math.random()<.6?good:(good+1)%3)}})}
async function finish(){
 const w=S.hp[0]>0?0:1,r=run;win=w;S.over=w;phase='end';setPose(w,'win');setPose(1-w,'hit');hush();pose[w]='win';face(w,'win');face(1-w,'sad');snd.win();talk(w,w?'要加入台積電嗎？':'九哥九哥看我看我！',5200,w?1.1:2.2);ui();await sleep(4800);if(r!==run)return;menu(`${['堂堂','中平'][w]}獲勝！`,w?'「要加入台積電嗎？」':'「九哥九哥看我看我！」','再來一場')}
function menu(h,p,b){document.querySelector('.in h1').textContent=h;document.querySelector('.in p').textContent=p;$('go').textContent=b;$('over').hidden=false;opts()}
function opts(){const mk=(id,a,v)=>$(id).innerHTML=a.map(([k,t])=>`<button data-v="${k}" aria-pressed="${k===v}">${t}</button>`).join('');mk('om',[['cpu','一個人打電腦'],['2p','兩個人輪流']],mode);mk('oh',[[0,'堂堂'],[1,'中平']],human);mk('ol',[[0,'簡單'],[1,'普通'],[2,'很準']],level);mk('os',[[0,'慢'],[1,'正常'],[2,'快']],spd);$('r1').hidden=$('r2').hidden=mode==='2p'}
function reset(){run++;hush();objs=[];parts=[];texts=[];truck=null;win=null;say=[null,null];old=[[],[]];debris=[];stuck=[];sel=0;aiP=null;pose=['idle','idle'];poseT=[0,0];face(0,'idle');face(1,'idle');$('quiz').hidden=true}
function start(){reset();S=newMatch(mode,human,level);if(location.hash==='#first')S.turn=0;$('over').hidden=true;save();talk(0,'叫爹！',1500);talk(1,'早點投降，我要去講電話了',2000);turn()}
// ---------- 操作 ----------
const canAct=()=>S&&phase==='aim'&&!aiP&&$('over').hidden;
function down(){if(phase==='fly'&&!aiP&&objs[0]?.it.dive&&(mode==='2p'||S.turn===human)){if(dive(objs[0])){snd.whoosh();num(objs[0].x,objs[0].y-60,'俯衝！','#9cc9f2',54);ui()}return}if(!canAct())return;const it=ITEMS[S.turn][sel];if(S.left[S.turn][sel]===0)return;if(it.kind!=='throw'&&it.kind!=='truck')return void use(S.turn,it,1);phase='charge';charge=0;chT=0;setPose(S.turn,'wind');ui();let lt=performance.now(),r=run,seed=Math.random()*9;const f=()=>{if(phase!=='charge'||r!==run)return;const n=performance.now(),e=S.fx[S.turn];chT+=(n-lt)/1000*(ITEMS[S.turn][sel].kind==='truck'?1.5:e==='fast'?1.75:ITEMS[S.turn][sel].kind==='truck'?1.3:e==='drunk'?1+.85*Math.sin(n/230+seed):1);lt=n;const u=(chT/1.25)%2;charge=u<1?u:2-u;requestAnimationFrame(f)};f()}
function up(){if(phase!=='charge')return;const p=charge;if(chT<.06){phase='aim';setPose(S.turn,'idle');ui();return}use(S.turn,ITEMS[S.turn][sel],p)}
// iPhone 長按會跳出放大鏡並中斷蓄力，先擋掉
$('stage').addEventListener('touchstart',e=>{if(!e.target.closest('button'))e.preventDefault()},{passive:false});
$('stage').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;try{$('stage').setPointerCapture(e.pointerId)}catch{}down()});
addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('contextmenu',e=>{if(e.target.closest('#stage'))e.preventDefault()});
addEventListener('pointerdown',()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}},true);
addEventListener('keydown',e=>{if(!$('over').hidden||!$('quiz').hidden)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)down()}const n=+e.key;if(n&&canAct()&&S.left[S.turn][n-1]){sel=n-1;ui()}});
addEventListener('keyup',e=>{if(e.code==='Space'&&phase==='charge'){e.preventDefault();up()}});
$('items').onclick=e=>{const b=e.target.closest('[data-i]');if(b&&canAct()){sel=+b.dataset.i;snd.tick();ui();b.blur()}};
for(const[i,f]of[['om',v=>mode=v],['oh',v=>human=+v],['ol',v=>level=+v],['os',v=>{spd=+v;save();hush();talk(0,'九哥九哥看我看我！')}]])$(i).onclick=e=>{const b=e.target.closest('[data-v]');if(b){f(b.dataset.v);opts()}};
const mt=()=>$('mute').setAttribute('aria-pressed',mute);$('mute').onclick=()=>{mute=!mute;$('mute').textContent=mute?'開聲音':'靜音';mt();save();try{speechSynthesis.cancel()}catch{}};if(mute)$('mute').textContent='開聲音';mt();
$('menu').onclick=()=>{reset();S=null;phase='menu';ui();menu('堂堂大戰中平','按住畫面蓄力，放開就丟。看準風向，越過圍牆打中對方。','開打')};$('go').onclick=start;
const hot=window.claude?.hot;hot?.snapshot?.(()=>({S:snap}));let snap=null;setInterval(()=>{if(phase==='aim'&&S)snap=JSON.parse(JSON.stringify(S));if(!S||win!=null)snap=null},400);
const boot=d=>{if(d?.S?.v===3){S=d.S;mode=S.mode;human=S.human;level=S.level;$('over').hidden=true;turn(true)}};
opts();document.body.classList.add('js');$('nojs').hidden=true;$('go').hidden=false;requestAnimationFrame(draw);hot?.ready?hot.ready(boot):boot(hot?.data);
window.__t={get S(){return S},get phase(){return phase},get ai(){return aiP},get charge(){return charge},set charge(v){charge=v},set sel(v){sel=v;ui()},use:(i,p)=>use(S.turn,ITEMS[S.turn][i],p),finish,get win(){return win},down,set old(v){old[S.turn]=v}};
}
