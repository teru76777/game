'use strict';
// Loop. Rules run at a fixed 60 steps a second; pictures follow.
const seenEv=new Map();
function ev(kind,...a){
 if(net.active&&inSim){ // a frame replayed after late input must not fire its effects again
  let m=seenEv.get(tick);if(!m)seenEv.set(tick,m=new Set());let key=kind+(a.length>4?a[4]+'/'+a[5]:a[1]??'');if(m.has(key))return;m.add(key);seenEv.delete(tick-90);
 }
 Fx.on(kind,a)
}
let last=0,carry=0;
function advance(){ // one step; false when online play must wait for the other side
 if(net.active){if(!netStep())return false}else physics();
 if(phase==='over'&&screen==='fight'&&(!net.active||netSettled())){screen='done';showResult()}
 return true
}
function frame(now){
 const delta=clamp(now-last,0,100);last=now;clock+=delta;
 if(screen==='fight'&&(net.active||!book&&!paused)){carry+=delta;let n=0;while(carry>=1000/60&&n++<6){carry-=1000/60;if(screen!=='fight')break;advance();Fx.step()}if(n>6)carry=0}
 else if(screen==='done'){carry+=delta;while(carry>=1000/60){carry-=1000/60;if(net.active)netStep();Fx.step()}}
 if(screen==='menu')title();else Fx.draw();
 requestAnimationFrame(frame)
}
options();requestAnimationFrame(t=>{last=t;frame(t)});
