// Night Circuit v0.1.5 Blender meshes. Positions are quantized in metres.
// Each wheel rotates in axle space before the camera transform.
globalThis.NightModels=(()=>{
 const surface=document.createElement('canvas'), gl=surface.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl||!globalThis.DecompressionStream)return null;
 const meshes=new Map(),program=gl.createProgram();
 function shader(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 uniform vec4 axle,frame;
 uniform vec3 centre,angles;
 out vec3 P,N;
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 vec3 view(vec3 p){
   p.xy=turn(angles.z)*p.xy;p.xz=turn(angles.x)*p.xz;p.yz=turn(angles.y)*p.yz;
   return p;
 }
 void main(){
   vec3 v=pos/4096.,n=normal;
   v.xy=turn(axle.w)*v.xy;n.xy=turn(axle.w)*n.xy;
   N=view(n);P=view(v+axle.xyz-centre);
   float w=1.-P.z/frame.z;
   gl_Position=vec4(P.xy*frame.xy,-P.z*.12,w);
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec4 paint;
 uniform vec3 emit;
 uniform vec4 frame;
 in vec3 P,N;
 out vec4 color;
 void main(){
   vec3 n=normalize(N),v=normalize(vec3(0.,0.,frame.z)-P);
   vec3 key=normalize(vec3(.65,.8,.48)),rim=normalize(vec3(-.9,.4,-.12));
   vec3 r=reflect(-v,n);
   float shine=pow(max(0.,dot(key,r)),mix(12.,105.,paint.a));
   float strip=exp(-abs(r.y-.47+.08*sin(P.x*4.+frame.w))*24.);
   float f=pow(1.-max(0.,dot(n,v)),3.);
   vec3 lum=vec3(.26,.32,.45)+vec3(1.12,1.,.82)*max(dot(n,key),0.)+
    vec3(.22,.56,.98)*max(dot(n,rim),0.);
   vec3 lit=paint.rgb*lum+emit+vec3(.75,.93,1.)*(shine+.36*strip)*paint.a;
   lit+=vec3(.18,.44,.75)*f*(.18+paint.a*.45);
   lit+=vec3(.17,.056,.022)*paint.a*max(0.,-n.y);
   color=vec4(pow(clamp(lit,0.,1.),vec3(.4545)),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 const U={};for(const k of ['frame','angles','axle','centre','paint','emit'])U[k]=gl.getUniformLocation(program,k);
 const sizes={express:[864,488,125,10,[-2.2,1.21,0]],handset:[352,352,139,4,[0,0,0]],market:[1600,510,114,23,[0,1.65,-3.2]]};
 async function load(name){
   const res=await fetch('arcade/'+name+'.bin');
   if(!res.ok)throw Error(name);
   const buf=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   const len=new DataView(buf).getUint32(0,true),start=4+len+len%2;
   const [parts,bytes]=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,len)));
   function send(target,from,to){
     const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,new Uint8Array(buf,from,to),gl.STATIC_DRAW);return b
   }
   meshes.set(name,{parts,v:send(gl.ARRAY_BUFFER,start,bytes),e:send(gl.ELEMENT_ARRAY_BUFFER,start+bytes,buf.byteLength-start-bytes)})
 }
 function draw(name,yaw=0,pitch=0,roll=0,wheel=0,light=0){
   const model=meshes.get(name);if(!model){want([name]);return null}
   if(gl.isContextLost())return null;
   if(model.still)return model.still;
   const [w,h,s,d,origin]=sizes[name];
   if(surface.width!==w){surface.width=w;surface.height=h}
   gl.viewport(0,0,w,h);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.bindBuffer(gl.ARRAY_BUFFER,model.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.e);
   gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
   gl.uniform4f(U.frame,2*s/w,2*s/h,d,light);
   gl.uniform3f(U.angles,yaw,pitch,roll);gl.uniform3fv(U.centre,origin);
   for(const [pos,index,n,hub,rgb,metal,rough,lamp,mat] of model.parts){
     gl.vertexAttribPointer(0,3,gl.SHORT,false,10,pos);
     gl.vertexAttribPointer(1,3,gl.BYTE,true,10,pos+6);
     gl.uniform4f(U.axle,...(hub||[0,0,0]),hub?wheel:0);
     gl.uniform4f(U.paint,...rgb,(1-rough)*.68+metal*.32);
     gl.uniform3fv(U.emit,mat==='Panel'?[.08,.53+.16*Math.cos(light),.98]:lamp);
     gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,index)
   }
   if(name==='market'){
     const card=document.createElement('canvas');card.width=w;card.height=h;
     card.getContext('2d').drawImage(surface,0,0);model.still=card
   }
   return model.still||surface
 }
 surface.addEventListener('webglcontextlost',()=>meshes.clear());
 // Each model downloads once, on first use or when a match is being prepared.
 const wanted=new Map();
 function want(names){
   return Promise.allSettled(names.map(name=>{
     if(!wanted.has(name))wanted.set(name,load(name));
     return wanted.get(name)
   }))
 }
 return {want,draw}
})();
