'use strict';
// Layered, synthesised hits: crack + body + sub + a short room tail.
const Snd=(()=>{let A,out,room,noise;
 function on(){try{if(!A){A=new AudioContext();noise=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const cp=A.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=5;cp.attack.value=.002;cp.connect(A.destination);out=A.createGain();out.gain.value=.9;out.connect(cp);
  room=A.createConvolver();const n=A.sampleRate*.7|0,b=A.createBuffer(2,n,A.sampleRate);for(let c=0;c<2;c++){const q=b.getChannelData(c);for(let i=0;i<n;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.4)}room.buffer=b;const w=A.createGain();w.gain.value=.2;room.connect(w).connect(cp)}A.resume()}catch(e){}}
 const env=(g,s,v,t)=>{g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+.003);g.gain.exponentialRampToValueAtTime(.0001,s+t)};
 function tone(f,e,t,v,type='sine',d=0,wet=0){const s=A.currentTime+d,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(e,s+t);env(g,s,v,t);o.connect(g).connect(out);if(wet)g.connect(room);o.start(s);o.stop(s+t+.02)}
 function hiss(f,e,t,v,type='lowpass',q=.7,d=0,wet=0){const s=A.currentTime+d,o=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();o.buffer=noise;o.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,s);b.frequency.exponentialRampToValueAtTime(e,s+t);env(g,s,v,t);o.connect(b).connect(g).connect(out);if(wet)g.connect(room);o.start(s,Math.random()*.6);o.stop(s+t+.02)}
 const K={
  ui(){tone(420,810,.1,.08,'square')},start(){for(let i=0;i<4;i++)tone(220*1.26**i,220*1.26**i,.2,.09,'triangle',.08*i)},
  swing0(){hiss(900,2600,.11,.16,'bandpass',1.4)},swing1(){hiss(420,1900,.2,.34,'bandpass',1.1);hiss(180,600,.18,.2,'bandpass',1)},
  hit0(){hiss(6500,900,.05,.5);hiss(2100,1300,.06,.5,'bandpass',1.3,0,1);tone(230,70,.1,.5)},
  hit1(){hiss(7500,700,.07,.75,'lowpass',.7,0,1);hiss(1500,700,.1,.8,'bandpass',1,0,1);tone(185,46,.2,.9);tone(95,38,.24,.4,'triangle')},
  hit2(){K.hit1();hiss(3200,160,.3,.6,'lowpass',.6,.015,1);tone(120,30,.42,.9,'sine',.01);tone(310,60,.09,.4,'square')},
  hit3(){K.hit2();hiss(9000,200,.7,.5,'lowpass',.5,.04,1);tone(74,24,.95,1,'sine',.03);hiss(400,90,.9,.5,'lowpass',.8,.06)},
  guard(){hiss(5200,1600,.09,.4,'bandpass',2,0,1);tone(1250,820,.13,.09,'square');tone(190,110,.09,.4)},
  power(){hiss(240,5200,.95,.4,'bandpass',2.4,0,1);tone(70,420,.95,.16,'sawtooth',0,1);tone(58,30,.8,.8,'sine',.05);hiss(9000,400,.5,.5,'highpass',.6,.92,1);tone(96,28,.6,.9,'sine',.95)},
  cast(){hiss(3200,700,.34,.35,'bandpass',2.6,0,1);tone(620,190,.28,.14,'triangle')},dust(){hiss(700,180,.12,.16)},
  thud(){tone(110,36,.24,.85);hiss(1100,120,.24,.6,'lowpass',.7,0,1)},ko(){K.hit3();tone(260,36,1.5,.2,'sawtooth',.05,1);tone(130,24,1.7,.6,'sine',.1)},heal(){for(let i=0;i<4;i++)tone(440*1.2**i,440*1.2**i,.2,.1,'sine',i*.07,1)}};
 return{on,play(k,delay){if(A&&!muted&&K[k])try{K[k]()}catch(e){}}}})();
