/* شكل اللعبة: ممر الجامعة والطالب والورقة والكاميرا. لا يحتوي على أي سؤال. الوصف في README.md */
import * as T from './three.js';
import {Char,buf,tex} from './char.js';
import {Paper} from './paper.js';
import {Dress} from './dress.js';
const clamp=T.MathUtils.clamp,damp=T.MathUtils.damp,ss=T.MathUtils.smoothstep,PI=Math.PI;
const MOD=12,NMOD=8,LANE=1.95;
const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>no(new Error(s));document.head.append(e);});
const geo=g=>{const b=new T.BufferGeometry(),p=buf(g.p,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/2000;b.setAttribute('position',new T.BufferAttribute(f,3));b.setAttribute('uv',new T.BufferAttribute(buf(g.u,Uint16Array),2,true));const ix=g.w?Uint32Array:Uint16Array;b.setIndex(new T.BufferAttribute(buf(g.i,ix),1));if(g.a){const a=buf(g.a,Int8Array),n=a.length/4,N=new Float32Array(n*3),k=new Float32Array(n);for(let i=0;i<n;i++){for(let j=0;j<3;j++)N[i*3+j]=a[i*4+j]/127;k[i]=a[i*4+3];}b.setAttribute('normal',new T.BufferAttribute(N,3));b.setAttribute('kind',new T.BufferAttribute(k,1));}b.computeBoundingSphere();return b;};
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
let who='m';
export async function createLook(canvas,{onProgress=()=>{},quality='auto',base='',ver='',who:who0='m'}={}){
  who=who0;const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
  let dpr=Math.min(devicePixelRatio||1,2);const S=new T.Scene(),HZ=new T.Color('#f7ead0');S.background=HZ;S.fog=new T.Fog(HZ,24,76);
  const cam=new T.PerspectiveCamera(58,1,.35,120),mir=new T.PerspectiveCamera();
  const RT=new T.WebGLRenderTarget(256,256,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,type:T.HalfFloatType});
  const key=new T.DirectionalLight('#fff1dc',2.1);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=5;key.shadow.bias=-.001;key.shadow.normalBias=.045;Object.assign(key.shadow.camera,{left:-4.2,right:4.2,top:7,bottom:-7,near:1,far:16});S.add(key,key.target);
  const rim=new T.DirectionalLight('#cfe0ff',.8);S.add(rim,rim.target);
  const world=new T.Group(),noMirror=[];S.add(world);const refMtx=new T.Matrix4(),reflOn={value:1};
  const floorMat=(f,e)=>new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),map:{value:f},refl:{value:RT.texture},mtx:{value:refMtx},on:reflOn,e0:{value:new T.Vector3(...e[0])},e1:{value:new T.Vector3(...e[1])}},
   vertexShader:`varying vec2 vU;varying vec4 vR;varying vec3 vW;uniform mat4 mtx;
   #include <fog_pars_vertex>
   void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=mtx*w;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
   }`,
   fragmentShader:`uniform sampler2D map,refl;uniform float on;uniform vec3 e0,e1;varying vec2 vU;varying vec4 vR;varying vec3 vW;
   #include <fog_pars_fragment>
   vec3 rf(vec2 u,float l){return textureLod(refl,u,l).rgb;}
   float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
   void main(){vec3 c=texture2D(map,vU).rgb;c*=mix(e0,vec3(1.),smoothstep(0.,.3,vU.y))*mix(vec3(1.),e1,smoothstep(.7,1.,vU.y));
   float ax=abs(vW.x),aa=fwidth(vW.x)+1e-5,za=fwidth(vW.z)+1e-5,az=max(za,aa);
   // حبيبات الفينيل الطبي
   vec2 q=vec2(vW.x,vU.y*12.);float nr=1.-smoothstep(.003,.010,az);c*=1.+nr*((vn(q*47.)-.5)*.05+(vn(q*23.+9.)-.5)*.04);c*=1.+(vn(q*1.3)-.5)*.05;
   float line=clamp((.055+aa*.5-abs(ax-.975))/aa,0.,1.)*min(1.,.11/aa);float dz=za/2.,dash=clamp((abs(fract(vU.y*6.)-.5)-.135)/dz+.5,0.,1.);dash=mix(dash,.73,smoothstep(.25,.7,dz));
   c=mix(c,vec3(.80,.155,.055),line*dash*.88);
   float edge=clamp((.08-abs(ax-3.02))/aa+.5,0.,1.);c=mix(c,c*vec3(.10,.42,.44),edge*.92);
   vec2 tp=vec2(vW.x/.975+.5,q.y),ta=vec2(aa/.975,za),td=abs(fract(tp)-.5),tl=floor(tp);float ck=mod(tl.x+tl.y,2.);vec2 tn=min(td.x>0.?abs(vec2(.5)-td):td,.5);
   vec2 sq=1.-smoothstep(.12,.6,ta);c*=1.-.03*mix(.5,ck,min(sq.x,sq.y)*smoothstep(0.,1.,min(tn.x/ta.x,tn.y/ta.y)*.5+.5));
   vec2 g=clamp((.005+ta*.5-tn)/ta,0.,1.)*min(vec2(1.),.010/ta)*sq;c*=1.-.11*max(g.x,g.y);
   vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-max(V.y,0.),3.);vec2 u=vR.xy/vR.w;u+=(vec2(vn(q*2.2),vn(q*2.2+7.))-.5)*.007;float wear=.82+.36*vn(q*vec2(.9,.35)+3.);
   vec3 r=(rf(u,1.8)*2.+rf(u+vec2(0.,.012),2.8)+rf(u-vec2(0.,.012),2.8)+rf(u+vec2(.008,0.),2.8)+rf(u-vec2(.008,0.),2.8))/6.;
   c=mix(c,c*.35+r*.72,on*(.16+.60*fr)*wear);gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   #include <fog_fragment>
   }`});
  function mirror(){if(!reflOn.value)return;mir.copy(cam);mir.projectionMatrix.copy(cam.projectionMatrix);
    const p=cam.position,d=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);
    mir.position.set(p.x,-p.y,p.z);mir.up.set(up.x,-up.y,up.z).negate();mir.lookAt(p.x+d.x,-(p.y+d.y),p.z+d.z);mir.updateMatrixWorld();
    refMtx.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
    const v=noMirror.map(o=>o.visible);noMirror.forEach(o=>o.visible=false);const s=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(RT);R.clear();R.render(S,mir);R.setRenderTarget(null);R.shadowMap.autoUpdate=s;noMirror.forEach((o,i)=>o.visible=v[i]);}
  const unlit=map=>new T.MeshBasicMaterial({map,toneMapped:false});
  /* الإضاءة محسوبة مسبقًا، وهنا تُضاف تفاصيل الخامة القريبة وانعكاسها */
  const eyeZ={value:0},LIFT='#include <begin_vertex>\n{float sz=(modelMatrix*vec4(position,1.)).z;if(abs(position.x)<1.72&&position.y>3.0&&position.y<3.46&&(abs(position.z-LZ)<.08||abs(position.z-L2)<.08))transformed.y+=.52*(1.-smoothstep(2.4,5.4,eyeZ-sz));}'.replace('LZ','6.0').replace('L2','9.2'),liftOf=s=>{s.uniforms.eyeZ=eyeZ;s.vertexShader='uniform float eyeZ;\n'+s.vertexShader.replace('#include <begin_vertex>',LIFT);};const cubeU={value:null},surface=map=>{const m=new T.MeshBasicMaterial({map,toneMapped:false,vertexColors:true});m.onBeforeCompile=s=>{liftOf(s);s.uniforms.cube=cubeU;
    s.vertexShader='attribute float kind;varying float vK;varying vec3 vP,vNw,vL;centroid out vec2 vCu;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nvK=kind;vCu=vMapUv;vL=position;vP=(modelMatrix*vec4(position,1.)).xyz;vNw=normal;');
    s.fragmentShader=`varying float vK;varying vec3 vP,vNw,vL;centroid in vec2 vCu;uniform samplerCube cube;
    float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    `+s.fragmentShader.replace('#include <map_fragment>','{vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);float s=min(1.,2.4/(max(length(gx),length(gy))*float(textureSize(map,0).x)+1e-6));diffuseColor*=textureGrad(map,vCu,gx*s,gy*s);}').replace('#include <fog_fragment>',`{
    vec3 n=normalize(vNw),an=abs(n);vec2 q=an.x>an.y&&an.x>an.z?vL.zy:an.y>an.z?vL.zx:vL.xy;float px=max(length(dFdx(vP)),length(dFdy(vP))),nr=1.-smoothstep(.002,.014,px),md=1.-smoothstep(.008,.05,px);
#define NF(q,F) ((vn((q)*F)-.5)*(1.-smoothstep(.22/F,.5/F,px)))
    int k=int(vK+.5);vec3 c=gl_FragColor.rgb;float gl=0.,lod=0.,f0=.04;
    if(k==1){c*=1.+NF(q,120.)*.05+NF(q,34.)*.035+(vn(q*2.1)-.5)*.03;}
    else if(k==2){c*=1.+NF(q,170.)*.07;gl=.55;lod=3.2;}
    else if(k==3){vec2 w=an.y>.6||vL.y<1.04&&vL.y>.8&&abs(vL.x)>3.4&&an.x>.5&&abs(vL.x)<3.58?q.yx:q;float wx=vn(vec2(w.x*7.,w.y*.55)+3.),g=vn(vec2(w.x*95.+wx*9.,w.y*2.4)),g2=vn(vec2(w.x*260.,w.y*7.)),rg=sin((w.x*26.+wx*8.+vn(w*vec2(3.,.7))*5.));float w1=1.-smoothstep(.003,.007,px),w2=1.-smoothstep(.001,.0025,px);c*=1.+w1*(g-.5)*.22+md*rg*.04+w2*(g2-.5)*.14;gl=.5;lod=3.;}
    else if(k==4){c*=1.+(1.-smoothstep(.0006,.0014,px))*(vn(q*vec2(12.,420.))-.5)*.14;gl=1.;lod=2.2;f0=.42;}
    else if(k==5){gl=.35;lod=3.2;}
    else if(k==6){gl=1.;lod=.6;f0=.09;}
    else if(k==7){c*=1.+NF(q,60.)*.08;}
    else if(k==8){float s=vn(q*26.)*.6+vn(q*90.)*.4;c*=1.+md*(smoothstep(.62,.75,s)*-.13+(vn(q*7.)-.5)*.05);gl=.9;lod=1.6;}
    else if(k==9){c*=1.+NF(q,120.)*.10+NF(q,55.)*.04;}
    else if(k==10){vec2 f=max(vec2(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y)))),1e-5),d=abs(fract(q/.6+.5)-.5)*.6,e=clamp((.012+f*.5-d)/f,0.,1.)*min(vec2(1.),.024/f)*(1.-smoothstep(.10,.32,f));c=mix(c,vec3(.93,.90,.84),max(e.x,e.y)*.55);c*=1.+NF(q,90.)*.06;}
    if(gl>0.){vec3 V=normalize(vP-cameraPosition),r=reflect(V,n);vec3 o=vec3(vP.x,vP.y-1.4,0.),bmx=vec3(3.6,2.1,14.),t1=max((bmx-o)/r,(-vec3(3.6,1.4,14.)-o)/r);float t0=min(t1.x,min(t1.y,t1.z));vec3 d=o+r*t0;float F=f0+(1.-f0)*pow(1.-max(dot(-V,n),0.),5.);vec3 e=min(textureLod(cube,vec3(-d.x,d.yz),lod).rgb,vec3(1.));c=mix(c,(f0>.3?c*1.25+.05:vec3(1.))*e,clamp(F*gl,0.,.5));}
    gl_FragColor.rgb=c;}
    #include <fog_fragment>`);};return m;};
  const glowTex=cv(64,64,g=>{const a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#ffffffcc');a.addColorStop(.35,'#ffffff44');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,64,64);});
  const shaftTex=cv(64,128,g=>{const a=g.createLinearGradient(0,0,0,128);a.addColorStop(0,'rgba(255,226,180,.55)');a.addColorStop(1,'rgba(255,226,180,0)');g.fillStyle=a;g.fillRect(0,0,64,128);const b=g.createLinearGradient(0,0,64,0);b.addColorStop(0,'#000');b.addColorStop(.2,'#0000');b.addColorStop(.8,'#0000');b.addColorStop(1,'#000');g.globalCompositeOperation='destination-out';g.fillStyle=b;g.fillRect(0,0,64,128);});
  /* ---- تحميل ---- */
  let done=0;const V=ver?'?v='+ver:'',files=['corridor.js','props.js',who=='f'?'woman.js':'man.js'],step=async f=>{await script(base+f+V);onProgress(++done/(files.length+1));};
  try{await Promise.race([document.fonts.load('60px Lalezar','اختبار'),new Promise(r=>setTimeout(r,2500))]);}catch{}
  for(const f of files)await step(f);
  const N=window.NP,E={},kinds=Object.keys(N.env);
  for(const k of kinds){const[t,f]=await Promise.all([tex(N.env[k].t),tex(N.env[k].f,true,true)]);const e=N.env[k].e,g=geo(N.env[k].g),m=surface(t),P=g.attributes.position,C=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const z=P.getZ(i)/MOD,a=1-ss(z,0,.3),b=ss(z,.7,1);for(let j=0;j<3;j++)C[i*3+j]=1+(e[1][j]-1)*a*(z<.5)+(e[0][j]-1)*b*(z>=.5);}g.setAttribute('color',new T.BufferAttribute(C,3));const D=N.env[k].d||[],dg=new T.BufferGeometry(),dp=[],du=[],dc=[],di=[];D.forEach((d,j)=>{dp.push(...d.p);du.push(...d.u);for(let q=0;q<4;q++)dc.push(d.l,d.l,d.l);di.push(j*4,j*4+1,j*4+2,j*4,j*4+2,j*4+3);});dg.setAttribute('position',new T.Float32BufferAttribute(dp,3));dg.setAttribute('uv',new T.Float32BufferAttribute(du,2));dg.setAttribute('color',new T.Float32BufferAttribute(dc,3));dg.setIndex(di);E[k]={g,m,f:floorMat(f,e),d:D.length?dg:null};}
  const signsM=new T.MeshBasicMaterial({map:await tex(base+'signs.webp'),vertexColors:true,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});signsM.onBeforeCompile=liftOf;
  const pm=surface(await tex(N.props.t)),PK=['desk','books','high','cart','pen'],PG={};for(const n of PK){const g=PG[n]=geo(N.props[n]),c=new Float32Array(g.attributes.position.count*3).fill(1);g.setAttribute('color',new T.BufferAttribute(c,3));}
  const fg=new T.PlaneGeometry(7.2,MOD);fg.rotateX(-PI/2);fg.translate(0,0,MOD/2);
  const mods=[],shaftM=new T.MeshBasicMaterial({map:shaftTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:.30,fog:false,toneMapped:false}),shaftG=new T.PlaneGeometry(1.0,4.6);
  let finish=null;const kindOf=i=>i===finish?'s':'abc'[((i%3)+3)%3];
  for(let i=0;i<NMOD;i++){const g=new T.Group();g.userData.k={};for(const k of kinds){const q=new T.Group(),f=new T.Mesh(fg,E[k].f);noMirror.push(f);q.add(new T.Mesh(E[k].g,E[k].m),f);if(E[k].d)q.add(new T.Mesh(E[k].d,signsM));
      if(k=='b')for(const z of[3.2,8.8])for(let j=0;j<3;j++){const s=new T.Mesh(shaftG,shaftM);s.position.set(-2.05,1.35,z-1.3+j);s.rotation.order='YXZ';s.rotation.set(0,0,.92);q.add(s);}
      g.add(q);g.userData.k[k]=q;}world.add(g);mods.push(g);}
  function place(z){const i0=Math.floor(-z/MOD)-1;for(let j=0;j<NMOD;j++){const i=i0+j,g=mods[((i%NMOD)+NMOD)%NMOD],k=kindOf(i);g.position.z=-(i+1)*MOD;g.visible=finish===null||i<=finish;for(const q in g.userData.k)g.userData.k[q].visible=q==k;}}
  const cat=new T.Mesh(new T.PlaneGeometry(7,60).rotateX(-PI/2),new T.ShadowMaterial({opacity:.34,color:'#1a1030'}));cat.position.y=.006;cat.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('void main() {','varying float vD;void main() {').replace('#include <fog_vertex>','#include <fog_vertex>\nvD=length(mvPosition.xyz);');s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vD;void main() {').replace('#include <fog_fragment>','gl_FragColor.a*=1.-smoothstep(11.,14.5,vD);\n#include <fog_fragment>');};cat.receiveShadow=true;cat.renderOrder=2;S.add(cat);noMirror.push(cat);
  const end=new T.Mesh(new T.PlaneGeometry(9,5),new T.MeshBasicMaterial({color:HZ,fog:false,toneMapped:false}));end.position.y=1.7;S.add(end);
  /* انعكاس الممر على الشخصيات */
  place(0);{const cr=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cc=new T.CubeCamera(.1,60,cr);cc.position.set(0,1.4,-3);noMirror.forEach(o=>o.visible=false);const b=new T.Mesh(new T.PlaneGeometry(8,60).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#cfd0cc'}));b.position.z=-20;S.add(b);S.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});cc.update(R,S);S.remove(b);cubeU.value=cr.texture;noMirror.forEach(o=>o.visible=true);S.environment=new T.PMREMGenerator(R).fromCubemap(cr.texture).texture;S.environmentIntensity=.8;}
  /* الطالب والطالبة: الشخصية المختارة أولًا، والثانية عند طلبها */
  const ch={},nameOf={f:'woman',m:'man'};
  const getChar=async k=>{if(ch[k])return ch[k];const n=nameOf[k];if(!N[n])await script(base+n+'.js'+V);const c=await Char.make(N[n]);c.dress=new Dress(c,N[n].dress,n);delete N[n];S.add(c.root);c.root.visible=false;c.play('idle',{loop:true,fade:.01,t:.3});return ch[k]=c;};
  await getChar(who);const paper=new Paper();S.add(paper.root);paper.root.scale.setScalar(1.0);
  const bub=(()=>{const c=cv(1024,512,x=>{});const s=new T.Sprite(new T.SpriteMaterial({map:c,transparent:true,depthTest:false,toneMapped:false,fog:false}));s.scale.set(1.5,.75,1);s.center.set(.5,.12);s.renderOrder=9;s.visible=false;S.add(s);noMirror.push(s);
    s.say=t=>{const x=c.image.getContext('2d');x.clearRect(0,0,1024,512);x.fillStyle='#fffaf0';x.strokeStyle='#1b1233';x.lineWidth=16;x.lineJoin='round';x.beginPath();x.moveTo(470,360);x.lineTo(512,450);x.lineTo(570,360);x.closePath();x.stroke();x.beginPath();x.roundRect(40,70,944,300,110);x.stroke();x.fill();x.beginPath();x.moveTo(466,352);x.lineTo(512,440);x.lineTo(574,352);x.fill();x.fillStyle='#1b1233';x.textAlign='center';x.textBaseline='middle';x.direction='rtl';let z=190;do{x.font=`400 ${z}px Lalezar,Tahoma,sans-serif`;z-=6;}while(x.measureText(t).width>840);x.fillText(t,512,232);c.needsUpdate=true;};return s;})();
  const dust=(()=>{const n=60,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([(Math.random()-.5)*6.8,.3+Math.random()*3,2.5-Math.random()*7],i*3);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const o=new T.Points(g,new T.PointsMaterial({map:glowTex,size:.05,transparent:true,opacity:.6,depthWrite:false,color:'#fff3dc',fog:false}));o.frustumCulled=false;S.add(o);noMirror.push(o);return o;})();
  /* ---- عناصر الممر ---- */
  const pool={},live=new Set();let sign;
  const signMat=()=>sign??=new T.MeshBasicMaterial({transparent:true,toneMapped:false,map:cv(768,384,x=>{x.fillStyle='#10333b';x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.font='400 250px Lalezar,Tahoma';x.fillText('هدوء',384,150);x.font='400 92px Lalezar,Tahoma';x.fillText('اختبارات جارية',384,318);})});
  function spawn(kind){const p=pool[kind]??=[];let o=p.pop();if(!o){const m=new T.Mesh(PG[kind],pm);if(kind=='pen'){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffe39a',transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending,fog:false}));s.scale.setScalar(.95);m.add(s);}else m.castShadow=true;if(kind=='high'){const q=new T.Mesh(new T.PlaneGeometry(1.7,.85),signMat());q.position.set(0,1.65,.062);m.add(q);}
      world.add(m);o={kind,mesh:m,get x(){return m.position.x},set x(v){m.position.x=v},get y(){return m.position.y},set y(v){m.position.y=v},get z(){return m.position.z},set z(v){m.position.z=v},get ry(){return m.rotation.y},set ry(v){m.rotation.y=v},free(){if(!live.delete(o))return;m.visible=false;p.push(o);}};}
    o.mesh.visible=true;o.mesh.scale.setScalar(kind=='pen'?.78:1);o.mesh.position.set(0,0,0);o.mesh.rotation.set(0,0,0);live.add(o);return o;}
  /* ---- الحالة ---- */
  let shod=false,shoeT=0;const SHOE=4.5;let t=0,act='',mode='',snap=true,sd=9,sx=.9,st=0,lean=0,px=0,shake=0,turn=0,gone=false,sat=false;const cp=new T.Vector3(),ct=new T.Vector3(),look=new T.Vector3(),aim=new T.Vector3();
  const set=(c,n,o)=>c.play(c.has(n)?n:'idle',o);
  async function select(k){await getChar(k);if(k==who)return;ch[who].root.visible=false;who=k;if(mode=='menu')set(ch[k],'right',{fade:.2});snap=true;}
  function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?62:48;const k=Math.min(.55*dpr/2+.2,.5);RT.setSize(Math.max(128,w*k|0),Math.max(128,h*k|0));cam.userData={w,h};cam.updateProjectionMatrix();}
  /* قاعة الاختبار: ترجع موضع الوقوف أمام بابها، على بعد min متر على الأقل */
  function setFinish(z,min=70){finish=Math.floor((-z+min)/MOD)+1;return-(finish*MOD+6);}
  function reset(){for(const o of[...live])o.free();finish=null;sd=9;bub.visible=false;act='';snap=true;lean=0;turn=0;gone=false;paper.mark(null);paper.st=9;place(0);}
  function setAct(c,a){if(a==act)return;const p=act;act=a;st=0;
    if(a=='run'){if(p=='jump')c.dip=1;set(c,'run',{loop:true,fade:p=='slide'?.09:p=='jump'?.10:p=='hit'?.12:.28,t:p=='jump'?c.d.land:0});}
    else if(a=='jump')set(c,'jump',{driven:true,fade:.09});else if(a=='slide')set(c,'slide',{driven:true,fade:.10});
    else if(a=='caught'){for(const o of[...live])o.free();set(c,'stop',{fade:.14});sat=false;}else if(a=='win'){for(const o of[...live])o.free();set(c,'stop',{fade:.14});}
    else set(c,a,{fade:a=='hit'?.06:.18});}
  /* الظل يتحرك بخطوات من حجم نقاطه حتى لا ترتجف حوافه */
  const lx=new T.Vector3(),ly=new T.Vector3(),lz=new T.Vector3(),UP=new T.Vector3(0,1,0);function snapLight(){const c=key.shadow.camera,p=key.target.position,m=key.shadow.mapSize.x;lz.copy(key.position).sub(p).normalize();lx.crossVectors(UP,lz).normalize();ly.crossVectors(lz,lx);let d=0;for(const[v,w]of[[lx,(c.right-c.left)/m],[ly,(c.top-c.bottom)/m]]){d=p.dot(v);d=Math.round(d/w)*w-d;p.addScaledVector(v,d);key.position.addScaledVector(v,d);}}
  function pop(x,y,z,k,w=1.55){bub.visible=k>0;if(k<=0)return;const e=Math.min(1,k/.22),b=1+.18*Math.sin(e*PI);bub.position.set(x,y,z);bub.scale.set(w*e*b,w*.5*e*b,1);}
  const HIT=1.12,tv=new T.Vector3(),tq=new T.Quaternion(),headTop=(c,o)=>{const b=c.head??=c.bones.find(b=>b.name=='head');return o.setFromMatrixPosition(b.matrixWorld).add(tv.set(0,.205,0).applyQuaternion(b.getWorldQuaternion(tq)));};
  /* نجوم الدوخة */
  const stars=(()=>{const g=new T.Group(),h=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.034:.078,a=i/10*2*PI+PI/2;h[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}const e=new T.ExtrudeGeometry(h,{depth:.02,bevelSize:.006,bevelThickness:.006,bevelSegments:2}),m=new T.MeshStandardMaterial({color:'#ffc93c',emissive:'#8a5a00',roughness:.4});for(let i=0;i<5;i++)g.add(new T.Mesh(e,m));g.visible=false;S.add(g);return g;})();
  /* الورقة لا تخترق شيئًا: تقفز فوق الطاولة والكتب، وتنزلق بجنبها بين المسارين بجانب العربة */
  const dg={x:0,hop:0,slip:0,dir:1,ry:PI},LOW={desk:.98,books:.75,high:.34},HW={desk:.56,books:.68,cart:.71,high:1.0};
  function dodge(want,pz,dt){let slip=0,hop=0,mid=false;for(const o of live){if(o.kind=='pen')continue;const d=pz-o.z,ax=Math.abs(o.x-dg.x),aw=Math.abs(o.x-want);
      if(o.kind=='cart'){if(Math.abs(o.x)<.5&&d<3.6&&d>-1.2)mid=true;if(d<5.2&&d>-1.05&&Math.min(ax,aw)<HW.cart+1.12)slip=1;}else{const k=(1-ss(Math.abs(d),1.0,3.1))*(1-ss(ax,HW[o.kind]+1.0,HW[o.kind]+1.35));hop=Math.max(hop,LOW[o.kind]*k);}}
    if(mid&&!snap){const g=dg.x>=0?1:-1;if(want*g<.975)want=g*.975;}if(slip){if(dg.slip<.02)dg.dir=want>=0?1:-1;want=(want>=0?1:-1)*.975;}if(snap){dg.x=want;dg.slip=slip;}dg.x=damp(dg.x,want,slip?11:9,dt);dg.slip=damp(dg.slip,slip,slip?13:7,dt);if(dg.slip<.004)dg.slip=0;dg.hop=hop;}
  function frame(dt,s){X.last=s;dt=Math.min(dt,.05);t+=dt;st+=dt;const m=s.mode||'run';if(m!='menu')shod=true;const c=ch[who],port=cam.aspect<1,P=paper.root;if(m!=mode){if(m=='menu'||mode=='menu')snap=true;mode=m;if(m=='menu'){act='';finish=null;paper.mark(null);set(c,'idle',{loop:true,fade:.3});}}
    const z=s.z||0,x=s.x||0,y=s.y||0,sp=s.speed||0,chase=clamp(s.chase||0,0,1),q=c.top;let pa='run',ps={speed:sp};
    if(m=='menu'){place(0);const r=c.root;r.visible=true;r.position.set(port?-.50:-.35,0,.35);r.rotation.set(0,.10,0);if(q.name!='idle'&&q.t>=1)set(c,'idle',{loop:true,fade:.4});bub.visible=false;
      P.visible=true;P.position.set(port?.62:.80,0,-.62);P.rotation.set(0,-.20,0);if(!shod&&(shoeT+=dt)>SHOE)shod=true;pa=shod?'idle':'shoes';
      cp.set(Math.sin(t*.25)*.28,1.45,port?4.75:4.7);ct.set(port?.05:-.05,port?.42:.92,0);if(!port)ct.x=-1.25,cp.x-=1.0;key.position.set(2.6,5.2,5.5);key.target.position.set(0,.8,0);rim.position.set(-3,3.5,-4);rim.target.position.set(0,1,0);}
    else{place(z);const r=c.root,a=s.act||'run';setAct(c,a);const q=c.top;
      if(q.driven)q.t=a=='caught'?.50:s.u??0;if(q.name=='run')q.speed=(.62+Math.max(sp,3)*.042)*1.05;
      if(a=='win'&&q.name=='stop'&&st>.75)set(c,'idle',{loop:true,fade:.25});if(a=='win'&&st>1.95&&q.name!='win'&&!gone){gone=true;set(c,'win',{fade:.18});}
      if(a=='caught'&&st>HIT&&!sat){sat=true;set(c,'slide',{driven:true,fade:.13});shake=.4;}
      if(['caught','win'].includes(q.name)&&q.t>=1)set(c,'idle',{loop:true,fade:.4});
      const v=(x-px)/Math.max(dt,.001);px=x;lean=damp(lean,snap?0:clamp(v*.045,-.38,.38),12,dt);if(a=='hit'&&st==dt)shake=.35;
      const face=a=='caught'?.12:a=='win'?-PI+.18:0;turn=damp(turn,face,a=='win'?5:6,dt);
      r.visible=s.visible!==false;r.position.set(x,y,z);{const k=st-HIT,b=a=='caught'&&k>0?Math.exp(-k*9)*Math.cos(k*26):0;r.scale.set(1+.10*b,1-.20*b,1+.10*b);}r.rotation.set(0,PI-lean*1.1+turn+(r.userData.s=damp(r.userData.s||0,a=='slide'&&q.t<.7?.62:0,16,dt)),-lean*.35+(sat&&a=='caught'?.05*Math.sin((st-HIT)*3.6)*ss(st,HIT+.3,HIT+.9):0));
      /* الورقة تقترب مع كل قلب يضيع */
      const jeer=!!s.jeer,far=jeer?1.55:s.hide?9.5:T.MathUtils.lerp(2.75,1.6,chase);P.visible=true;
      if(a=='caught'){pa='caught';const k=clamp(st/.42,0,1);if(st<=dt){P.userData.p=P.position.clone();P.userData.r=P.rotation.y;if(P.position.z-z>3)P.userData.p.z=z+3;}const f=P.userData.p,e=k*k*(3-2*k);P.position.set(T.MathUtils.lerp(f.x,x-1.18,e),Math.sin(k*PI)*.75,T.MathUtils.lerp(f.z,z+.10,e));P.rotation.y=PI+(k<1?0:0)+.10*ss(st,.3,.6);
        P.updateMatrixWorld();c.root.updateMatrixWorld(true);headTop(c,aim);stars.position.copy(aim);P.worldToLocal(aim);ps.head=aim;}
      else if(a=='win'){pa='win';const k=ss(st,.1,1.25);if(st<=dt)P.userData.p=P.position.clone().setZ(Math.min(P.position.z,z+5));const f=P.userData.p;P.position.set(T.MathUtils.lerp(f.x,x+1.08,ss(st,0,.55)),0,T.MathUtils.lerp(f.z,z+.15,k));const d=ss(st,1.0,1.35);P.rotation.y=PI*(1-d)-.22*d;ps.moving=st<1.25;}
      else{sd=snap?far:damp(sd,far,jeer?3.4:s.hide?1.4:1.9,dt);const side=x>.6?-1:x<-.6?1:sx>0?1:-1;sx=damp(sx,side*(port?T.MathUtils.lerp(1.12,.86,chase):1.25),2.2,dt);const wide=Math.sign(sx)*(jeer?1.1:.8)*ss(sd,3,4.6),want=clamp(x*.75+sx*(jeer?.62:1)+wide,-2.35,2.35);dodge(want,z+sd,dt);P.position.set(dg.x,dg.hop,z+sd);ps.hop=dg.hop;ps.slip=dg.slip;ps.dir=dg.dir;const w=jeer?0:PI;dg.ry=damp(dg.ry,w,jeer?7:5,dt);if(snap)dg.ry=PI;P.rotation.y=dg.ry+dg.slip*dg.dir*PI/2;P.visible=sd<8.8;ps.near=chase;ps.jeer=jeer;}
      if(a=='caught')port?pop(P.position.x+.30,2.62,P.position.z,st-2.3):pop(P.position.x-1.25,1.72,P.position.z,st-2.3,1.35);else if(a=='win')!port?pop(P.position.x+1.2,1.75,P.position.z,st-2.5,1.3):pop(P.position.x-.30,2.30,P.position.z+.2,st-2.5,1.35);else if(jeer)!port?pop(P.position.x+1.15,2.0,P.position.z+.2,s.jeer-.35,1.2):pop(P.position.x+(sx>0?-.25:.25),2.42,P.position.z+.1,(s.jeer===true?0:s.jeer)-.35,1.5);else bub.visible=false;
      shake=Math.max(0,shake-dt);const sh=shake*.25,back=sd<5?1.1:0;
      if(a=='caught'){cp.set(x-.36,1.62,z-(port?4.7:4.1));ct.set(x-.58,port?1.30:1.30,z+.1);}
      else if(a=='win'){cp.set(x+(port?.05:-.15),1.75,z+(port?4.6:3.9));ct.set(x*.6+(port?.50:.38),port?1.42:1.5,z-1.2);}
      else{cp.set(x*.72,(port?3.0:2.6)+y*.25,z+(port?4.6:4.1)+back);ct.set(x*.82,(port?.9:1.1)+y*.2,z-4.5);if(jeer){cp.set(x*.6+sx*.2,2.1,z+5.3);ct.set(x*.7+sx*.36,port?.92:1.25,z+.6);if(!port)ct.x-=.75,cp.x-=.5;}}
      cp.x+=Math.sin(t*61)*sh;cp.y+=Math.cos(t*53)*sh;
      const fr=a=='caught',bk=a=='win'||jeer;key.position.set(x+(fr?-2.6:2.2),7,z+(fr?-4.2:4.2));key.target.position.set(x,0,z-(fr||bk?0:3));rim.position.set(-3.5,3.4,z+(fr?5:-5));rim.target.position.set(x,1,z);
      for(const q2 of live){if(q2.kind=='pen')q2.mesh.rotation.set(0,t*2.6+q2.z*.3,.35);else if(q2.kind=='high'&&!q2.fly)q2.mesh.position.y=-2.12*ss(q2.z-z,.32,.82);}}
    {const on=act=='caught'&&m!='menu'&&st>HIT;stars.visible=on;if(on){const k=Math.min(1,(st-HIT)/.25);stars.children.forEach((o,i)=>{const a=st*3.4+i/5*2*PI;o.position.set(Math.cos(a)*.36*k,.03+.03*Math.sin(a*2),Math.sin(a)*.36*k);o.rotation.set(0,PI+.5*Math.sin(st*5+i*2),st*2+i);o.scale.setScalar(k*1.15);});}if(act!='caught')ch[who].root.scale.setScalar(1);}
    paper.update(dt,{act:pa,...ps});
    X.cine&&X.cine(cp,ct,x,y,z);
    end.position.z=z-73;end.visible=finish===null;cat.position.z=z-22;dust.visible=m=='menu';dust.position.y=Math.sin(t*.3)*.12;snapLight();
    c.update(dt);if(snap)c.dress.snap=true;c.dress.update(dt,{speed:m=='menu'||['caught','win'].includes(act)?0:Math.min(sp,11)});
    const L=m=='run'&&!['caught','win'].includes(act);if(snap){cam.position.copy(cp);look.copy(ct);}else{const e=L?7:4.2;cam.position.x=damp(cam.position.x,cp.x,e,dt);cam.position.y=damp(cam.position.y,cp.y,e,dt);if(L){const g=clamp(cam.position.z-cp.z+(z-(frame.z??z)),-6,6);cam.position.z=cp.z+damp(g,0,5,dt);}else cam.position.z=damp(cam.position.z,cp.z,4.2,dt);look.x=damp(look.x,ct.x,e+1,dt);look.y=damp(look.y,ct.y,e+1,dt);look.z=L?ct.z+damp(look.z-ct.z+(z-(frame.z??z)),0,6,dt):damp(look.z,ct.z,5,dt);}
    frame.z=z;snap=false;cam.lookAt(look);cam.updateMatrixWorld();tune(dt,m);eyeZ.value=cam.position.z;if(!X.skip){mirror();R.render(S,cam);}}
  const X={R,S,cam,ch,paper,bub,mods,get finish(){return finish}};
  let n=0,acc=0,cut=0;function tune(dt,m){if(m!='run'||quality!='auto'||cut>2)return;n++;acc+=dt;if(n<80)return;const f=acc/n;n=acc=0;if(f>.025&&dpr>1){cut++;dpr=Math.max(1,dpr*.78);resize();}} // قبل الرسم، وبلا إطفاء مفاجئ للانعكاس
  resize();onProgress(1);
  return{frame,select,spawn,setFinish,reset,resize,LANE,T,get who(){return who},say:t=>bub.say(t),_:X};
}
