/* Small self-contained WebGL renderer, geometry and transforms. */
'use strict';
const V3={
 sub:(a,b)=>a.map((v,i)=>v-b[i]), dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 unit:a=>{let n=Math.hypot(...a)||1;return a.map(v=>v/n)}
};
const M4={
 id:()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
 mul:(a,b)=>{let c=new Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c},
 t:(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],
 s:(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1],
 x:a=>[1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1],
 y:a=>[Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1],
 z:a=>[Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1,0,0,0,0,1],
 model:(p,s,r=[0,0,0])=>M4.mul(M4.t(...p),M4.mul(M4.y(r[1]),M4.mul(M4.x(r[0]),M4.mul(M4.z(r[2]),M4.s(...s))))),
 perspective:(fov,a,n,f)=>{let s=1/Math.tan(fov/2);return [s/a,0,0,0,0,s,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]},
 look:(eye,at)=>{let z=V3.unit(V3.sub(eye,at)),x=V3.unit(V3.cross([0,1,0],z)),y=V3.cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V3.dot(x,eye),-V3.dot(y,eye),-V3.dot(z,eye),1]},
 point:(m,p)=>[0,1,2,3].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i])
};
function rgb(h){return typeof h==='string'?[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]:h}
class Renderer{
 constructor(canvas){
  this.canvas=canvas;let gl=this.gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL unavailable');
  const vs=`
   attribute vec3 aPosition;attribute vec3 aNormal; uniform mat4 uModel,uVP;
   varying vec3 vWorld,vNormal,vLocal;
   void main(){vec4 p=uModel*vec4(aPosition,1.);vWorld=p.xyz;vLocal=aPosition;
    vec3 c0=uModel[0].xyz,c1=uModel[1].xyz,c2=uModel[2].xyz;
    vNormal=normalize(c0*aNormal.x/max(dot(c0,c0),.000001)+c1*aNormal.y/max(dot(c1,c1),.000001)+c2*aNormal.z/max(dot(c2,c2),.000001));
    gl_Position=uVP*p;}
  `;
  const fs=`
   precision mediump float;varying vec3 vWorld,vNormal,vLocal;
   uniform vec3 uColor,uEye; uniform float uMaterial,uAlpha;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   void main(){
    vec3 n=normalize(vNormal), base=uColor;float alpha=uAlpha;
    vec2 p=vWorld.xz;float a=noise(p*18.),b=noise(p*2.8),c=noise(p*.65);
    if(uMaterial==1.){base*=.85+(.13*a+.10*b+.13*c);base+=vec3(.032,.019,.01)*(noise(p*54.)-.5);}
    else if(uMaterial==2.){vec2 q=vec2(vWorld.x+vWorld.z*.7,vWorld.y);base*=.83+noise(q*3.)*.21+noise(q*34.)*.11;}
    else if(uMaterial==3.){float grain=noise(vec2(vLocal.x*7.,vLocal.z*66.+vLocal.y*20.));base*=.82+.24*grain+.06*sin((vLocal.z+grain*.05)*96.);}
    else if(uMaterial==4.) {base*=.91+.12*noise(p*80.);}
    else if(uMaterial==5.) {float d=length(vLocal.xz)*2.; alpha*=pow(max(0.,1.-d*d),2.); if(alpha<.008)discard;gl_FragColor=vec4(base,alpha);return;}
    else if(uMaterial==6.){base*=.94+.09*noise(vec2(vLocal.x*22.,vLocal.y*18.));}
    vec3 sun=normalize(vec3(-.66,.9,.37));float diff=max(dot(n,sun),0.);
    float rim=max(dot(n,normalize(vec3(.8,.45,-.6))),0.);
    vec3 light=vec3(.61,.63,.55)+diff*vec3(.53,.45,.31)+rim*vec3(.09,.12,.15);
    vec3 col=base*light; float dist=length(vWorld-uEye);
    col=mix(col,vec3(.65,.61,.46),smoothstep(17.,38.,dist)*.33);
    gl_FragColor=vec4(col,alpha);
   }`;
  function compile(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
  let p=this.program=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  this.pos=gl.getAttribLocation(p,'aPosition');this.norm=gl.getAttribLocation(p,'aNormal');this.u={};for(const k of ['uModel','uVP','uColor','uEye','uMaterial','uAlpha'])this.u[k]=gl.getUniformLocation(p,k);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(.62,.66,.55,1);
  this.lastMesh=null;this.vp=M4.id();this.resize();
 }
 resize(){let c=this.canvas,q=window.gameSettings?.graphics==='low'?.72:window.gameSettings?.graphics==='balanced'?.88:1,d=Math.min(devicePixelRatio||1,1.65)*q,w=Math.max(1,Math.round(c.clientWidth*d)),h=Math.max(1,Math.round(c.clientHeight*d));if(c.width!==w||c.height!==h){c.width=w;c.height=h;this.gl.viewport(0,0,w,h)}}
 mesh(data){let gl=this.gl,buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {buf,count:data.length/6}}
 frame(eye,at,fov){this.resize();let gl=this.gl,c=this.canvas;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthMask(true);this.lastMesh=null;this.vp=M4.mul(M4.perspective(fov,c.width/c.height,.08,70),M4.look(eye,at));gl.uniformMatrix4fv(this.u.uVP,false,this.vp);gl.uniform3fv(this.u.uEye,eye);}
 draw(o){let gl=this.gl; if(this.lastMesh!==o.mesh){gl.bindBuffer(gl.ARRAY_BUFFER,o.mesh.buf);gl.enableVertexAttribArray(this.pos);gl.enableVertexAttribArray(this.norm);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(this.norm,3,gl.FLOAT,false,24,12);this.lastMesh=o.mesh}gl.uniformMatrix4fv(this.u.uModel,false,o.model);gl.uniform3fv(this.u.uColor,o.color);gl.uniform1f(this.u.uMaterial,o.mat||0);gl.uniform1f(this.u.uAlpha,o.alpha??1);gl.drawArrays(gl.TRIANGLES,0,o.mesh.count)}
 project(p){let q=M4.point(this.vp,p),w=q[3];return [(q[0]/w*.5+.5)*this.canvas.clientWidth,(.5-q[1]/w*.5)*this.canvas.clientHeight,w]}
}
function tri(d,a,b,c,na,nb=na,nc=na){if(!na)na=V3.unit(V3.cross(V3.sub(b,a),V3.sub(c,a))),nb=nc=na;d.push(...a,...na,...b,...nb,...c,...nc)}
function quad(d,a,b,c,e,n){tri(d,a,b,c,n);tri(d,a,c,e,n)}
function cubeData(){let d=[],p=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];for(let [a,b,c,e,n] of [[0,3,2,1,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,4,7,3,[-1,0,0]],[1,2,6,5,[1,0,0]],[3,7,6,2,[0,1,0]],[0,1,5,4,[0,-1,0]]])quad(d,p[a],p[b],p[c],p[e],n);return d}
function sphereData(s=20,r=12){let d=[];const P=(i,j)=>{let a=i/s*2*Math.PI,b=j/r*Math.PI;return [Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)]};for(let i=0;i<s;i++)for(let j=0;j<r;j++){let a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),e=P(i,j+1);tri(d,a,b,c,a,b,c);tri(d,a,c,e,a,c,e)}return d}
function cylinderData(seg=22,top=1,bottom=1){let d=[];for(let i=0;i<seg;i++){let a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2,n=[Math.cos(a),0,Math.sin(a)],n2=[Math.cos(b),0,Math.sin(b)];let p=[n[0]*bottom,-.5,n[2]*bottom],q=[n2[0]*bottom,-.5,n2[2]*bottom],r=[n2[0]*top,.5,n2[2]*top],s=[n[0]*top,.5,n[2]*top];tri(d,p,q,r,n,n2,n2);tri(d,p,r,s,n,n2,n);tri(d,[0,.5,0],s,r,[0,1,0]);tri(d,[0,-.5,0],q,p,[0,-1,0])}return d}
function torusData(arc=2*Math.PI,R=.7,r=.22,segments=30,sides=10){let d=[];function P(i,j){let a=i/segments*arc,b=j/sides*2*Math.PI, n=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];return [[Math.cos(a)*(R+r*Math.cos(b)),r*Math.sin(b),Math.sin(a)*(R+r*Math.cos(b))],n]}for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){let [a,na]=P(i,j),[b,nb]=P(i+1,j),[c,nc]=P(i+1,j+1),[e,ne]=P(i,j+1);tri(d,a,b,c,na,nb,nc);tri(d,a,c,e,na,nc,ne)}return d}
function planeData(){let d=[];quad(d,[-.5,0,-.5],[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[0,1,0]);return d}
function stickData(){let dark=[],white=[],seg=14;const P=(i,x)=>{let a=i/seg*Math.PI;return [x,.095*Math.sin(a)-.025,.145*Math.cos(a)]};for(let i=0;i<seg;i++){let a=i/seg*Math.PI,b=(i+1)/seg*Math.PI,n=[0,Math.sin(a),Math.cos(a)],n2=[0,Math.sin(b),Math.cos(b)],p=P(i,-.36),q=P(i,.36),r=P(i+1,.36),s=P(i+1,-.36);tri(dark,p,q,r,n,n,n2);tri(dark,p,r,s,n,n2,n2);tri(dark,[-.36,-.025,0],s,p,[-1,0,0]);tri(dark,[.36,-.025,0],q,r,[1,0,0])}quad(white,[-.36,-.025,-.145],[.36,-.025,-.145],[.36,-.025,.145],[-.36,-.025,.145],[0,-1,0]);return [dark,white]}
// Perspective-correct CPU renderer for browsers without WebGL. Same 3D geometry and camera.
class SoftwareRenderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas renderer unavailable');this.back=document.createElement('canvas');this.bctx=this.back.getContext('2d',{alpha:false});this.queue=[];this.software=true;this.lastCamera=null;this.backReady=false;this.resize()}
 resize(){let c=this.canvas,q=window.gameSettings?.graphics==='low'?.65:window.gameSettings?.graphics==='balanced'?.82:1,ratio=Math.min(devicePixelRatio||1,1.15)*q,w=Math.max(1,Math.round(c.clientWidth*ratio)),h=Math.max(1,Math.round(c.clientHeight*ratio));if(c.width!==w||c.height!==h){c.width=w;c.height=h;this.back.width=w;this.back.height=h;this.backReady=false}this.width=w;this.height=h}
 mesh(data){return {data:Float32Array.from(data),count:data.length/6}}
 frame(eye,at,fov){
  this.resize();this.eye=eye;let key=[...eye,...at,fov];this.needsBackdrop=!this.backReady||!this.lastCamera||key.some((n,i)=>Math.abs(n-this.lastCamera[i])>.045);
  if(this.needsBackdrop){this.lastCamera=key;this.vp=M4.mul(M4.perspective(fov,this.width/this.height,.08,70),M4.look(eye,at));this.view=M4.look(eye,at)}this.queue.length=0;
 }
 project(p){let q=M4.point(this.vp,p);return [(q[0]/q[3]*.5+.5)*this.canvas.clientWidth,(.5-q[1]/q[3]*.5)*this.canvas.clientHeight,q[3]]}
 draw(o){this.queue.push(o)}
 calc(o,polys){let m=o.model,d=o.mesh.data,mm=M4.mul(this.vp,m),w=this.width,h=this.height;let mat=o.mat||0,alpha=o.alpha??1,color=o.color;
  const sc=[Math.hypot(m[0],m[1],m[2])||1,Math.hypot(m[4],m[5],m[6])||1,Math.hypot(m[8],m[9],m[10])||1];
  for(let k=0;k<d.length;k+=18){
   let pts=[],depth=0,skip=false;for(let j=0;j<3;j++){let i=k+j*6,x=d[i],y=d[i+1],z=d[i+2],a=mm[0]*x+mm[4]*y+mm[8]*z+mm[12],b=mm[1]*x+mm[5]*y+mm[9]*z+mm[13],v=mm[3]*x+mm[7]*y+mm[11]*z+mm[15];if(v<.08){skip=true;break}pts.push((a/v*.5+.5)*w,(.5-b/v*.5)*h);depth+=v}
   if(skip)continue;
   let minx=Math.min(pts[0],pts[2],pts[4]),maxx=Math.max(pts[0],pts[2],pts[4]),miny=Math.min(pts[1],pts[3],pts[5]),maxy=Math.max(pts[1],pts[3],pts[5]);if(maxx<0||maxy<0||minx>w||miny>h)continue;
   // Backface rejection through face normal (works for both curved and flat geometry).
   let nx=(d[k+3]+d[k+9]+d[k+15])/3,ny=(d[k+4]+d[k+10]+d[k+16])/3,nz=(d[k+5]+d[k+11]+d[k+17])/3;
   let tx=m[0]*nx/(sc[0]*sc[0])+m[4]*ny/(sc[1]*sc[1])+m[8]*nz/(sc[2]*sc[2]),ty=m[1]*nx/(sc[0]*sc[0])+m[5]*ny/(sc[1]*sc[1])+m[9]*nz/(sc[2]*sc[2]),tz=m[2]*nx/(sc[0]*sc[0])+m[6]*ny/(sc[1]*sc[1])+m[10]*nz/(sc[2]*sc[2]),l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
   let center=M4.point(m,[(d[k]+d[k+6]+d[k+12])/3,(d[k+1]+d[k+7]+d[k+13])/3,(d[k+2]+d[k+8]+d[k+14])/3]);
   if(mat!==5&&tx*(this.eye[0]-center[0])+ty*(this.eye[1]-center[1])+tz*(this.eye[2]-center[2])<-.04)continue;
   let diffuse=Math.max(0,-.54*tx+.76*ty+.31*tz),rim=Math.max(0,.75*tx+.38*ty-.49*tz),shade=.68+.48*diffuse+.11*rim;
   let texture=mat===1||mat===2?.94+.065*Math.sin(center[0]*13.23+center[2]*4.72+center[1]*8.4):mat===3?.93+.06*Math.sin(center[0]*32+center[2]*12):1;
   let rgbv=color.map((n,i)=>Math.round(Math.max(0,Math.min(255,n*255*shade*texture*(i===2?.925:i===0?1.025:1)))));
   polys.push({p:pts,z:depth/3,c:'rgb('+rgbv.join(',')+')',a:alpha})
  }
 }
 shade(ctx,items){let polys=[];for(let o of items)this.calc(o,polys);polys.sort((a,b)=>b.z-a.z);
  let old='',oa=-1;ctx.lineWidth=.45;ctx.lineJoin='round';for(let q of polys){if(q.c!==old){ctx.fillStyle=ctx.strokeStyle=q.c;old=q.c}if(q.a!==oa){ctx.globalAlpha=q.a;oa=q.a}let p=q.p;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[2],p[3]);ctx.lineTo(p[4],p[5]);ctx.closePath();ctx.fill();if(q.a===1)ctx.stroke()}ctx.globalAlpha=1;
 }
 drawShadow(ctx,o){let m=o.model,pt=(x,y,z)=>{let p=M4.point(m,[x,y,z]),q=M4.point(this.vp,p);return [(q[0]/q[3]*.5+.5)*this.width,(.5-q[1]/q[3]*.5)*this.height,q[3]]},p=pt(0,0,0),px=pt(.5,0,0),pz=pt(0,0,.5);if(p[2]<=0)return;
  let a=px[0]-p[0],b=px[1]-p[1],c=pz[0]-p[0],d=pz[1]-p[1];
  ctx.save();ctx.transform(a,b,c,d,p[0],p[1]);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(47,37,24,'+(o.alpha||.25)+')');g.addColorStop(1,'rgba(47,37,24,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 commitBackdrop(){let c=this.bctx,w=this.width,h=this.height;
  if(this.needsBackdrop){
    let g=c.createLinearGradient(0,0,w*.64,h);g.addColorStop(0,'#a18d60');g.addColorStop(.50,'#83764d');g.addColorStop(1,'#716440');c.fillStyle=g;c.fillRect(0,0,w,h);
    // Subtle, seeded floor flecks; not random between frames.
    let seed=3791;for(let i=0;i<6200;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let x=seed/4294967296*w;seed=(Math.imul(seed,1664525)+1013904223)>>>0;let y=seed/4294967296*h;c.fillStyle=i%2?'rgba(225,209,162,.085)':'rgba(45,40,24,.055)';c.fillRect(x,y,i%3===0?1.5:1,1)}
    // Draw ground shadows before solids. Omit the two large base floor boxes, which are represented by the textured ground.
    for(let o of this.queue)if(o.mat===5)this.drawShadow(c,o);
    let solids=this.queue.filter((o,i)=>i>1&&o.mat!==5);
    // Long courtyard walls form the back layer, with relief details rendered in front.
    let large=o=>Math.hypot(o.model[0],o.model[1],o.model[2])>8||Math.hypot(o.model[8],o.model[9],o.model[10])>8;
    this.shade(c,solids.filter(large));this.shade(c,solids.filter(o=>!large(o)));
    this.backReady=true;
  }
  this.queue.length=0;
  this.ctx.drawImage(this.back,0,0);
 }
 finish(){const c=this.ctx;for(let o of this.queue)if(o.mat===5)this.drawShadow(c,o);this.shade(c,this.queue.filter(o=>o.mat!==5));this.queue.length=0}
}
