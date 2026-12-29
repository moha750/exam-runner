import * as T from './three.js';
const $=i=>document.getElementById(i),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=T.MathUtils.clamp,damp=T.MathUtils.damp;
const LANE=1.95,MOD=12,NMOD=8,Q=new URLSearchParams(location.search);
// سؤال تجريبي واحد لعرض شكل البوابات، وليس من الكتاب
const DEMO={q:'What should the nurse do first, before touching a patient?',a:['Clean the hands','Record vital signs','Put on a gown'],why:'نظافة اليدين هي أول لحظة من اللحظات الخمس.'};

/* ---------- تحميل الملفات ---------- */
const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>no(new Error(s));document.head.append(e);});
let done=0;const step=p=>p.then(v=>{$('pb').style.width=(++done/5*92+6)+'%';return v;});
const buf=(s,A=Uint8Array)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer);};
const tex=(src,srgb=true,flip=false)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const t=new T.Texture(i);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.flipY=flip;t.anisotropy=8;t.needsUpdate=true;ok(t);};i.onerror=no;i.src=src;});
const geo=g=>{const b=new T.BufferGeometry(),p=buf(g.p,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/2000;b.setAttribute('position',new T.BufferAttribute(f,3));b.setAttribute('uv',new T.BufferAttribute(buf(g.u,Uint16Array),2,true));b.setIndex(new T.BufferAttribute(buf(g.i,Uint16Array),1));b.computeBoundingSphere();return b;};

/* ---------- المشهد ---------- */
const R=new T.WebGLRenderer({canvas:$('cv'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
let dpr=Math.min(devicePixelRatio||1,2);
const S=new T.Scene(),HZ=new T.Color('#f3eee4');S.background=HZ;S.fog=new T.Fog(HZ,22,74);
const cam=new T.PerspectiveCamera(58,1,.1,120),mir=new T.PerspectiveCamera();
const RT=new T.WebGLRenderTarget(256,256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,type:T.HalfFloatType});
const key=new T.DirectionalLight('#fff1dc',2.1);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=5;key.shadow.bias=-.0006;key.shadow.normalBias=.02;Object.assign(key.shadow.camera,{left:-4.2,right:4.2,top:7,bottom:-7,near:1,far:16});S.add(key,key.target);
const rim=new T.DirectionalLight('#bcd8ff',1.5);S.add(rim,rim.target);
const world=new T.Group(),noMirror=[];S.add(world);
let env,props,chars={},mods=[],floors={},envMat={};

const floorMat=(f,e)=>new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),map:{value:f},refl:{value:RT.texture},mtx:{value:refMtx},on:reflOn,e0:{value:new T.Vector3(...e[0])},e1:{value:new T.Vector3(...e[1])}},
 vertexShader:`varying vec2 vU;varying vec4 vR;varying vec3 vW;uniform mat4 mtx;
 #include <fog_pars_vertex>
 void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=mtx*w;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,
 fragmentShader:`uniform sampler2D map,refl;uniform float on;uniform vec3 e0,e1;varying vec2 vU;varying vec4 vR;varying vec3 vW;
 #include <fog_pars_fragment>
 vec3 rf(vec2 u,float l){return textureLod(refl,u,l).rgb;}
 void main(){vec3 c=texture2D(map,vU).rgb;c*=mix(e0,vec3(1.),smoothstep(0.,.3,vU.y))*mix(vec3(1.),e1,smoothstep(.7,1.,vU.y));
 // خط الهوية: أزرق إلى مشمشي على امتداد الممر
 float ax=abs(vW.x),aa=fwidth(vW.x)*1.2;float line=smoothstep(.055+aa,.055,abs(ax-.975));float dash=smoothstep(.0,.03,abs(fract(vU.y*6.)-.5)-.12);
 vec3 gr=mix(vec3(.78,.27,.095),vec3(.023,.107,.342),.5+.5*cos(vU.y*6.2831));c=mix(c,gr*1.15,line*dash*.9);
 float edge=smoothstep(.02,.0,abs(ax-3.12)-.16);c=mix(c,c*vec3(.42,.58,.88),edge*.9);
 // فواصل الفينيل
 vec2 g=abs(fract(vec2(vW.x/1.8+.5,vU.y*8.))-.5);c*=1.-.10*smoothstep(.004+aa*.4,.0,min(g.x,g.y)*1.);
 vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-max(V.y,0.),3.);vec2 u=vR.xy/vR.w;
 vec3 r=(rf(u,1.2)*2.+rf(u+vec2(0.,.010),2.2)+rf(u-vec2(0.,.010),2.2)+rf(u+vec2(.006,0.),2.2)+rf(u-vec2(.006,0.),2.2))/6.;
 c=mix(c,c*.35+r*.72,on*(.16+.60*fr));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 #include <fog_fragment>
 }`});
const refMtx=new T.Matrix4(),reflOn={value:1};
// الضباب محسوب بعد تحويل اللون، فنمرر لونه محولًا
function mirror(){
  if(!reflOn.value)return;mir.copy(cam);mir.projectionMatrix.copy(cam.projectionMatrix);
  const p=cam.position,d=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);
  mir.position.set(p.x,-p.y,p.z);mir.up.set(-up.x,up.y,-up.z).multiplyScalar(1);mir.up.set(up.x,-up.y,up.z).negate();mir.lookAt(p.x+d.x,-(p.y+d.y),p.z+d.z);mir.updateMatrixWorld();
  refMtx.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
  for(const o of noMirror)o.visible=false;const s=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(RT);R.clear();R.render(S,mir);R.setRenderTarget(null);R.shadowMap.autoUpdate=s;for(const o of noMirror)o.visible=true;
}
const unlit=map=>new T.MeshBasicMaterial({map,toneMapped:false});
const shaftTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),a=g.createLinearGradient(0,0,0,128);a.addColorStop(0,'rgba(255,226,180,.55)');a.addColorStop(1,'rgba(255,226,180,0)');g.fillStyle=a;g.fillRect(0,0,64,128);const b=g.createLinearGradient(0,0,64,0);b.addColorStop(0,'#000');b.addColorStop(.2,'#0000');b.addColorStop(.8,'#0000');b.addColorStop(1,'#000');g.globalCompositeOperation='destination-out';g.fillStyle=b;g.fillRect(0,0,64,128);return new T.CanvasTexture(c);})();
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#ffffffcc');a.addColorStop(.35,'#ffffff44');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();

async function boot(){
  await step(script('corridor.js'));await step(script('props.js'));await step(script('woman.js'));await step(script('man.js'));
  const N=window.NP,E={};
  for(const k of 'abc'){const[t,f]=await Promise.all([tex(N.env[k].t),tex(N.env[k].f,true,true)]);const e=N.env[k].e,g=geo(N.env[k].g),m=unlit(t),P=g.attributes.position,C=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const z=P.getZ(i)/MOD,a=1-T.MathUtils.smoothstep(z,0,.3),b=T.MathUtils.smoothstep(z,.7,1);for(let j=0;j<3;j++)C[i*3+j]=1+(e[1][j]-1)*a*(z<.5)+(e[0][j]-1)*b*(z>=.5);}g.setAttribute('color',new T.BufferAttribute(C,3));m.vertexColors=true;E[k]={g,m};floors[k]=floorMat(f,e);}
  env=E;const pt=await tex(N.props.t),pm=unlit(pt);props={m:pm};for(const n of['bed','cart','low','high','plus'])props[n]=geo(N.props[n]);
  const fg=new T.PlaneGeometry(7.2,MOD);fg.rotateX(-Math.PI/2);fg.translate(0,0,MOD/2);
  const ord='abcabcab';for(let i=0;i<NMOD;i++){const k=ord[i%3],g=new T.Group();const a=new T.Mesh(E[k].g,E[k].m);const f=new T.Mesh(fg,floors[k]);noMirror.push(f);g.add(a,f);g.userData.k=k;
    if(k=='b')for(const z of[3.2,8.8])for(let j=0;j<3;j++){const s=new T.Mesh(new T.PlaneGeometry(1.0,4.6),new T.MeshBasicMaterial({map:shaftTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:.30,fog:false,toneMapped:false}));s.position.set(-2.05,1.35,z-1.0+j*1.0-.3);s.rotation.set(0,0,.92);s.rotation.order='YXZ';g.add(s);}
    g.position.z=-i*MOD;world.add(g);mods.push(g);}
  const cat=new T.Mesh(new T.PlaneGeometry(7,60).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.34,color:'#1a1030'}));cat.position.set(0,.006,-24);cat.receiveShadow=true;cat.renderOrder=2;S.add(cat);noMirror.push(cat);S.userData.cat=cat;
  // نهاية الممر المضيئة
  const end=new T.Mesh(new T.PlaneGeometry(9,5),new T.MeshBasicMaterial({color:HZ,fog:false,toneMapped:false}));end.position.set(0,1.7,-80);S.add(end);S.userData.end=end;
  // انعكاس الممر على الشخصيات
  const cr=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType}),cc=new T.CubeCamera(.1,60,cr);cc.position.set(0,1.4,-3);noMirror.forEach(o=>o.visible=false);const base=new T.Mesh(new T.PlaneGeometry(8,60).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#cfd0cc'}));base.position.z=-20;S.add(base);cc.update(R,S);S.remove(base);noMirror.forEach(o=>o.visible=true);
  const pg=new T.PMREMGenerator(R);S.environment=pg.fromCubemap(cr.texture).texture;S.environmentIntensity=.62;
  const L=new T.GLTFLoader();
  for(const[n,s]of[['woman','f'],['man','m']]){
    const g=await new Promise((ok,no)=>L.parse(buf(N[n].glb).buffer,'',ok,no)),t=await Promise.all(N[n].t.map((x,i)=>tex(x,i==0||i==3)));
    const body=new T.MeshPhysicalMaterial({map:t[0],normalMap:t[1],roughnessMap:t[2],aoMap:t[2],metalness:0,vertexColors:true,sheen:.22,sheenRoughness:.6,sheenColor:new T.Color('#b8bccb'),envMapIntensity:1,normalScale:new T.Vector2(1.25,1.25)}),eye=new T.MeshPhysicalMaterial({map:t[3],roughness:.08,clearcoat:1,envMapIntensity:1.2});
    const root=new T.Group();root.add(g.scene);g.scene.traverse(o=>{if(o.isMesh){o.material=o.material.name=='eye'?eye:body;o.castShadow=true;o.receiveShadow=o.material==body;o.frustumCulled=false;}});
    const mx=new T.AnimationMixer(g.scene),A={};for(const c of g.animations)A[c.name]=mx.clipAction(c);for(const k of['jump0','jump2','roll','hit']){A[k].setLoop(T.LoopOnce);A[k].clampWhenFinished=true;}
    root.visible=false;S.add(root);chars[s]={root,mx,A,cur:null,mat:body};
  }
  // غبار خفيف في الضوء
  const n=140,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([rnd(-3.4,3.4),rnd(.3,3.3),rnd(-26,4)],i*3);const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(p,3));dust=new T.Points(dg,new T.PointsMaterial({map:glowTex,size:.045,transparent:true,opacity:.6,depthWrite:false,color:'#fff3dc',fog:false}));dust.frustumCulled=false;S.add(dust);noMirror.push(dust);
  size();menu();$('load').classList.add('off');R.setAnimationLoop(loop);window.READY=1;
}
let dust;
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?62:48;cam.updateProjectionMatrix();const k=Math.min(.55*dpr/2+.2,.5);RT.setSize(Math.max(128,w*k|0),Math.max(128,h*k|0));}
addEventListener('resize',size);
function play(c,n,f=.15,sp=1){const a=c.A[n];if(c.cur==a&&a.loop!=T.LoopOnce){a.timeScale=sp;return;}a.reset();a.timeScale=sp;a.enabled=true;a.setEffectiveWeight(1).play();if(c.cur&&c.cur!=a)a.crossFadeFrom(c.cur,f,false);c.cur=a;}

/* ---------- صوت ---------- */
let AC,mute=false;const tone=(f,d,v=.12,type='sine',to=f,at=0)=>{if(!AC||mute)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d);};
const sfx={coin:n=>{tone(740*2**((n%6)/12),.09,.07);tone(1110*2**((n%6)/12),.16,.06,'sine',undefined,.05);},step:()=>tone(120,.05,.05,'triangle',60),jump:()=>tone(260,.2,.07,'sine',520),slide:()=>tone(300,.28,.05,'sawtooth',90),hit:()=>{tone(150,.3,.2,'square',50);},ok:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.22,.09,'sine',f,i*.08)),no:()=>[330,247].forEach((f,i)=>tone(f,.3,.1,'triangle',f,i*.14))};

/* ---------- اللعب ---------- */
let who='f',mode='load',G=null,t=0,items=[],pool={};
const say=(s,ms=1500)=>{$('say').textContent=s;$('say').classList.add('on');clearTimeout(say.h);say.h=setTimeout(()=>$('say').classList.remove('on'),ms);};
const show=id=>['hud','menu','end'].forEach(k=>$(k).classList.toggle('off',k!=id));
function menu(){mode='menu';show('menu');clear();mods.forEach((g,i)=>g.position.z=-(i-1)*MOD);S.userData.end.position.z=-72;S.userData.cat.position.z=-18;for(const k in chars){const c=chars[k];c.root.visible=true;c.root.position.set(k=='f'?.52:-.52,0,0);c.root.rotation.y=k=='f'?-.18:.18;play(c,'idle',.3);}sel(who);camSnap=true;}
function sel(k){const ch=who!=k;who=k;$('pw').setAttribute('aria-pressed',k=='f');$('pm').setAttribute('aria-pressed',k=='m');if(ch&&mode=='menu'){play(chars[k],'dance',.25);clearTimeout(sel.t);sel.t=setTimeout(()=>mode=='menu'&&who==k&&play(chars[k],'idle',.45),2000);tone(520,.1,.06);}for(const j in chars)if(j!=k&&mode=='menu')play(chars[j],'idle',.3);}
function clear(){for(const i of items)free(i);items=[];$('q').classList.remove('on');}
const HP='<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.4A5 5 0 0 1 12 6.2a5 5 0 0 1 9.5 2.2C21.500 12 19 15.500 12 21z" fill="#ff6aa9"/></svg>';
function hud(){$('hp').innerHTML=[0,1,2].map(i=>i<G.hp?HP:HP.replace('<svg','<svg class="x"')).join('');$('coins').textContent=G.coins;}
function start(){try{AC=AC||new(window.AudioContext||webkitAudioContext)();AC.resume();}catch{}clear();for(const k in chars)chars[k].root.visible=k==who;const c=chars[who];c.root.position.set(0,0,0);c.root.rotation.y=Math.PI;mods.forEach((g,i)=>g.position.z=-(i-1)*MOD);
  G={c,z:0,x:0,lane:0,y:0,vy:0,air:false,slide:0,sp:0,hp:3,coins:0,inv:0,next:-26,stepT:0,q:null,qAt:Q.has('q')?40:230,ok:null,over:0,run:0,lean:0,shake:0};mode='run';show('hud');hud();play(c,'run',.25,1.05);}
function get(kind){const p=pool[kind]=pool[kind]||[];let o=p.pop();if(!o){if(kind=='plus'){o=new T.Mesh(props.plus,props.m);const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffcf9a',transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,fog:false}));s.scale.setScalar(.95);o.add(s);}else{o=new T.Mesh(props[kind],props.m);o.castShadow=true;if(kind=='high'){const p=new T.Mesh(new T.PlaneGeometry(1.7,.85),signMat());p.position.set(0,1.74,.062);o.add(p);}}world.add(o);}o.visible=true;return o;}
let _sm;function signMat(){if(_sm)return _sm;const c=document.createElement('canvas');c.width=768;c.height=384;const x=c.getContext('2d');x.fillStyle='#f6f6ee';x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.font='800 150px Alexandria,Tahoma';x.fillText('الطوارئ',384,120);x.strokeStyle='#ffb21a';x.lineWidth=30;x.lineCap=x.lineJoin='round';for(const d of[-130,0,130]){x.beginPath();x.moveTo(384+d-44,250);x.lineTo(384+d,300);x.lineTo(384+d+44,250);x.stroke();}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return _sm=new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false});}
function free(i){if(i.own){world.remove(i.o);return;}i.o.visible=false;pool[i.k].push(i.o);}
function put(k,l,z,y=0,e={}){const o=get(k);o.position.set(l*LANE,y,z);o.rotation.set(0,0,0);if(k=='bed'||k=='cart')o.rotation.y=rnd(-.08,.08);const i={k,l,z,y,o,...e};items.push(i);return i;}
const coins=(l,z,n,arc)=>{for(let i=0;i<n;i++){const u=i/(n-1);put('plus',l,z-i*1.7,arc?.95+Math.sin(u*Math.PI)*1.25:.95);}};
function gate(z){const g=new T.Group(),order=[0,1,2].sort(()=>Math.random()-.5),cols=['#cfe2fb','#ff6aa9','#ffb21a'];order.forEach((a,i)=>{const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#1a0f2e';x.beginPath();x.roundRect(8,8,496,496,60);x.fill();x.fillStyle=cols[i];x.beginPath();x.roundRect(8,8,496,190,[60,60,0,0]);x.fill();x.fillStyle='#1a0f2e';x.font='800 150px Montserrat,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('ABC'[i],256,110);x.fillStyle='#f6f6ee';x.font='700 58px Montserrat,Arial';const w=DEMO.a[a].split(' ');let L=[''];for(const k of w){const s=(L.at(-1)+' '+k).trim();if(x.measureText(s).width>440)L.push(k);else L[L.length-1]=s;}L.forEach((s,j)=>x.fillText(s,256,350+(j-(L.length-1)/2)*68));
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));m.position.set((i-1)*LANE,2.35,0);g.add(m);
    const b=new T.Mesh(new T.PlaneGeometry(1.7,1.5),new T.MeshBasicMaterial({color:cols[i],transparent:true,opacity:.26,toneMapped:false,depthWrite:false,side:T.DoubleSide}));b.position.set((i-1)*LANE,.75,0);g.add(b);});
  g.position.z=z;world.add(g);items.push({k:'gate',own:1,o:g,z,l:9,order});G.q={z,order};$('q').innerHTML='<b></b><ol></ol>';$('q').firstChild.textContent=DEMO.q;order.forEach((a,i)=>{const li=document.createElement('li'),b=document.createElement('i');b.textContent='ABC'[i];li.append(b,DEMO.a[a]);$('q').lastChild.append(li);});$('q').classList.add('on');}
function spawn(){while(G.next>G.z-72){const z=G.next,d=-z;if(G.qAt&&d>G.qAt){gate(z-34);G.next=z-60;G.qAt=G.qAt<0?0:G.qAt+420;continue;}
  const l=pick([-1,0,1]),r=Math.random(),o=[-1,0,1].filter(a=>a!=l);
  if(d<60){coins(l,z,6);}
  else if(r<.24){put('low',l,z);coins(l,z+3.4,5,true);if(Math.random()<.6)put(pick(['bed','cart']),pick(o),z-1);}
  else if(r<.44){put('high',l,z);for(let i=0;i<4;i++)put('plus',l,z+2.5-i*1.7,.55);if(Math.random()<.6)put('cart',pick(o),z);}
  else if(r<.78){put('bed',o[0],z);put(pick(['cart','bed']),o[1],z-pick([0,0,4]));coins(l,z+2,5);}
  else if(r<.9){for(const a of[-1,0,1])put(a==l?'low':pick(['high','cart']),a,z);coins(l,z+3.4,5,true);}
  else coins(l,z,7);
  G.next-=rnd(15,19)+G.sp*.35;}}
const act={left(){if(G.lane>-1){G.lane--;}},right(){if(G.lane<1){G.lane++;}},up(){if(!G.air){G.air=true;G.slide=0;G.vy=6.6;play(G.c,'jump1',.12,1.3);sfx.jump();}},down(){if(G.air)G.vy=-9;if(!G.slide){G.slide=.78;const a=G.c.A.roll;play(G.c,'roll',.1,1.75);a.time=.12;sfx.slide();}}};
const key2={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down',' ':'up'};
addEventListener('keydown',e=>{const k=key2[e.key];if(mode=='run'&&k&&!e.repeat){e.preventDefault();act[k]();}else if(mode=='menu'&&(k=='left'||k=='right')){sel(k=='left'?'m':'f');}});
let sx,sy,sd;addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;sd=0;if(mode=='menu'&&e.target.id=='menu')sel(e.clientX>innerWidth/2?'f':'m');});
addEventListener('pointermove',e=>{if(mode!='run'||sd||sx==null)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<26)return;sd=1;act[Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down')]();});
addEventListener('pointerup',()=>{sx=null;});addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
$('go').onclick=start;$('again').onclick=start;$('back').onclick=menu;$('pw').onclick=()=>sel('f');$('pm').onclick=()=>sel('m');$('mute').onclick=()=>{mute=!mute;$('wave').style.opacity=mute?.1:1;};
function hurt(){G.hp--;G.inv=1.6;G.sp*=.45;G.shake=.35;hud();sfx.hit();$('hurt').style.opacity=.75;setTimeout(()=>$('hurt').style.opacity=0,130);if(navigator.vibrate)navigator.vibrate(60);if(G.hp<=0){G.over=1.1;play(G.c,'hit',.1,.8);}}
function finish(){mode='end';$('res').textContent=`قطعت ${G.run|0} مترًا وجمعت ${G.coins} علامة`;show('end');}

let camSnap=true;const cp=new T.Vector3(),ct=new T.Vector3(),look=new T.Vector3();
function update(dt){
  t+=dt;for(const k in chars)if(chars[k].root.visible)chars[k].mx.update(dt);
  if(mode=='menu'){const w=innerWidth<innerHeight;cp.set(Math.sin(t*.25)*.35,1.35,w?3.95:4.4);ct.set(0,w?.66:.70,0);for(const k in chars){const s=k==who?1:.93,r=chars[k].root;r.position.z=damp(r.position.z,k==who?.45:-.35,8,dt);}key.position.set(2.6,5.2,5.5);key.target.position.set(0,.8,0);rim.position.set(-3,3.5,-4);rim.target.position.set(0,1,0);}
  if(mode=='run'||mode=='end'){const g=G,c=g.c,r=c.root;
    if(mode=='run'){const top=Math.min(11+g.run*.0045,17);
      if(g.over){g.over-=dt;g.sp=damp(g.sp,0,5,dt);if(g.over<=0)finish();}else g.sp=damp(g.sp,top,1.6,dt);
      g.z-=g.sp*dt;g.run=-g.z;g.inv=Math.max(0,g.inv-dt);
      const tx=g.lane*LANE,ox=g.x;g.x=damp(g.x,tx,13,dt);const vx=(g.x-ox)/Math.max(dt,.001);g.lean=damp(g.lean,clamp(vx*.045,-.38,.38),12,dt);
      if(g.air){g.vy-=(g.vy<0?23:17)*dt;g.y+=g.vy*dt;if(g.y<=0){g.y=0;g.air=false;if(!g.slide)play(c,'run',.12,1.05);sfx.step();}}
      if(g.slide){g.slide-=dt;if(g.slide<=0){g.slide=0;if(!g.over)play(c,g.air?'jump1':'run',.16,1.05);}}
      if(c.cur==c.A.run)c.A.run.timeScale=.62+g.sp*.042;
      if(!g.air&&!g.slide&&g.sp>4){g.stepT+=dt*g.sp*.29;if(g.stepT>1){g.stepT=0;sfx.step();}}
      r.position.set(g.x,g.y,g.z);r.rotation.set(0,Math.PI-g.lean*1.1,0);r.rotation.z=-g.lean*.35;r.visible=!(g.inv>0&&!g.over&&(t*12|0)%2);
      spawn();
      for(const i of items){if(i.dead)continue;const dz=i.z-g.z;
        if(i.k=='plus'){i.o.rotation.y=t*2.6+i.z*.3;if(Math.abs(dz)<.75&&Math.abs(i.o.position.x-g.x)<.85&&Math.abs(i.y-(g.y+.85))<1.05){i.dead=1;g.coins++;$('coins').textContent=g.coins;sfx.coin(g.coins);}}
        else if(i.k=='gate'){if(g.q&&dz>0&&!i.used){i.used=1;const n=clamp(Math.round(g.x/LANE),-1,1)+1,ok=i.order[n]==0,li=$('q').querySelectorAll('li');li[i.order.indexOf(0)].classList.add('ok');if(ok){g.coins+=10;hud();sfx.ok();say('إجابة صحيحة. '+DEMO.why,2600);}else{li[n].classList.add('no');sfx.no();say(DEMO.why,2800);hurt();}setTimeout(()=>$('q').classList.remove('on'),1700);g.q=null;}}
        else if(!g.inv&&!g.over){const h=i.k=='bed'?1.05:i.k=='cart'?.45:.22,w=i.k=='high'||i.k=='low'?.95:.86;if(Math.abs(dz)<h&&Math.abs(i.o.position.x-g.x)<w){const safe=i.k=='low'?g.y>.42:i.k=='high'?g.slide>0:i.k=='cart'?g.y>1.15:false;if(!safe){hurt();}}}}
      items=items.filter(i=>{if(i.dead||i.z>g.z+7){free(i);return false;}return true;});
      if(g.q){const n=clamp(Math.round(g.x/LANE),-1,1)+1;$('q').querySelectorAll('li').forEach((l,j)=>l.classList.toggle('on',j==n));}
      $('dist').textContent=(g.run|0)+' m';
      for(const m of mods)if(m.position.z-g.z>MOD*.8){m.position.z-=NMOD*MOD;}
    }
    const w=innerWidth<innerHeight;g.shake=Math.max(0,g.shake-dt);const sh=g.shake*.25;
    cp.set(g.x*.72+Math.sin(t*61)*sh,(w?2.55:2.25)+g.y*.25+Math.cos(t*53)*sh,g.z+(w?4.15:3.9));ct.set(g.x*.82,1.12+g.y*.2,g.z-4.5);
    key.position.set(g.x+2.2,7,g.z+4.2);key.target.position.set(g.x*.5,0,g.z-3);rim.position.set(-3.5,3.4,g.z-5);rim.target.position.set(g.x,1,g.z);
    S.userData.end.position.z=g.z-73;S.userData.cat.position.z=g.z-22;dust.position.z=Math.round(g.z/30)*30*0+g.z;
  }
  const k=camSnap?99:mode=='run'?14:5;if(camSnap){cam.position.copy(cp);look.copy(ct);camSnap=false;}else{cam.position.x=damp(cam.position.x,cp.x,7,dt);cam.position.y=damp(cam.position.y,cp.y,7,dt);cam.position.z=mode=='run'?cp.z+(cam.position.z-cp.z)*Math.exp(-6*dt)-0:damp(cam.position.z,cp.z,4,dt);look.x=damp(look.x,ct.x,8,dt);look.y=damp(look.y,ct.y,8,dt);look.z=damp(look.z,ct.z,k,dt);}
  if(mode=='run'){cam.position.z=G.z+(cam.position.z-cp.z>8?8:0)+(cp.z-G.z)+clamp(cam.position.z-cp.z,-1.2,1.2)*.2;look.z=ct.z;}
  cam.lookAt(look);cam.updateMatrixWorld();
  if(dust){dust.position.y=Math.sin(t*.3)*.12;}
}
let last=0,slow=0,frames=0;
function loop(now){const dt=Math.min((now-last)/1000||.016,.05);last=now;if(window.FREEZE)return;update(dt);draw();
  // تخفيض الجودة تلقائيًا على الأجهزة البطيئة
  if(mode=='run'&&!Q.has('hq')){frames++;slow+=dt;if(frames==70){const f=slow/70;if(f>.024){if(dpr>1.3){dpr=Math.max(1.25,dpr*.75);size();}else if(reflOn.value){reflOn.value=0;}else if(dpr>.8){dpr=.8;size();}}frames=0;slow=0;}}}
function draw(){mirror();R.render(S,cam);}
window.DBG={update,draw,start,sel,act,R,S,cam,get G(){return G;},get items(){return items;},chars,play,gate};
boot().catch(e=>{console.error(e);$('load').append('تعذّر التحميل، حدّث الصفحة.');});
