/* ورقة الاختبار: ورقة مرنة تنثني وترفرف، بوجه يتغير وأطراف مطاطية */
import * as T from './three.js';
const PI=Math.PI,sin=Math.sin,cos=Math.cos,clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp,ss=T.MathUtils.smoothstep,damp=T.MathUtils.damp;
const INK='#1b1233',PAP='#fef6ea',RED='#ee4b2f',W=1.12,H=1.50,NX=14,NY=20,Y0=.60,TH=.02;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const write=(g,s,x,y,px,c)=>{g.fillStyle=c;g.font=px+'px Lalezar,Tahoma';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';g.fillText(s,x,y);};
const sheet=(g,w,h)=>{g.fillStyle=PAP;g.fillRect(0,0,w,h);g.fillStyle='#cfc9e8';for(let y=92;y<h-20;y+=40)g.fillRect(24,y,w-48,5);g.fillStyle='#f3b7ab';g.fillRect(w-46,0,3,h);write(g,'ورقة الاختبار',w/2,48,62,INK);};
/* الوجوه. كلها من وجه محمد المعتمد: حواجب مائلة وعينان واسعتان وأسنان مثلثة */
const FACE={
  angry:{brow:1,eye:1,pup:22,mouth:'teeth',open:1},
  growl:{brow:1.15,eye:.92,pup:20,mouth:'teeth',open:.55},
  laugh:{brow:.75,eye:0,mouth:'laugh',open:1},
  laugh2:{brow:.55,eye:0,mouth:'laugh',open:.62},
  smug:{brow:.8,eye:.55,pup:22,mouth:'smirk'},
  shock:{brow:-.5,eye:1.12,pup:12,mouth:'o'},
  sad:{brow:-1,eye:.9,pup:24,mouth:'frown',tear:1}
};
function face(g,w,h,f,stamp){
  sheet(g,w,h);const cx=w/2,K=INK;g.lineCap='round';g.lineJoin='round';
  for(const s of[-1,1]){const x=cx+s*78,y=206;
    if(!f.eye){g.lineWidth=17;g.strokeStyle=K;g.beginPath();g.arc(x,y+22,42,PI*1.12,PI*1.88);g.stroke();}
    else{const R=54*f.eye;g.save();if(f.mouth=='smirk'){g.beginPath();g.rect(x-70,y-4,140,80);g.clip();}
      g.beginPath();g.arc(x,y,R,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=9;g.strokeStyle=K;g.stroke();const px=x-s*(f.mouth=='o'?0:6),py=y+(f.mouth=='frown'?14:f.mouth=='o'?0:8);g.beginPath();g.arc(px,py,f.pup,0,7);g.fillStyle='#f0603e';g.fill();g.beginPath();g.arc(px,py,f.pup*.42,0,7);g.fillStyle=K;g.fill();g.beginPath();g.arc(px+f.pup*.35,py-f.pup*.4,f.pup*.26,0,7);g.fillStyle='#fff';g.fill();g.restore();
      if(f.mouth=='smirk'){g.lineWidth=11;g.strokeStyle=K;g.beginPath();g.moveTo(x-54,y-4);g.lineTo(x+54,y-4);g.stroke();}}
    const b=f.brow,oy=y-65+(f.brow<0?-22:0)+(f.eye?0:-4),a=29*b;
    if(b>0&&f.eye>.8){g.save();g.beginPath();g.moveTo(x+s*74,60);g.lineTo(x+s*74,oy-a);g.lineTo(x-s*54,oy+a);g.lineTo(x-s*54,60);g.clip();g.fillStyle=PAP;g.fillRect(x-64,138,128,50);g.restore();}
    g.lineWidth=23;g.lineCap='butt';g.strokeStyle=K;g.beginPath();g.moveTo(x+s*70,oy-a);g.lineTo(x-s*50,oy+a);g.stroke();
    if(f.tear&&s>0){g.fillStyle='#6cc3e8';g.beginPath();g.moveTo(x+26,y+52);g.bezierCurveTo(x+52,y+92,x+44,y+112,x+26,y+112);g.bezierCurveTo(x+8,y+112,x,y+92,x+26,y+52);g.fill();}}
  const m=f.mouth;
  if(m=='teeth'||m=='laugh'){const o=f.open,L=m=='laugh'?56:74,top=m=='laugh'?296:302,bot=mix(360,456,o);
    g.fillStyle=K;g.beginPath();g.moveTo(L,top);g.quadraticCurveTo(cx,top-(m=='laugh'?-10:18),w-L,top);g.quadraticCurveTo(w-L-4,bot-4,cx,bot);g.quadraticCurveTo(L+4,bot-4,L,top);g.fill();
    g.save();g.clip();if(m=='laugh'){g.fillStyle='#e8553f';g.beginPath();g.ellipse(cx,bot+4,92,54*o+14,0,0,7);g.fill();}
    /* الأسنان تتبع خط الشفة وتبدأ من فوقه فلا يظهر بينهما فراغ */g.fillStyle=PAP;const n=7,wd=(w-L*2-10)/n,bow=m=='laugh'?-5:9,len=(bot-top)*(m=='laugh'?.36:.40);for(let i=0;i<n;i++){const x=L+5+i*wd,lip=u=>top-bow*4*u*(1-u),y0=lip(i/n),y1=lip((i+1)/n),k=.74+.26*sin((i+.5)/n*PI);g.beginPath();g.moveTo(x,y0-14);g.lineTo(x+wd,y1-14);g.lineTo(x+wd,y1+3);g.lineTo(x+wd/2,(y0+y1)/2+len*k);g.lineTo(x,y0+3);g.fill();}g.restore();}
  else if(m=='smirk'){g.lineWidth=15;g.strokeStyle=K;g.beginPath();g.moveTo(112,352);g.quadraticCurveTo(cx+20,400,w-88,318);g.stroke();g.fillStyle='#fff';g.lineWidth=7;g.beginPath();g.moveTo(w-150,357);g.lineTo(w-128,395);g.lineTo(w-112,340);g.closePath();g.fill();g.stroke();}
  else if(m=='o'){g.fillStyle=K;g.beginPath();g.ellipse(cx,372,50,66,0,0,7);g.fill();g.fillStyle='#e8553f';g.beginPath();g.ellipse(cx,410,30,20,0,0,7);g.fill();}
  else if(m=='frown'){g.lineWidth=16;g.strokeStyle=K;g.beginPath();g.moveTo(98,398);g.quadraticCurveTo(cx-40,322,cx,350);g.quadraticCurveTo(cx+44,322,w-98,398);g.stroke();}
  if(stamp){g.save();g.translate(cx+8,418);g.rotate(-.2);g.globalAlpha=.93;g.strokeStyle=g.fillStyle=stamp.c;g.lineWidth=11;g.beginPath();g.roundRect(-118,-48,236,96,18);g.fillStyle=PAP;g.fill();g.stroke();write(g,stamp.t,0,6,84,stamp.c);g.restore();}
}
function back(g,w,h){sheet(g,w,h);for(let i=0;i<4;i++){const y=118+i*80;g.fillStyle=INK;g.fillRect(150,y,190,12);for(let j=0;j<3;j++){g.beginPath();g.arc(326-j*66,y+40,12,0,7);g.fillStyle=j==i%3?'#f0603e':'#fff';g.fill();g.lineWidth=5;g.strokeStyle=INK;g.stroke();}}
  g.strokeStyle=RED;g.lineWidth=9;g.beginPath();g.ellipse(82,430,52,46,-.2,0,6.6);g.stroke();write(g,'؟',82,436,78,RED);}
export class Paper{
  constructor(){
    const r=this.root=new T.Group();this.t=0;this.ph=0;this.p={lean:0,curl:0,flut:.3,squash:0,twist:0,belly:0,by:0,roll:0};this.q={...this.p};
    /* الورقة: وجهان وحافة في شبكة واحدة */
    const n=(NX+1)*(NY+1),rim=2*(NX+NY),N=n*2+rim*2,pos=new Float32Array(N*3),uv=new Float32Array(N*2),ix=[[],[],[]],id=(i,j)=>j*(NX+1)+i;
    for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const k=id(i,j);uv.set([i/NX,j/NY],k*2);uv.set([1-i/NX,j/NY],(n+k)*2);}
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=id(i,j),b=id(i+1,j),c=id(i,j+1),d=id(i+1,j+1);ix[0].push(a,b,d,a,d,c);ix[1].push(n+a,n+d,n+b,n+a,n+c,n+d);}
    const loop=[];for(let i=0;i<NX;i++)loop.push(id(i,0));for(let j=0;j<NY;j++)loop.push(id(NX,j));for(let i=NX;i>0;i--)loop.push(id(i,NY));for(let j=NY;j>0;j--)loop.push(id(0,j));
    for(let i=0;i<rim;i++){const k=(i+1)%rim,a=n*2+i*2,b=n*2+k*2;ix[2].push(a,a+1,b,b,a+1,b+1);}this.loop=loop;
    const g=this.g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setIndex(ix.flat());let o=0;ix.forEach((a,i)=>{g.addGroup(o,a.length,i);o+=a.length;});this.n=n;
    this.tex={};const mk=f=>{const c=canvas(384,512),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.redraw=()=>{f(c.getContext('2d'),384,512);t.needsUpdate=true;};t.redraw();return t;};this.mk=mk;
    for(const k in FACE)this.tex[k]=mk((g,w,h)=>face(g,w,h,FACE[k],k=='sad'&&this.stampOn));this.backT=mk(back);
    const pm=map=>new T.MeshStandardMaterial({map,roughness:.86,envMapIntensity:1.05});
    this.front=pm(this.tex.angry);this.expr='angry';const m=new T.Mesh(g,[this.front,pm(this.backT),new T.MeshStandardMaterial({color:'#e9dcc4',roughness:.9})]);m.castShadow=true;m.frustumCulled=false;this.body=new T.Group();this.body.add(m);r.add(this.body);
    document.fonts?.load('60px Lalezar','اختبار').then(()=>{for(const k in this.tex)this.tex[k].redraw();this.backT.redraw();}).catch(()=>{});
    /* الأطراف */
    const dark=new T.MeshStandardMaterial({color:'#10333b',roughness:.55}),glove=new T.MeshStandardMaterial({color:'#fffaf0',roughness:.6}),shoe=new T.MeshPhysicalMaterial({color:RED,roughness:.35,clearcoat:.5}),sole=new T.MeshStandardMaterial({color:'#fff8ec',roughness:.7});
    this.sh=[0,1].map(()=>{const q=new T.Mesh(new T.SphereGeometry(.047,14,10),dark);q.castShadow=true;r.add(q);return q;});this.limb=[0,1,2,3].map(i=>this.hose(dark,i<2?.046:.056));this.mats={dark,glove,shoe,sole};
    const add=(p,geo,mt,x,y,z,sx=1,sy=1,sz=1)=>{const a=new T.Mesh(geo,mt);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.castShadow=true;p.add(a);return a;},sp=new T.SphereGeometry(1,20,14),cap=new T.CapsuleGeometry(.034,.075,6,12);
    this.hand=[-1,1].map(s=>{const h=new T.Group();add(h,sp,glove,0,.05,0,.085,.092,.055);h.f=[-1,0,1].map(k=>{const f=new T.Group();f.position.set(k*.05,.11,0);f.rotation.z=-k*.28;add(f,cap,glove,0,.045,0);h.add(f);return f;});h.th=new T.Group();h.th.position.set(-s*.07,.04,.01);h.th.rotation.z=s*1.0;add(h.th,cap,glove,0,.04,0);h.add(h.th);add(h,new T.TorusGeometry(.052,.02,10,20),glove,0,-.03,0).rotation.x=PI/2;r.add(h);return h;});
    this.foot=[-1,1].map(()=>{const f=new T.Group();add(f,sp,glove,0,.062,.055,.062,.050,.125);add(f,new T.CylinderGeometry(.058,.055,.13,18),glove,0,.115,-.022);r.add(f);return f;});
    this.shoe=[-1,1].map(()=>{const f=new T.Group();add(f,sp,shoe,0,.075,.075,.098,.075,.165);add(f,sp,shoe,0,.115,-.02,.078,.075,.085);add(f,new T.CylinderGeometry(1,1,1,24),sole,0,.018,.065,.105,.036,.185);add(f,new T.TorusGeometry(.058,.02,10,20),sole,0,.175,-.025).rotation.x=PI/2;for(const k of[0,1])add(f,new T.CapsuleGeometry(.009,.07,4,8),sole,0,.128+.018*(1-k),.06+k*.05).rotation.z=PI/2;r.add(f);return f;});
    /* القلم الأحمر والختم */
    const pen=this.pen=new T.Group();add(pen,new T.CylinderGeometry(.036,.036,.5,16),shoe,0,0,0);add(pen,new T.ConeGeometry(.036,.1,16),sole,0,.30,0);add(pen,new T.ConeGeometry(.013,.036,10),dark,0,.335,0);add(pen,new T.CylinderGeometry(.04,.04,.14,16),dark,0,-.2,0);pen.position.set(.13,.085,.055);pen.rotation.z=-1.30;this.hand[1].add(pen);
    const st=this.stamp=new T.Group(),wood=new T.MeshPhysicalMaterial({color:'#b9763f',roughness:.4,clearcoat:.5});add(st,new T.LatheGeometry([[0,.34],[.05,.335],[.075,.29],[.06,.24],[.032,.2],[.034,.12],[.07,.06],[.1,.04]].map(a=>new T.Vector2(...a)),28),wood,0,0,0);add(st,new T.BoxGeometry(.50,.19,.30),shoe,0,-.02,0);add(st,new T.BoxGeometry(.52,.035,.32),wood,0,-.13,0);const lab=new T.MeshStandardMaterial({map:this.mk((g,w,h)=>{g.fillStyle='#ee4b2f';g.fillRect(0,0,w,h);g.save();g.scale(1,h/w*(.46/.17));write(g,'راسب',w/2,w*.17/.46/2+10,150,'#fffaf0');g.restore();}),roughness:.5});for(const k of[0,1])add(st,new T.PlaneGeometry(.46,.17),lab,0,-.02,k?-.152:.152).rotation.y=k*PI;st.scale.setScalar(1.5);st.position.set(0,.57,.0);st.rotation.x=PI;st.visible=false;this.hand[0].add(st);
    this.A=[new T.Vector3(-.6,.8,.3),new T.Vector3(.6,.8,.3)];this.F=[new T.Vector3(-.22,0,0),new T.Vector3(.22,0,0)];this.R=[0,0];this.hr=[new T.Euler(),new T.Euler()];this.grip=[0,1];
    this.worn=[1,1];this.SR=[0,0];this.S=[new T.Vector3(),new T.Vector3()];this.tv=new T.Vector3();this.act='run';this.st=0;this.update(.001,{act:'idle'});
  }
  hose(m,r){const S=12,C=10,g=new T.BufferGeometry(),ix=[];for(let i=0;i<S;i++)for(let j=0;j<C;j++){const a=i*C+j,b=i*C+(j+1)%C;ix.push(a,b,a+C,b,b+C,a+C);}g.setAttribute('position',new T.BufferAttribute(new Float32Array((S+1)*C*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array((S+1)*C*3),3));g.setIndex(ix);const o=new T.Mesh(g,m);o.castShadow=true;o.frustumCulled=false;this.root.add(o);o.S=S;o.C=C;o.r=r;return o;}
  /* خرطوم من a إلى b يمر قرب c */
  /* كم يلزم أن تتقدم النقطة أمام الورقة حتى لا تدخل فيها (0 إذا كانت خارج حدودها) */
  gap(p,r){const b=this.body,l=(this.gv??=new T.Vector3()).copy(p).sub(b.position).applyEuler(this.ge??=new T.Euler()),o=this.go??=[0,0,0];let u=l.x/(W/2),v=l.y/H;for(let i=0;i<3;i++){this.surf(clamp(u,-1.2,1.2),clamp(v,-.1,1.1),o);u+=(l.x-o[0])/(W/2);v+=(l.y-o[1])/H;}
    const e=(1-ss(Math.abs(u),1+r*1.2,1.16+r*1.8))*ss(v,-.14-r,-.02-r*.6)*(1-ss(v,1.02+r*.5,1.14+r));return Math.max(0,o[2]+r+TH+.012-l.z)*e;}
  bend(o,a,b,c,free){const P=o.geometry.attributes.position.array,N=o.geometry.attributes.normal.array,p=new T.Vector3(),t=new T.Vector3(),n=new T.Vector3(0,0,1),x=new T.Vector3();for(let i=0;i<=o.S;i++){const u=i/o.S,v=1-u;p.set(0,0,0).addScaledVector(a,v*v).addScaledVector(c,2*u*v).addScaledVector(b,u*u);if(free)p.z+=this.gap(p,o.r)*ss(u,0,.16);t.set(0,0,0).addScaledVector(a,-2*v).addScaledVector(c,2*(v-u)).addScaledVector(b,2*u).normalize();x.crossVectors(t,n);if(x.lengthSq()<1e-6)x.set(1,0,0);x.normalize();n.crossVectors(x,t).normalize();for(let j=0;j<o.C;j++){const h=j/o.C*2*PI,k=(i*o.C+j)*3,s=sin(h),e=cos(h);for(let q=0;q<3;q++){const d=x.getComponent(q)*e+n.getComponent(q)*s;N[k+q]=d;P[k+q]=p.getComponent(q)+d*o.r;}}}o.geometry.attributes.position.needsUpdate=o.geometry.attributes.normal.needsUpdate=true;}
  /* شكل الورقة عند نقطة (u من -1 إلى 1، v من 0 إلى 1) */
  surf(u,v,o){const q=this.q,t=this.t,s=1-q.squash*.32,wx=1+q.squash*.16;const fl=q.flut*(.10*sin(v*4.6-t*13+u*.8)*v+.035*sin(v*9-t*21-u*2)*v),b=v-.12;
    let x=u*W/2*wx,y=v*H*s,z=-q.lean*.62*v*v*.9+fl-q.belly*(1-u*u)*sin(v*PI)*.16-.05*u*u;
    const c=q.curl*Math.pow(Math.abs(u),3)*Math.pow(v,5);z+=-c*.42;y-=Math.abs(c)*.16;const dc=ss(u*.7+v,1.42,1.72);z+=dc*.16*sin(dc*2.2);y-=dc*.10;x-=dc*.09;
    const a=q.twist*b,ca=cos(a),sa=sin(a);o[0]=x*ca+z*sa;o[1]=y;o[2]=z*ca-x*sa;return o;}
  shape(){const n=this.n,P=this.g.attributes.position.array,Nr=this.g.attributes.normal.array,p=[0,0,0],a=[0,0,0],b=[0,0,0],e=.02;
    for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const k=j*(NX+1)+i,u=i/NX*2-1,v=j/NY;this.surf(u,v,p);this.surf(u+e,v,a);this.surf(u,v+e,b);const ax=a[0]-p[0],ay=a[1]-p[1],az=a[2]-p[2],bx=b[0]-p[0],by=b[1]-p[1],bz=b[2]-p[2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      for(const[o,s]of[[k*3,1],[(n+k)*3,-1]]){P[o]=p[0]+nx*TH*s;P[o+1]=p[1]+ny*TH*s;P[o+2]=p[2]+nz*TH*s;Nr[o]=nx*s;Nr[o+1]=ny*s;Nr[o+2]=nz*s;}}
    const L=this.loop,m=L.length;for(let i=0;i<m;i++){const k=L[i],o=(n*2+i*2)*3,i0=k%(NX+1),j0=(k/(NX+1))|0,ox=i0==0?-1:i0==NX?1:0,oy=j0==0?-1:j0==NY?1:0;for(let q=0;q<3;q++){P[o+q]=P[k*3+q];P[o+3+q]=P[(n+k)*3+q];}for(const w of[0,3]){Nr[o+w]=ox;Nr[o+w+1]=oy;Nr[o+w+2]=0;}}
    this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true;}
  look(k){if(k==this.expr)return;this.expr=k;this.front.map=this.tex[k];}
  mark(s){this.stampOn=s;this.tex.sad.redraw();}
  /* نقطة على الورقة بإحداثيات الشخصية */
  at(u,v,o){const p=this.surf(u,v,[0,0,0]);o.set(p[0],p[1],p[2]).applyEuler(this.body.rotation).add(this.body.position);return o;}
  update(dt,s={}){const act=s.act||'run',sp=s.speed||0;this.t+=dt;if(act!=this.act){this.act=act;this.st=0;}else this.st+=dt;const st=this.st,t=this.t,p=this.p,A=this.A,F=this.F,R=this.R;let k=14,hk=16,fk=22;
    const talk=(a,b,hz=7)=>this.look(((t*hz)|0)%2?a:b);this.pen.visible=true;this.stamp.visible=false;if(act!='shoes')this.worn[0]=this.worn[1]=1;p.roll=0;p.twist=0;p.belly=0;p.squash=0;p.curl=.1;p.by=0;this.grip[0]=.25;this.grip[1]=1;this.hr[1].set(0,0,-.3);this.hr[0].set(0,0,.3);
    if(act=='run'){this.ph+=dt*(4.6+Math.max(sp,3)*.72);const f=this.ph,amp=.42;for(const i of[0,1]){const a=f+i*PI;F[i].set((i?1:-1)*.2,Math.max(0,sin(a))*.34,cos(a)*amp);R[i]=sin(a)>0?.75*sin(a)+(cos(a)>.5?-.4:0):0;}
      p.by=Math.abs(sin(f))*.07;p.squash=.22*Math.pow(Math.abs(cos(f)),6);p.lean=.62;p.flut=.75;p.curl=.62;p.twist=sin(f)*.16;p.roll=sin(f)*.035;
      const reach=s.near||0;A[0].set(-.42-.08*sin(f),1.32+sin(f*2)*.05+reach*.1,.62+reach*.32+sin(f)*.09);A[1].set(.72+sin(f)*.05,1.62+sin(f*2+1)*.10,.30-sin(f)*.12);this.hr[0].set(1.25,0,.15);this.hr[1].set(.5,0,-.35);this.grip[0]=.1+.4*(.5+.5*sin(f*2));hk=22;
      const sl=s.slip||0,hop=s.hop||0;if(sl>.01){const m=(v,x,y,z)=>v.lerp(this.tv.set(x,y,z),sl);p.lean*=1-sl;p.twist*=1-sl;p.flut=mix(p.flut,.12,sl);p.curl*=1-sl*.8;p.roll=0;for(const i of[0,1]){const a=f+i*PI;m(F[i],-cos(a)*.30*s.dir,Math.max(0,sin(a))*.3,(i?1:-1)*.07);R[i]*=1-sl;}m(A[0],-.60,1.02,.10);m(A[1],.62,1.08,.10);this.hr[0].set(0,0,mix(.15,0,sl));this.hr[1].set(mix(.5,0,sl),0,mix(-.35,1.2,sl));}
      if(hop>.02){const q=Math.min(1,hop*1.6)*(1-sl);F[0].lerp(this.tv.set(-.22,.20,-.24),q);F[1].lerp(this.tv.set(.22,.10,.20),q);R[0]=mix(R[0],.7,q);R[1]=mix(R[1],-.2,q);p.squash=mix(p.squash,-.12,q);A[0].y+=.18*q;A[1].y+=.15*q;}
      if(s.jeer){talk('laugh','laugh2',5);p.belly=.25*sin(t*15);}else this.look((t%5)<1?'growl':'angry');}
    else if(act=='idle'){for(const i of[0,1]){F[i].set((i?1:-1)*.24,0,0);R[i]=0;}const w=sin(t*2.1);p.lean=-.18+w*.05;p.flut=.10;p.curl=.18+.05*w;p.squash=.03+.03*w;p.twist=sin(t*.9)*.12;p.roll=sin(t*.9)*.03;if((t*1.4%1)<.5)F[0].y=0,R[0]=-.35*Math.max(0,sin((t*1.4%1)*PI*4));
      const c=t%7,up=ss(c,3.9,4.4)*(1-ss(c,6.4,6.9));A[0].set(mix(-.64,-.80,up),mix(.86,1.22,up)+.015*w,mix(.05,.40,up));this.hr[0].set(mix(0,.5,up),0,mix(-1.5,.12,up));this.grip[0]=mix(.9,.25+.65*(.5+.5*sin(c*9)),up); // يد على الخاصرة، ثم تنادي بأصابعها
      A[1].set(.80+.03*sin(t*2.6),1.10+.03*sin(t*5.2),.32);this.hr[1].set(.35,0,-.05+.30*sin(t*2.6));this.look((t%10)>8?'smug':'angry');}
    else if(act=='shoes'){ // تلبس جزمتها: ترفع الفردة، تشدّها على القدم، وتضرب الأرض
      this.pen.visible=st>4.3;p.flut=.08;p.curl=.2;p.lean=-.05;let on=-1;for(const i of[0,1]){const sg=i?1:-1,u=(st-.35-i*1.9)/1.8,S=this.S[i];F[i].set(sg*.24,0,0);R[i]=0;this.worn[i]=u>.70?1:0;
          if(u<=0){S.set(sg*.42,0,.42);continue;}if(u<1)on=i;const l=ss(u,.22,.45),d=1-ss(u,.78,.88),tug=u>.45&&u<.70?sin(u*75):0,push=ss(u,.52,.70);
          F[i].set(sg*mix(.24,.17,l*d),.40*l*d,.36*l*d);R[i]=-.55*l*d;S.set(sg*mix(.42,.17,l),mix(0,.36,l)+.02*tug,mix(.42,mix(.66,.37,push),l));this.SR[i]=-.55*l;
          if(u<.80){for(const h of[0,1]){const hs=h?1:-1;A[h].set(S.x+hs*.125,S.y+.17,S.z+.02);this.hr[h].set(2.3-.3*l,0,-hs*.25);this.grip[h]=.55;}p.lean=.30+.12*tug*.5;p.squash=.10*(1-l)+.05*Math.abs(tug);p.roll=-sg*.07*l+.02*tug;}
          else if(u<1){p.squash=.30*Math.exp(-(u-.86)*14)*(u>.86);p.by=u<.86?.04:0;}}
      if(on<0||(st-.35-on*1.9)/1.8>=.80){A[0].set(-.72,.95,.2);A[1].set(.72,.95,.2);this.hr[0].set(.2,0,.4);this.hr[1].set(.2,0,-.4);this.grip[1]=.3;}
      const v=on<0?1:(st-.35-on*1.9)/1.8;this.look(v>.45&&v<.72?'growl':v>=.72?'smug':'angry');}
    else if(act=='caught'){ // يقفز بجانبه، يرفع الختم فوق رأسه، يضربه ضربة واحدة، ثم يضحك
      const land=.42,H=s.head||(this.H0??=new T.Vector3(-1.15,1.75,.1)),IM=1.12;for(const i of[0,1]){F[i].set((i?1:-1)*.25,0,0);R[i]=0;}p.lean=-.1;p.flut=.10;p.curl=.2;this.pen.visible=false;
      this.stamp.visible=st>.30;const g=ss(st,.30,.62);this.stamp.scale.setScalar(.01+1.49*g*(1+.25*sin(g*PI)));this.hr[0].set(0,0,PI);this.grip[0]=1;this.grip[1]=.8;A[1].set(.66,.92,.14);this.hr[1].set(0,0,1.4);
      if(st<land){p.squash=-.28;p.lean=.5;F[0].set(-.3,.05,.18);F[1].set(.3,.12,-.12);A[0].set(-.85,2.2,.25);A[1].set(.72,1.75,.3);this.hr[1].set(0,0,-.3);this.look('angry');fk=30;}
      else if(st<IM-.12){const c=ss(st,.5,.95);p.squash=.4*Math.exp(-(st-land)*9)-.14*c;A[0].copy(H);A[0].y+=1.12+.24*c;p.roll=-.06*c;this.look('smug');hk=14;}
      else if(st<1.55){A[0].copy(H);A[0].y+=.73;hk=st<IM?46:40;p.roll=.13;p.squash=.16;k=26;this.look('growl');}
      else{talk('laugh','laugh2',5);const h=Math.abs(sin(t*8)),c=ss(st,1.55,1.95);A[0].copy(H);A[0].y+=.73+.62*c+.03*h;hk=10;p.lean=-.30-.1*h;p.squash=.14*h;p.belly=-.5+.3*h;p.by=.03*h;p.curl=.45*h;A[1].set(.30,.98,.42);this.hr[1].set(.2,0,1.35);this.grip[1]=.3;F[1].y=.05*h;R[1]=-.25*h;}}
    else if(act=='win'){ // يصل متعبًا، يُختم عليه «ناجح»، فينكمش
      const go=s.moving;if(go){this.ph+=dt*12;const f=this.ph;for(const i of[0,1]){const a=f+i*PI;F[i].set((i?1:-1)*.2,Math.max(0,sin(a))*.26,cos(a)*.3);R[i]=sin(a)*.5;}p.lean=.5;p.flut=.5;A[0].set(-.6,1.0,.4);A[1].set(.6,1.0,.4);this.look('growl');}
      else{for(const i of[0,1]){F[i].set((i?1:-1)*.26,0,0);R[i]=0;}p.flut=.05;this.pen.visible=st<1.6;
        if(st<1.65){const w=sin(t*9);p.lean=.42+.06*w;p.squash=.12+.06*w;A[0].set(-.32,.62,.20);A[1].set(.32,.62,.20);this.look('shock');}
        else{const e=Math.exp(-(st-1.65)*7);p.squash=.24+.5*e;p.lean=.30-.9*e;p.belly=.35+e;p.curl=-.75;p.twist=sin(t*1.6)*.06;A[0].set(-.50,.40+.02*sin(t*3),.10);A[1].set(.50,.40,.10);this.hr[0].set(PI,0,0);this.hr[1].set(PI,0,0);this.grip[0]=this.grip[1]=.2;this.look('sad');}}}
    const q=this.q,e=(r)=>1-Math.exp(-r*dt);for(const n in p)q[n]+=(p[n]-q[n])*e(n=='squash'||n=='by'?28:k);
    const b=this.body;b.position.set(0,Y0+q.by-Math.max(0,q.squash)*.14,0);b.rotation.set(q.lean*.30,0,q.roll);(this.ge??=new T.Euler()).set(-b.rotation.x,0,-b.rotation.z,'ZYX');this.shape();
    const v=new T.Vector3(),c=new T.Vector3();for(const i of[0,1]){const sg=i?1:-1,h=this.hand[i];h.pos=h.pos||A[i].clone();h.pos.lerp(A[i],e(hk));h.position.copy(h.pos);h.e=h.e||{x:0,y:0,z:0};const E=this.hr[i];for(const a of'xyz')h.e[a]+=(E[a]-h.e[a])*e(hk);h.rotation.set(h.e.x,h.e.y,h.e.z);const gr=h.gr=mix(h.gr??0,this.grip[i],e(hk));h.f.forEach(f=>f.rotation.x=gr*1.75);h.th.rotation.x=gr*.9;
      {const P=[[0,.05,0,.10],[0,.17,gr*.06,.055]];if(i&&this.pen.visible)for(const y of[-.27,0,.34]){const w=this.tv.set(0,y,0).applyEuler(this.pen.rotation).add(this.pen.position);P.push([w.x,w.y,w.z,.045]);}let m=0;for(const a of P)m=Math.max(m,this.gap(this.tv.set(a[0],a[1],a[2]).applyEuler(h.rotation).add(h.position),a[3]));h.push=mix(h.push||0,m,m>(h.push||0)?1:e(14));h.position.z+=h.push;}
      this.at(sg*1.0,.56,v);c.copy(v).add(h.position).multiplyScalar(.5);const d=v.distanceTo(h.position),sag=Math.sqrt(Math.max(0,.82*.82-d*d))*.62;c.x+=sg*sag*.75;c.y-=sag*.75;c.z-=sag*.25;this.sh[i].position.copy(v);this.bend(this.limb[i],v,h.position,c,true);
      const f=this.foot[i];f.pos=f.pos||F[i].clone();f.pos.lerp(F[i],e(fk));f.position.copy(f.pos);f.rotation.x=f.rx=mix(f.rx||0,R[i],e(fk));{const o=this.shoe[i];if(this.worn[i]){o.position.copy(f.position);o.rotation.x=f.rx;}else{o.position.lerp(this.S[i],e(20));o.rotation.x=mix(o.rotation.x,this.SR[i],e(20));}}v.set(sg*.24,.02,0).applyEuler(b.rotation).add(b.position);const an=new T.Vector3(0,.17,-.03).applyEuler(f.rotation).add(f.position);c.copy(v).add(an).multiplyScalar(.5);const l=v.distanceTo(an),kn=Math.sqrt(Math.max(0,.52*.52-l*l))*.8;c.z+=kn+.03;this.bend(this.limb[2+i],v,an,c);}
  }
}
