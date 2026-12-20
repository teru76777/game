// ===== 規則與物理：不碰畫面 =====
const BUFF=1.5,GUARD=.6;// 排糖藥加成、行李箱減傷
const GY=862,WX=1000,WW=62,G=900,ANG=58*Math.PI/180;
const P0=[{x:330,d:1,hw:52,h:282,max:100},{x:1670,d:-1,hw:78,h:290,max:100}];
// n 次數（-1 無限）  kind：throw 投擲 / self 對自己用 / truck / hearts / talk
// say 裡的 [台詞, 語速] 代表要講很快
const ITEMS=[
 [{k:'cash',n:-1,kind:'throw',name:'一疊鈔票',dmg:14,r:30,sz:92,tip:'無限使用，力道穩定',say:['拿去，老爸請客！',['你吃你吃你吃！',2.1]]},
  {k:'bird',n:2,kind:'throw',name:'垃圾青鳥',dmg:19,r:34,sz:120,dive:1,g:.6,w:.6,tip:'滑翔飛行，飛到對方頭上時再點一下畫面俯衝',say:['垃圾青鳥！']},
  {k:'flag',n:2,kind:'throw',name:'冥進洞旗',dmg:13,r:38,sz:170,fx:'blind',tip:'打中後，對方下回合看不到風向',say:['吸冥進洞！']},
  {k:'wine',n:2,kind:'throw',name:'高級紅酒',dmg:12,r:32,sz:140,splash:190,fx:'drunk',tip:'碎開範圍大，被灑到會醉，力道條忽快忽慢',say:['一支 5 萬，請你喝啦！']},
  {k:'shroom',n:2,kind:'throw',name:'毒蘑菇',dmg:16,r:34,sz:128,bounce:2,tip:'落地會往前彈，沒丟準也有機會',say:['嘿嘿，吃屎囉！']},
  {k:'steak',n:1,kind:'self',name:'牛排',heal:28,tip:'吃掉回復 28 血，用掉這回合',say:[['你吃你吃你吃！',2.1]]},
  {k:'case',n:1,kind:'self',name:'行李箱',guard:1,free:1,tip:'不用回合，扛在肩上，對方下回合的傷害少四成，扛完還能繼續丟',say:[['我扛我扛！',1.9]]},
  {k:'truck',n:1,kind:'truck',name:'郵務卡車',dmg:36,ult:1,tip:'大招！放開的時機要落在黃色區，太小會熄火，太大會整台飛過頭',say:['弄齁一夕！']}],
 [{k:'tea',n:-1,kind:'throw',name:'無糖綠茶',dmg:16,r:30,sz:128,tip:'無限使用，力道穩定',say:['奶奶總說，要喝無糖的～','我們不加糖是有原因的','奶奶總說～']},
  {k:'exam',n:2,kind:'throw',name:'你知道嗎',dmg:9,r:38,sz:124,fx:'quiz',tip:'打中要答題，答錯再扣 10 血',say:['你知道嗎？']},
  {k:'keyboard',n:2,kind:'throw',name:'暴怒鍵盤',dmg:12,r:38,sz:180,splash:180,fx:'fast',tip:'鍵帽噴得很開，被噴到會手忙腳亂，力道條變快',say:['齁！我的鍵盤！','齁！我的滑鼠！']},
  {k:'badge',n:2,kind:'throw',name:'識別證',dmg:16,r:32,sz:140,bounce:2,tip:'落地會往前彈，沒丟準也有機會',say:['台積識別證你有嗎？']},
  {k:'phone',n:2,kind:'throw',name:'講電話',dmg:5,r:30,sz:120,rain:7,tip:'丟一顆閃光彈，在空中爆開，噴一堆愛心砸下來',say:['我去講電話了～']},
  {k:'pill',n:1,kind:'self',name:'排糖藥',buff:1,free:1,tip:'不用回合，下一發傷害 1.5 倍',say:['我可以再射 10 秒！']},
  {k:'yogurt',n:1,kind:'self',name:'優酪乳',heal:28,tip:'喝掉回復 28 血，用掉這回合',say:['奶奶總說，顧腸胃～','我跟你說齁，腸胃要顧']},
  {k:'wafer',n:1,kind:'throw',name:'護國神山',dmg:42,r:88,sz:250,ult:1,slow:1,tip:'大招！超大片晶圓，會砸低圍牆',say:['這片，護國神山！','砍了他們～']}]];
const QUIZ=[['矽的元素符號是？',['Si','Se','Sn'],0],['1 奈米等於？',['十億分之一公尺','百萬分之一公尺','千分之一公尺'],0],['12 吋晶圓的直徑大約是？',['300 公釐','120 公釐','500 公釐'],0],['EUV 曝光機用的是？',['極紫外光','紅外線','雷射筆'],0],['1 個位元組有幾個位元？',['8','10','16'],0],['光的三原色是？',['紅綠藍','紅黃藍','黑白灰'],0],['水的化學式是？',['H₂O','CO₂','HO₂'],0],['電影好看最重要的是？',['看過每一部前作','爆米花','片尾彩蛋'],0],['「ㄚㄚ我沒有那個」，指的是哪個？',['重擊','大招','閃現'],0],['最厲害的企業是？',['台積電','聯發科','瑞昱'],0],['奶奶總說，手搖飲要點？',['無糖','全糖','加倍糖'],0],['摩爾定律說電晶體數量大約多久翻倍？',['兩年','兩個月','二十年'],0],['台灣的郵筒，紅色的通常收？',['限時與航空郵件','平信','垃圾'],0]];
function newMatch(mode,human,level){return{v:3,mode,human,level,turn:mode==='cpu'?human:Math.random()<.5?0:1,n:0,wind:0,wallH:400,fix:0,zone:.7,hp:[100,100],left:ITEMS.map(a=>a.map(i=>i.n)),fx:[null,null],buff:[0,0],guard:[0,0],last:[null,null],over:null}}
function startTurn(S){S.n++;const m=Math.min(140,50+S.n*14);S.wind=Math.round((Math.random()*2-1)*m/10)*10;S.zone=.48+Math.random()*.34;const f=S.wallH<400&&S.n>=S.fix;if(f)S.wallH=400;return f}
const v0=p=>560+900*p;
function launch(S,side,it,p){const q=P0[side],v=v0(p)*Math.sqrt(it.g||1)*(it.slow?.97:1);return[{it,side,x:q.x+q.d*64,y:GY-205,vx:Math.cos(ANG)*v*q.d,vy:-Math.sin(ANG)*v,r:it.r,b:it.bounce||0,t:0,rain:it.rain||0}]}
function dive(o){if(o.dived||!o.it.dive||o.t<.35)return false;o.dived=1;o.vx*=.22;o.vy=Math.max(o.vy,680);return true}
// 走一小步；回傳事件：hit/head/ground/wall/split/bounce/out
function step(S,o,dt){
 const T=P0[1-o.side];o.t+=dt;o.vy+=G*dt*(o.it.g||1);o.vx+=S.wind*dt*(o.it.slow?.5:o.it.w??1);
 if(o.diveAt!=null&&(o.x-o.diveAt)*P0[o.side].d>=0)dive(o);
 o.x+=o.vx*dt;o.y+=o.vy*dt;
 if(o.rain&&o.vy>0&&o.y>GY-560)return'split';
 const top=GY-S.wallH;
 if(Math.abs(o.x-WX)<WW/2+o.r*.7&&o.y+o.r*.6>top){
  if(o.y<top&&o.vy>0||o.y<top+o.r*.35){if(o.b>0){o.b--;o.y=top-o.r*.6;o.vy=-Math.abs(o.vy)*.55;return'bounce'}return'wall'}return'wall'}
 const dx=Math.abs(o.x-T.x);
 if(dx<T.hw+o.r*.75&&o.y+o.r*.6>GY-T.h&&o.y<GY)return o.y<GY-T.h*.74&&dx<46+o.r*.6?'head':'hit';
 if(o.y+o.r*.55>=GY){if(o.b>0&&Math.abs(o.vx)>60){o.b--;o.y=GY-o.r*.56;o.vy=-Math.abs(o.vy)*.52;o.vx*=.8;return'bounce'}return'ground'}
 if(o.x<-400||o.x>2400)return'out';return null}
function damage(S,side,it,ev,o){
 const T=P0[1-side];let d=0;
 if(ev==='hit'||ev==='head')d=it.dmg*(ev==='head'&&!it.ult?1.35:1);
 else if(ev==='ground'){const z=(it.splash||105)+(it.r||0)*.5,g=Math.abs(o.x-T.x)-T.hw;if(g<z)d=it.dmg*(it.splash?.8:.45)*(1-Math.max(0,g)/z)}
 return Math.round(d*(S.buff[side]?BUFF:1))}
// 乾跑一次，回傳離目標的距離與傷害
function dry(S,side,it,p){let os=launch(S,side,it,p),tot=0,near=9999,n=0;if(it.dive)os[0].diveAt=P0[1-side].x-P0[side].d*45;while(os.length&&n++<1100){const nx=[];for(const o of os){const e=step(S,o,1/90);if(!e||e==='bounce'){nx.push(o);continue}if(e==='split'){nx.push(...splitUp(o));continue}tot+=damage(S,side,it,e,o);near=Math.min(near,Math.abs(o.x-P0[1-side].x)+(e==='wall'?500:0))}os=nx}return{tot,near}}
const HS=44;
const splitUp=o=>Array.from({length:o.rain},(_,i)=>({...o,i,rain:0,r:26,vx:o.vx*.32+(i-(o.rain-1)/2)*HS,vy:-300-(i%3)*70}));
// 卡車：甜蜜區 [S.zone, S.zone+ZW] 每回合換位置
const ZW=.13,truckHit=(S,p)=>p>S.zone+ZW?'over':p>=S.zone?'hit':p>=S.zone-.13?'graze':'stall',truckDmg=(S,p)=>({hit:36,graze:14})[truckHit(S,p)]||0;
// 電腦：選道具，回傳 {i,p}
function ai(S,side){
 const L=S.left[side],hp=S.hp[side],op=S.hp[1-side],it=ITEMS[side],ok=i=>L[i]!==0,idx=k=>it.findIndex(a=>a.k===k),er=[.15,.085,.045][S.level];
 const sd=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5*er*1.6*(S.fx[side]?1.8:1);
 for(const k of['steak','yogurt']){const i=idx(k);if(i>=0&&ok(i)&&hp<(S.level?42:30)&&Math.random()<.7)return{i,p:0}}
 const c=idx('pill');if(c>=0&&ok(c)&&!S.buff[side]&&S.n>3&&Math.random()<.3)return{i:c,p:0};
 const q=idx('case');if(q>=0&&ok(q)&&!S.guard[side]&&S.n>2&&Math.random()<.3)return{i:q,p:0};
 const op2=[];it.forEach((a,i)=>{if(!ok(i)||a.kind==='self')return;let w=a.n<0?3:1.5;if(a.ult)w=S.n>5||op<45?2.6:.15;op2.push([i,w])});
 let r=Math.random()*op2.reduce((a,b)=>a+b[1],0),i=op2.find(o=>(r-=o[1])<=0)?.[0]??0;const a=it[i];
 if(a.kind==='truck')return{i,p:Math.max(.2,Math.min(1,S.zone+ZW/2+sd()*1.3))};
 if(a.kind!=='throw')return{i,p:1};
 let best=[-1,0,9999];for(let p=.1;p<=1;p+=.01){const d=dry(S,side,a,p);if(d.tot>best[0]||(d.tot===best[0]&&d.near<best[2]))best=[d.tot,p,d.near]}
 return{i,p:Math.max(.02,Math.min(1,best[1]+sd())),e:sd()*900}}
