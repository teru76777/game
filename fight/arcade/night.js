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
 uniform vec2 surf;
 uniform sampler2D env;
 in vec3 P,N;
 out vec4 color;
 // Image based light: the street photograph wrapped around the prop. Blurred
 // mip levels stand in for rough reflections and for diffuse irradiance.
 vec3 sky(vec3 d,float lod){
   vec2 uv=vec2(atan(d.x,-d.z)/6.28318+.5,acos(clamp(d.y,-1.,1.))/3.14159);
   vec3 c=pow(textureLod(env,uv,lod).rgb,vec3(2.2));
   float l=dot(c,vec3(.3,.59,.11));return c*(1.+7.*l*l);
 }
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
   vec3 n=normalize(N),v=normalize(vec3(0.,0.,frame.z)-P);
   vec3 key=normalize(vec3(.65,.8,.48)),rim=normalize(vec3(-.9,.4,-.12));
   vec3 r=reflect(-v,n);
   float shine=pow(max(0.,dot(key,r)),mix(12.,105.,paint.a));
   float strip=exp(-abs(r.y-.47+.08*sin(P.x*4.+frame.w))*24.);
   float f=pow(1.-max(0.,dot(n,v)),3.);
   vec3 lum=vec3(.15,.19,.27)+sky(n,4.6)*1.5+vec3(1.02,.9,.74)*max(dot(n,key),0.)+
    vec3(.2,.5,.88)*max(dot(n,rim),0.);
   vec3 f0=mix(vec3(.045),paint.rgb,surf.x);
   vec3 lit=paint.rgb*lum*(1.-.45*surf.x)+vec3(.75,.93,1.)*(shine+.2*strip)*paint.a;
   lit+=sky(r,surf.y*5.)*(f0+(1.-f0)*f*(1.-surf.y*.7))*2.1;
   lit+=vec3(.18,.44,.75)*f*(.1+paint.a*.3);
   lit+=vec3(.17,.056,.022)*paint.a*max(0.,-n.y);
   lit=aces(max(lit,0.)*1.12);
   // The curve pulls saturated lamps toward white; give the hue back.
   lit=clamp(mix(vec3(dot(lit,vec3(.3,.59,.11))),lit,1.14),0.,1.);
   // Lamps and lit paper sit on top of the curve, so their colour holds.
   lit=1.-(1.-lit)*(1.-clamp(emit,0.,1.));
   color=vec4(pow(clamp(lit,0.,1.),vec3(.4545)),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 const U={};for(const k of ['frame','angles','axle','centre','paint','emit','surf','env'])U[k]=gl.getUniformLocation(program,k);
 // A neutral pixel lights the props until the photograph is ready.
 const env=gl.createTexture();let envFrom=null;
 gl.bindTexture(gl.TEXTURE_2D,env);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([70,78,104,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 function light(im){
   if(im===envFrom||!im?.naturalWidth||gl.isContextLost())return;
   envFrom=im;
   try{
     // Mirror the photo so the wrapped panorama closes without a seam, and
     // reflect it below the horizon like the wet paving on the stage.
     const pan=document.createElement('canvas');pan.width=512;pan.height=256;
     const g=pan.getContext('2d');
     for(const flip of [1,-1])for(const side of [0,1]){
       g.save();g.translate(side?512:0,flip>0?0:256);g.scale(side?-1:1,flip);
       g.globalAlpha=flip>0?1:.5;g.drawImage(im,0,0,im.naturalWidth,im.naturalHeight*.62,0,0,256,128);g.restore()
     }
     g.globalCompositeOperation='destination-over';g.fillStyle='#070a14';g.fillRect(0,0,512,256);
     gl.bindTexture(gl.TEXTURE_2D,env);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pan);
     gl.generateMipmap(gl.TEXTURE_2D);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     for(const m of meshes.values())m.still=null
   }catch{}
 }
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
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,env);gl.uniform1i(U.env,0);
   for(const [pos,index,n,hub,rgb,metal,rough,lamp,mat] of model.parts){
     gl.vertexAttribPointer(0,3,gl.SHORT,false,10,pos);
     gl.vertexAttribPointer(1,3,gl.BYTE,true,10,pos+6);
     gl.uniform4f(U.axle,...(hub||[0,0,0]),hub?wheel:0);
     gl.uniform4f(U.paint,...rgb,(1-rough)*.68+metal*.32);
     gl.uniform2f(U.surf,metal,rough);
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
 return {want,draw,light}
})();
