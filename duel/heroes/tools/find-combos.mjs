// Finds the best combos after each possible first hit, for src/ai/routes.js.
// node tools/find-combos.mjs 0 1 out.json 160 13   (part, parts, output, width, depth), then node tools/pack-combos.mjs out.json
import fs from 'fs';
const R=new URL('..',import.meta.url).pathname;const { Match, noInput } = await import(R+'src/core/sim.js');const { lee, tangLee } = await import(R+'src/chars/leesin.js');const { perform } = await import(R+'src/ai/hands.js');
const [,,part,parts,out,W='36',DEEP='10']=process.argv;const K=['f','shots','freeze','phase','phaseT','time','winner','wins','round','tick'];
const cp=o=>{if(o===null||typeof o!=='object')return o;if(Array.isArray(o)){const r=new Array(o.length);for(let i=0;i<o.length;i++)r[i]=cp(o[i]);return r}const r={};for(const k in o)r[k]=cp(o[k]);return r};
const ACT=['D','F','cD','cF','v','u','E','Q','R','W','236P','623P','214P','22P','214K','236K','A','B'],ART=/^\d/,NEED={E:1,R:2,W:1,A:2.5,B:5};
const START={A:200,D:140,F:200,cD:140,cF:200,'236P':250,'214K':240,'214P':190,'22P':190,'236K':220,E:260,'E+':300,R:220,Q:400,jD:0,jF:0,v:0};
const jobs=[];for(const s in START)for(const e of [0,1,2,3,4,5])for(const wall of [0,1])for(const foe of [0,1])jobs.push([s,e,wall,foe]);
const res=[];let done=0;
for(let j=+part;j<jobs.length;j+=+parts){const [s,e,wall,foe]=jobs[j];if((NEED[s==='E+'?'E':s]||(s==='Q'?1:0))>e)continue;
 const m=new Match([lee,foe?lee:tangLee],{training:false});m.phase='play';m.time=1e9;const [a,b]=m.f,x=wall?1430:900;b.x=x;b.energy=0;a.face=1;b.face=-1;b.hp=1e6;m.chars[1]={...m.chars[1],stats:{...m.chars[1].stats,hp:1e6}};
 if(s[0]==='j'||s==='v'){a.y=s==='v'?240:130;a.vy=-60;a.x=x-(s==='v'?210:130)}else a.x=x-START[s];a.energy=e;
 let ev=[];const step=k=>{m.step([k||noInput(),noInput()]);ev=m.events;m.events=[]};
 const go=(act,d)=>{const g=perform(m,0,act,d);let dmg=0,hits=0,pc=m.f[0].chain,n=0;const first=m.f[1].hp===1e6;for(;;){const q=g.next();if(q.done)return{ok:q.value,dmg,hits,n};step(q.value);n++;for(const x of ev)if(x.type==='hit'&&x.i===0){dmg+=x.dmg;hits++;if(!first&&hits===1&&m.f[0].chain<=pc)return null}const b=m.f[1];if(!first&&!hits&&!m.freeze&&!b.stun&&!b.knock&&!b.bounce&&!b.held)return null;if(!first&&!hits&&b.down)return null}};
 const r0=go(s[0]==='j'?s[1]:s,0);if(!r0?.ok){res.push({s,e,wall,foe,fail:1});continue}
 const take=()=>cp(Object.fromEntries(K.map(k=>[k,m[k]]))),put=q=>Object.assign(m,cp(q));
 let front=[{s:take(),dmg:0,path:[],t:0}];const all=[];
 for(let d=0;d<+DEEP&&front.length;d++){const next=new Map();for(const n of front)for(const act of ACT)for(const w of [0,8]){const f=n.s.f[0],t=n.s.f[1];
   if(act==='Q'?f.energy<1&&t.status.mark?.by!==0:f.energy+1e-6<(NEED[act]||0))continue;if(ART.test(act)&&act!=='22P'&&f.seen[act])continue;if(f.y>0&&(ART.test(act)||act==='A'||act==='B'||act[0]==='c'))continue;if(act==='v'&&f.y<=0)continue;if((act==='D'||act==='F')&&f.y>0&&(f.string[act]||0)>1)continue;if(act==='u'&&n.path.at(-1)?.startsWith('u'))continue;
   put(n.s);const r=go(act,w);if(!r||!r.ok)continue;const f1=m.f[0],b=m.f[1],q={dmg:n.dmg+r.dmg,t:n.t+r.n,path:[...n.path,act+(w?':'+w:'')]};if(r.hits)all.push({dmg:q.dmg,path:q.path,left:f1.energy,t:q.t});if(b.down||b.spent)continue;
   const key=[act,f1.chain,b.juggle,Math.round(f1.energy*2),f1.y>0,Math.round(b.y/60)].join(),score=q.dmg+f1.energy*22;const o=next.get(key);if(!o||score>o.score){q.s=take();q.score=score;next.set(key,q)}}
  front=[...next.values()].sort((x,y)=>y.score-x.score).slice(0,+W)}
 all.sort((x,y)=>y.dmg-x.dmg);const keep=[],heads=new Set();for(const r of all){const h=r.path.slice(0,2).join();if(heads.has(h))continue;heads.add(h);keep.push({d:r0.dmg+r.dmg,p:r.path.join(' '),l:+r.left.toFixed(1),t:r.t});if(keep.length>=5)break}
 res.push({s,e,wall,foe,r:keep});fs.writeFileSync(out,JSON.stringify(res));if(++done%10===0)console.log(part,done,new Date().toISOString().slice(11,19))}
fs.writeFileSync(out,JSON.stringify(res));console.log('part',part,'done',res.length)
