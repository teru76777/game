// Presentation only: camera rig, stage grade, fog, scene light and body springs.
// Nothing here is read by the simulation, so online peers, hit timing and
// damage stay exactly as they were. The fight still draws if this file is absent.
globalThis.Cinema=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sat=v=>clamp(v,0,1),smooth=v=>(v=sat(v),v*v*(3-2*v));
 const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

 // Finished layers become bitmaps: a canvas is copied each time it is drawn.
 function settle(cv,use){if(globalThis.createImageBitmap)createImageBitmap(cv).then(use,()=>{})}

 // --- springs -----------------------------------------------------------
 // Exact critically damped step, stable at any refresh rate.
 function damp(s,to,time,dt){
  if(dt<=0)return s.x;
  const w=2/Math.max(.0001,time),k=Math.exp(-w*dt),d=s.x-to,q=(s.v+w*d)*dt;
  s.v=(s.v-w*q)*k;s.x=to+(d+q)*k;return s.x
 }
 // Underdamped spring for recoil and cloth weight, in fixed substeps.
 function bounce(s,to,freq,ratio,dt){
  const w=2*Math.PI*freq,n=Math.max(1,Math.ceil(dt*240));dt/=n;
  for(let i=0;i<n;i++){s.v+=((to-s.x)*w*w-2*ratio*w*s.v)*dt;s.x+=s.v*dt}
  return s.x
 }
 const spring=(x=0)=>({x,v:0});
 // Smooth value noise. Successive frames are related, unlike a random jolt.
 const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.55;return (v-Math.floor(v))*2-1};
 const noise=t=>{const i=Math.floor(t),f=t-i,u=f*f*(3-2*f);return hash(i)*(1-u)+hash(i+1)*u};

 // --- camera ------------------------------------------------------------
 const rig={trauma:0,last:0,time:0,cam:spring(),zoom:spring(1),lead:0,speed:0,mid:null,kick:spring(),lift:spring(),hit:'',x:0,y:0,roll:0};
 function impact(shake,h,age,dt,quiet,grip){
  const r=rig;r.time+=dt;
  // The round clock decays shake by itself; only a rise is a new blow.
  if(shake>r.last+.25)r.trauma=Math.min(1,Math.max(r.trauma+.12,Math.sqrt(shake/14)));
  r.last=shake;
  const id=h?h.at+'/'+h.hero+'/'+h.x:'';
  if(id!==r.hit){
   r.hit=id;
   if(h&&age<4){
    const power=h.special?1:h.heavy?.7:h.guard?.22:.34;
    r.kick.v+=(h.dir||1)*power*430;r.lift.v-=power*(h.special?190:95)
   }
  }
  r.trauma=Math.max(0,r.trauma-dt*2.05);
  bounce(r.kick,0,5.2,.62,dt);bounce(r.lift,0,6,.66,dt);
  if(quiet){r.x=r.y=r.roll=0;return r}
  const force=r.trauma*r.trauma*grip,t=r.time*27;
  r.x=force*12*noise(t)+clamp(r.kick.x,-9,9);
  r.y=force*8*noise(t+91)+clamp(r.lift.x,-6,6);
  r.roll=force*.0075*noise(t*.8+47);
  return r
 }
 // Look slightly ahead of shared movement, and open the lens as it speeds up.
 function follow(a,b,dt,free){
  const mid=(a.x+b.x)/2,r=rig;
  if(r.mid===null||Math.abs(mid-r.mid)>120)r.mid=mid;
  if(dt>0){
   const v=clamp((mid-r.mid)/dt,-900,900),blend=1-Math.exp(-dt*7);
   r.lead+=((free?-v*.085:0)-r.lead)*blend;
   let fast=0;
   for(const f of [a,b]){const p=r['p'+f.i]??f.x;fast=Math.max(fast,Math.min(1500,Math.abs(f.x-p)/dt));r['p'+f.i]=f.x}
   r.speed+=((free?smooth((fast-330)/620):0)-r.speed)*(1-Math.exp(-dt*(fast>330?11:4.5)));
  }
  r.mid=mid;return r
 }

 // --- fighters ----------------------------------------------------------
 // Weight carried through starts, stops and landings while a fighter is
 // neutral. Attacks and reactions fade it out, so authored poses stay exact.
 const bodies=[0,1].map(()=>({x:null,y:0,lean:spring(),squash:spring(),mix:0}));
 function body(a,dt,free){
  const s=bodies[a.i];
  if(s.x===null||Math.abs(a.x-s.x)>140)s.x=a.x;
  if(dt>0){
   const v=(a.x-s.x)/dt;
   bounce(s.lean,free?clamp(v*.000075,-.043,.043):0,3.1,.43,dt);
   if(s.y>14&&a.y<=0)s.squash.v+=1.05;
   bounce(s.squash,0,4.6,.46,dt);
   s.mix+=((free?1:0)-s.mix)*(1-Math.exp(-dt*(free?9:26)));
   s.x=a.x;s.y=a.y
  }
  return s
 }

 // --- grade -------------------------------------------------------------
 // Narkowicz's fit of the ACES film curve, baked once into the backdrop.
 const aces=x=>sat(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14));
 const linear=v=>Math.pow(v,2.2),encode=v=>Math.pow(sat(v),1/2.2);
 const curve=(gain,lift)=>Uint8ClampedArray.from({length:256},(_,i)=>255*encode(aces(linear(i/255)*gain+lift)));
 const plates=new WeakMap(),lights=new WeakMap();
 let light=null;
 function plate(im,gain=1){
  if(plates.has(im)){light=lights.get(im)||null;return plates.get(im)}
  light=null;
  const w=Math.min(1430,im.naturalWidth),h=Math.round(w*im.naturalHeight/im.naturalWidth);
  let out=im;
  try{
   const cv=surface(w,h),g=cv.getContext('2d',{willReadFrequently:true});
   g.drawImage(im,0,0,w,h);
   const px=g.getImageData(0,0,w,h),d=px.data,r=curve(1.62*gain,.0006),gr=curve(1.54*gain,.0012),b=curve(1.55*gain,.0026);
   for(let i=0;i<d.length;i+=4){
    // Cool the shade and warm the lamps before the curve rolls them off.
    const l=(d[i]*54+d[i+1]*183+d[i+2]*19)>>8,t=clamp((l-70)*.09,-5,13);
    d[i]=r[clamp(d[i]+t,0,255)|0];d[i+1]=gr[d[i+1]];d[i+2]=b[clamp(d[i+2]-t,0,255)|0]
   }
   g.putImageData(px,0,0);out=surface(w,h);out.getContext('2d').drawImage(cv,0,0);
   light=probe(im);lights.set(im,light)
  }catch{out=im}
  plates.set(im,out);if(out!==im)settle(out,b=>plates.set(im,b));return out
 }
 // Light reaching either side of a fighter, read from the street itself.
 function probe(im){
  const n=14,cv=surface(n,6),g=cv.getContext('2d');
  g.imageSmoothingQuality='high';g.drawImage(im,0,0,n,6);
  const d=g.getImageData(0,0,n,6).data;
  return Array.from({length:n},(_,x)=>{
   let r=0,gr=0,b=0;
   for(let y=1;y<5;y++){const i=(y*n+x)*4;r+=d[i];gr+=d[i+1];b+=d[i+2]}
   return [r/4,gr/4,b/4]
  })
 }
 const sum=v=>v[0]*.3+v[1]*.59+v[2]*.11;
 function lightAt(x){
  if(!light)return null;
  const n=light.length,i=clamp(Math.floor(x/1280*n),0,n-1);
  const side=d=>{const o=[0,0,0];for(let j=1;j<4;j++){const v=light[clamp(i+d*j,0,n-1)];for(let k=0;k<3;k++)o[k]+=v[k]/3}return o};
  const l=side(-1),r=side(1),right=sum(r)>=sum(l),v=right?r:l,top=Math.max(...v,1);
  // Keep the street's hue; brightness is set by the compositor.
  const hex=k=>Math.round(40+215*Math.pow(v[k]/top,2.6)).toString(16).padStart(2,'0');
  return {side:right?1:-1,col:'#'+hex(0)+hex(1)+hex(2)}
 }

 // --- height fog --------------------------------------------------------
 // density(y)=exp(-height/scale). Drifting noise is baked in a seamless tile.
 let mist;
 function fogTile(){
  if(mist)return mist;
  const w=512,h=128,cv=surface(w,h),g=cv.getContext('2d'),px=g.createImageData(w,h),d=px.data;
  const cell=(x,y,p)=>{const v=Math.sin(((x%p+p)%p)*41.3+y*289.1+p*7.7)*43758.55;return v-Math.floor(v)};
  const fbm=(x,y)=>{
   let v=0,a=.54,p=6;
   for(let o=0;o<4;o++,p*=2,a*=.5){
    const u=x*p,k=y*p*.5,i=Math.floor(u),j=Math.floor(k),f=smooth(u-i),q=smooth(k-j);
    v+=a*((cell(i,j,p)*(1-f)+cell(i+1,j,p)*f)*(1-q)+(cell(i,j+1,p)*(1-f)+cell(i+1,j+1,p)*f)*q)
   }
   return v
  };
  for(let y=0;y<h;y++){
   const up=1-y/(h-1),fall=Math.exp(-up*3.6)*smooth((1-up)*14)*smooth(up*9+.1);
   for(let x=0;x<w;x++){
    const i=(y*w+x)*4;d[i]=158;d[i+1]=188;d[i+2]=226;
    d[i+3]=255*fall*smooth((fbm(x/w,y/h)-.2)*1.7)
   }
  }
  g.putImageData(px,0,0);mist=cv;settle(cv,b=>{mist=b});return cv
 }
 function fog(c,time,cam,front,still,weight=1){
  const tile=fogTile(),w=1180,drift=still?0:time*(front?.016:-.009);
  const at=(((drift-cam*(front?1.16:.55))%w)+w)%w;
  c.save();c.globalAlpha=(front?.3:.8)*weight;
  const y=front?496:330,h=front?190:290;
  for(let x=at-w-w;x<1280+w;x+=w)if(x>-w-180&&x<1470)c.drawImage(tile,x,y,w+1,h);
  c.restore()
 }

 // --- lens finish -------------------------------------------------------
 // Vignette and split tone share one baked layer, so the pass is a single blit.
 let finish;
 function lens(c){
  if(!finish){
   finish=surface(320,180);const g=finish.getContext('2d');
   g.scale(320,180);
   const tone=g.createLinearGradient(.1,0,.9,1);
   tone.addColorStop(0,'#ffb87012');tone.addColorStop(.45,'#ffb87000');tone.addColorStop(.6,'#3f7fc000');tone.addColorStop(1,'#3f7fc016');
   g.fillStyle=tone;g.fillRect(0,0,1,1);
   const v=g.createRadialGradient(.5,.54,.33,.5,.54,.79);
   v.addColorStop(0,'#04061400');v.addColorStop(.55,'#04061415');v.addColorStop(1,'#0406145e');
   g.fillStyle=v;g.fillRect(0,0,1,1);
   const cv=finish;settle(cv,b=>{finish=b})
  }
  c.drawImage(finish,0,0,1280,720)
 }
 function reset(){
  Object.assign(rig,{trauma:0,last:0,lead:0,speed:0,mid:null,p0:undefined,p1:undefined,hit:'',cam:spring(),zoom:spring(1),kick:spring(),lift:spring()});
  for(const s of bodies)Object.assign(s,{x:null,y:0,lean:spring(),squash:spring(),mix:0})
 }
 return {rig,damp,impact,follow,body,plate,lightAt,fog,lens,reset}
})();
