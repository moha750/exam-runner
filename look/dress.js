/* الزي السعودي: ثوب وغترة، وتنورة. صفوف تلتصق بالقميص أو العظام، وصفوف قماش حرة تُحسب حركتها هنا وتصطدم بالساقين والكتفين */
import * as T from './three.js';
import {buf} from './char.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),F32=s=>buf(s,Float32Array);
class Cloth{ // شبكة نقاط بأطوال ثابتة (Position based dynamics)
  constructor(g,o){Object.assign(this,o);const{nc,nr,cl,sim}=g,n=nc*nr;this.nc=nc;this.nr=nr;this.sim=sim;this.n=n;this.x=new Float32Array(n*3);this.q=new Float32Array(n*3);this.p0=new Float32Array(sim*nc*3);this.p1=new Float32Array(sim*nc*3);
    const P=g.P,D=(a,b)=>Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]),C=[],id=(r,c)=>r*nc+(cl?(c+nc)%nc:c),add=(r,c,r2,c2,k,s=1)=>{if(r2>=nr||!cl&&(c2<0||c2>=nc))return;const a=id(r,c),b=id(r2,c2);if(Math.min(r,r2)<sim&&Math.max(r,r2)<sim)return;C.push([a,b,D(a,b)*s,k]);};
    for(let r=sim-1;r<nr;r++)for(let c=0;c<nc;c++){add(r,c,r+1,c,1);if(r>=sim)add(r,c,r,c+1,this.kh??.7);add(r,c,r+1,c+1,.22);add(r,c,r+1,c-1,.22);add(r,c,r+2,c,this.kb??.12);if(r>=sim)add(r,c,r,c+2,this.kb??.12);}
    this.ci=new Uint16Array(C.length*2);this.cl=new Float32Array(C.length);this.ck=new Float32Array(C.length);C.forEach((c,i)=>{this.ci[i*2]=c[0];this.ci[i*2+1]=c[1];this.cl[i]=c[2];this.ck[i]=c[3];});
    this.len=new Float32Array(n);for(let r=sim;r<nr;r++)for(let c=0;c<nc;c++)this.len[id(r,c)]=this.len[id(r-1,c)]+D(id(r,c),id(r-1,c));this.t=0;this.d0=new Float32Array(nc*3);for(let c=0;c<nc;c++){const i=((nr-1)*nc+c)*3,l=Math.hypot(P[i]-this.mid[0],P[i+2]-this.mid[1])||1;this.d0[c*3]=(P[i]-this.mid[0])/l;this.d0[c*3+2]=(P[i+2]-this.mid[1])/l;}this.d=this.d0.slice();}
  reset(P){this.x.set(P);this.q.set(P);this.p0.set(P.subarray(0,this.p0.length));}
  /* caps: [ax,ay,az,ra,bx,by,bz,rb]* قبل وبعد */
  step(h,u,cp,wind,shift){const{x,q,ci,cl,ck,nc,sim,n,p0,p1,len}=this,S=sim*nc*3,N=n*3,d=this.damp??.965;this.t+=h;
    for(let i=0;i<S;i++)x[i]=q[i]=p0[i]+(p1[i]-p0[i])*u;
    const g=-9.8*h*h*(this.grav??1),t=this.t;for(let i=S;i<N;i+=3){const c=(i/3)%nc,w=wind*h*h*(1+.55*Math.sin(t*8.5+c*.35-i*.004)),e=shift;for(let k=0;k<3;k++){const v=(x[i+k]-q[i+k])*d;q[i+k]=x[i+k];x[i+k]+=clamp(v,-.09,.09)+e[k];}x[i+1]+=g;x[i+2]-=w;x[i]+=wind*h*h*.16*Math.sin(t*6.3+i*.011);}
    const I=this.it||5;for(let it=0;it<I;it++){
      for(let k=0;k<cl.length;k++){const a=ci[k*2]*3,b=ci[k*2+1]*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,wa=a<S?0:1,wb=b<S?0:1,s=(l-cl[k])/l*ck[k]/(wa+wb),fa=s*wa,fb=s*wb;x[a]+=dx*fa;x[a+1]+=dy*fa;x[a+2]+=dz*fa;x[b]-=dx*fb;x[b+1]-=dy*fb;x[b+2]-=dz*fb;}
      if((I-1-it)%2)continue;for(let c=0;c<cp.length;c+=8)this.hit(cp,c,S,N);if(this.over)this.outside(this.over,S,N);if(this.up)this.below(S,N);}
    // لا يتمدد القماش أكثر من طوله
    for(let i=S;i<N;i+=3){const a=(S-nc*3)+(i/3%nc)*3,L=len[i/3]*1.04,dx=x[i]-x[a],dy=x[i+1]-x[a+1],dz=x[i+2]-x[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l>L){const s=L/l;x[i]=x[a]+dx*s;x[i+1]=x[a+1]+dy*s;x[i+2]=x[a+2]+dz*s;}if(x[i+1]<.015)x[i+1]=.015;}}
  /* شكل موجّه: كل عمود يتبع الساق التي في جهته، فيبقى الذيل حول الساقين مهما طالت الخطوة */
  guide(k,G,S,N){const x=this.x,q=this.q;for(let i=S;i<N;i++){const d=(G[i]-x[i])*k;x[i]+=d;q[i]+=d*.55;}}
  /* الغترة تبقى تحت مستوى العقال فلا تنقلب فوق الرأس */
  below(S,N){const x=this.x,Q=this.q,u=this.up,w=S-this.nc*3;for(let i=S;i<N;i+=3){const a=w+(i/3%this.nc)*3,s=(x[i]-x[a])*u[0]+(x[i+1]-x[a+1])*u[1]+(x[i+2]-x[a+2])*u[2]+.004*((i-S)/3/this.nc|0)+.012;if(s>0)for(let k=0;k<3;k++){x[i+k]-=u[k]*s;Q[i+k]-=u[k]*s*.9;}}}
  /* القميص يبقى خارج التنورة */
  outside(o,S,N){const x=this.x,Y=o.x,nc=this.nc,D=this.d,Q=this.q;for(let i=S;i<N;i+=3){const c=(i/3)%nc,k=c*3;let b=-1,e=9;for(let r=0;r<9;r++){const m=(r*nc+c)*3,v=Math.abs(Y[m+1]-x[i+1]);if(v<e){e=v;b=m;}}if(e>.05)continue;const s=(x[i]-Y[b])*D[k]+(x[i+1]-Y[b+1])*D[k+1]+(x[i+2]-Y[b+2])*D[k+2];if(s<.014){const m=Math.min(.03,.014-s);for(let q=0;q<3;q++){x[i+q]+=D[k+q]*m;Q[i+q]+=D[k+q]*m;}}}}
  /* الاصطدام يدفع النقطة إلى جهتها من الجسم، فلا تعبر الساق من الأمام إلى الخلف */
  hit(C,c,S,N){const x=this.x,Q=this.q,nc=this.nc,D=this.d,ax=C[c],ay=C[c+1],az=C[c+2],ra=C[c+3],bx=C[c+4]-ax,by=C[c+5]-ay,bz=C[c+6]-az,rb=C[c+7],L=bx*bx+by*by+bz*bz+1e-9,Ls=Math.sqrt(L);
    for(let i=S,k=0;i<N;i+=3,k=k+3==nc*3?0:k+3){const px=x[i]-ax,py=x[i+1]-ay,pz=x[i+2]-az,t=clamp((px*bx+py*by+pz*bz)/L,0,1);let dx=px-bx*t,dy=py-by*t,dz=pz-bz*t;const r=ra+(rb-ra)*t,l=dx*dx+dy*dy+dz*dz;if(l>.16)continue;const ux=D[k],uy=D[k+1],uz=D[k+2],s=dx*ux+dy*uy+dz*uz;
      if(l<r*r){dx+=ux*r*.35;dy+=uy*r*.35;dz+=uz*r*.35;const m=r/(Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9);const X=ax+bx*t+dx*m,Y=ay+by*t+dy*m,Z=az+bz*t+dz*m;Q[i]+=(X-x[i])*.85;Q[i+1]+=(Y-x[i+1])*.85;Q[i+2]+=(Z-x[i+2])*.85;x[i]=X;x[i+1]=Y;x[i+2]=Z;}
      else if(s<0&&this.wrap&&l-s*s<r*r*.8&&Math.abs(bx*ux+by*uy+bz*uz)<.8*Ls){const m=Math.min(.05,r*.4-s);x[i]+=ux*m;x[i+1]+=uy*m;x[i+2]+=uz*m;Q[i]+=ux*m;Q[i+1]+=uy*m;Q[i+2]+=uz*m;}}}
}
/* الشماغ الأحمر: نقشة شبكية حمراء على أبيض، وحافة أغمق. الوحدة 5 سم */
let shT;const shemagh=()=>{if(shT)return shT;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fbf3ea';g.fillRect(0,0,128,128);g.fillStyle=g.strokeStyle='#c3161c';g.lineCap='butt';
  const q=(x,y)=>{g.save();g.translate(x,y);g.fillRect(-19,-19,38,38);for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(-19,-19);g.lineTo(-4,-19);g.lineTo(-19,-45);g.lineTo(-30,-45);g.closePath();g.fill();}g.restore();};for(const x of[0,128])for(const y of[0,128])q(x,y);q(64,64);
  shT=new T.CanvasTexture(c);shT.colorSpace=T.SRGBColorSpace;shT.wrapS=shT.wrapT=T.RepeatWrapping;shT.anisotropy=8;return shT;};
const shemaghUV=(g,uv)=>{const{nc,nr,P}=g,U=.05,D=(a,b)=>Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]);if(g.n=='cap'){for(let i=0;i<nc*nr;i++)uv.push(P[i*3]/U,P[i*3+2]/U);return;}if(g.n!='ghutra'){for(let i=0;i<nc*nr;i++)uv.push(0,0);return;}
  const mid=(nr>>1)*nc,V=new Float32Array(nc),us=[0];for(let c=1;c<nc;c++)us.push(us[c-1]+D(mid+c,mid+c-1));for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){if(r)V[c]+=D(r*nc+c,(r-1)*nc+c);uv.push(us[c]/U,V[c]/U);}};
export class Dress{
  constructor(ch,d,who){this.c=ch;this.man=who=='man'||who=='m';this.snap=true;const G=this.G=d.g.map(g=>({...g,P:F32(g.p),J:buf(g.j),W:F32(g.w),at:buf(g.at,Uint16Array),ab:F32(g.ab),wa:F32(g.wa),of:F32(g.of)}));let n=0;const ix=[],rx=[],uv=[],col=[],k=new T.Color();
    for(const g of G){g.o=n;const m=g.nc*g.nr;n+=m;const red=g.n=='ghutra'||g.n=='cap';k.set(red?'#ffffff':g.col);for(let i=0;i<m;i++)col.push(k.r,k.g,k.b);shemaghUV(g,uv);for(let r=0;r<g.nr-1;r++)for(let c=0;c<g.nc-(g.cl?0:1);c++){const a=g.o+r*g.nc+c,b=g.o+r*g.nc+(c+1)%g.nc,e=a+g.nc,f=b+g.nc;(red?rx:ix).push(a,e,b,b,e,f);}}
    const b=this.geo=new T.BufferGeometry();this.pos=new Float32Array(n*3);this.nor=new Float32Array(n*3);b.setAttribute('position',new T.BufferAttribute(this.pos,3).setUsage(T.DynamicDrawUsage));b.setAttribute('normal',new T.BufferAttribute(this.nor,3).setUsage(T.DynamicDrawUsage));b.setAttribute('color',new T.Float32BufferAttribute(col,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.setIndex([...ix,...rx]);b.addGroup(0,ix.length,0);if(rx.length)b.addGroup(ix.length,rx.length,1);
    const mt=map=>new T.MeshPhysicalMaterial({map,vertexColors:true,roughness:.82,sheen:.25,sheenRoughness:.6,envMapIntensity:1.1,specularIntensity:.35,side:T.DoubleSide,shadowSide:T.DoubleSide}),m=this.mesh=new T.Mesh(b,rx.length?[mt(null),mt(shemagh())]:[mt(null)]);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;ch.inner.add(m);
    this.sims=G.filter(g=>g.sim<g.nr).map(g=>{const s=new Cloth(g,g.n=='ghutra'?{damp:.95,it:5,kb:.10,kh:.6,mid:[0,.04]}:{damp:.965,grav:1.35,it:6,kb:.16,kh:.75,wrap:1,mid:[0,.03]});s.g=g;return s;});{const a=this.sims.find(s=>s.g.n=='robe'),b2=this.sims.find(s=>s.g.n=='shirt');if(b2)b2.over=a;}
    this.M=ch.bones.map(()=>new T.Matrix4());this.inv=ch.mesh.skeleton.boneInverses;this.i=Object.fromEntries(ch.bones.map((b,i)=>[b.name,i]));this.rp=new T.Vector3();this.cap={};this.v=new T.Vector3();}
  bones(){const m=new T.Matrix4().copy(this.c.inner.matrixWorld).invert();this.B=this.B||this.c.bones.map(()=>new T.Matrix4());this.c.bones.forEach((b,i)=>{this.B[i].multiplyMatrices(m,b.matrixWorld);this.M[i].multiplyMatrices(this.B[i],this.inv[i]);});}
  J(n,x=0,y=0,z=0){const e=this.B[this.i[n]].elements;return[e[12]+e[0]*x+e[4]*y+e[8]*z,e[13]+e[1]*x+e[5]*y+e[9]*z,e[14]+e[2]*x+e[6]*y+e[10]*z];}
  skin(P,o,J,W,q,out,k){let X=0,Y=0,Z=0;const x=P[o],y=P[o+1],z=P[o+2];for(let a=0;a<4;a++){const w=W[q+a];if(!w)continue;const e=this.M[J[q+a]].elements;X+=w*(e[0]*x+e[4]*y+e[8]*z+e[12]);Y+=w*(e[1]*x+e[5]*y+e[9]*z+e[13]);Z+=w*(e[2]*x+e[6]*y+e[10]*z+e[14]);}out[k]=X;out[k+1]=Y;out[k+2]=Z;}
  caps(g){const big=g=='shirt'?.022:0;const o=[],add=(a,ra,b,rb)=>o.push(...a,ra,...b,rb),J=this.J.bind(this);
    if(g!='ghutra'){const s=(this.man?1:.9)+big*10;for(const k of'lr'){const h=J('thigh_'+k),n=J('calf_'+k),a=J('foot_'+k),b=J('ball_'+k);add(h,.098*s,n,.082*s);add(n,.082*s,a,.070*s);add(a,.066,b,.050);}add(J('thigh_l'),.112*s,J('thigh_r'),.112*s);const p=J('pelvis',0,.02,0);add(p,.112*s,J('spine_02'),.100*s);}
    else{const H=J('head',0,.10,.012),h2=J('head',0,.03,-.005);add(H,.121,h2,.095);add(h2,.085,J('neck_01',0,-.02,-.01),.082);for(const k of'lr'){add(J('neck_01',0,-.05,-.01),.095,J('upperarm_'+k,0,.005,0),.108);add(J('upperarm_'+k,0,.005,0),.108,J('lowerarm_'+k),.080);}
      add(J('spine_03',-.09,.15,.02),.135,J('spine_03',.09,.15,.02),.135);add(J('spine_03',-.09,.02,.02),.135,J('spine_03',.09,.02,.02),.135);}
    return Float32Array.from(o);}
  target(s){const g=s.g,P=g.P,{nc,nr,sim}=s,G=s.G??=new Float32Array(s.n*3),D=s.d,J0=this.c.d.J,I=this.i,at=(y,k,o)=>{const h=J0[I['thigh_'+k]],n=J0[I['calf_'+k]],a=J0[I['foot_'+k]],up=y>n[1],A=up?h:n,B=up?n:a,t=clamp((A[1]-y)/(A[1]-B[1]),up?-.5:0,1.15),p=this.J((up?'thigh_':'calf_')+k),q=this.J((up?'calf_':'foot_')+k);for(let i=0;i<3;i++){o[i]=p[i]+(q[i]-p[i])*t;o[i+3]=o[i]-(A[i]+(B[i]-A[i])*t);}return o;},l=[],r=[];
    for(let q=sim;q<nr;q++){const y=P[q*nc*3+1];at(y,'l',l);at(y,'r',r);for(let c=0;c<nc;c++){const k=c*3,i=(q*nc+c)*3,w=.5+.5*clamp((D[k]*(l[0]-r[0])+D[k+1]*(l[1]-r[1])*.5+D[k+2]*(l[2]-r[2]))/.24,-1,1);for(let e=0;e<3;e++)G[i+e]=P[i+e]+l[3+e]*w+r[3+e]*(1-w);}}}
  update(dt,{speed=0}={}){const c=this.c;c.root.updateMatrixWorld(true);this.bones();const gp=c.g.attributes.position.array,gj=c.g.attributes.skinIndex.array,gw=c.g.attributes.skinWeight.array,pos=this.pos,A=[0,0,0],Bb=[0,0,0],D=[0,0,0],w4=new Float32Array(4);
    const sk=(i,o)=>{for(let k=0;k<4;k++)w4[k]=gw[i*4+k]/255;let X=0,Y=0,Z=0;const x=gp[i*3],y=gp[i*3+1],z=gp[i*3+2];for(let a=0;a<4;a++){const w=w4[a];if(!w)continue;const e=this.M[gj[i*4+a]].elements;X+=w*(e[0]*x+e[4]*y+e[8]*z+e[12]);Y+=w*(e[1]*x+e[5]*y+e[9]*z+e[13]);Z+=w*(e[2]*x+e[6]*y+e[10]*z+e[14]);}o[0]=X;o[1]=Y;o[2]=Z;};
    for(const g of this.G){const n=g.nc*(this.snap?g.nr:Math.min(g.sim,g.nr));for(let i=0;i<n;i++){const k=(g.o+i)*3;this.skin(g.P,i*3,g.J,g.W,i*4,pos,k);const wa=g.wa[i];if(wa>0){sk(g.at[i*3],A);sk(g.at[i*3+1],Bb);sk(g.at[i*3+2],D);const u=g.ab[i*3],v=g.ab[i*3+1],w=g.ab[i*3+2],ax=Bb[0]-A[0],ay=Bb[1]-A[1],az=Bb[2]-A[2],bx=D[0]-A[0],by=D[1]-A[1],bz=D[2]-A[2],N3=this.n3??=[0,0,0],nx=N3[0]=ay*bz-az*by,ny=N3[1]=az*bx-ax*bz,nz=N3[2]=ax*by-ay*bx;const l=g.of[i]/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);for(let q=0;q<3;q++){const t=A[q]*u+Bb[q]*v+D[q]*w+N3[q]*l;pos[k+q]+=(t-pos[k+q])*wa;}}}}
    // القماش الحر
    c.inner.getWorldPosition(this.v);const jump=this.snap?0:this.v.y-this.rp.y,side=this.snap?0:clamp(this.v.x-this.rp.x,-.2,.2);this.rp.copy(this.v);const ry=c.root.rotation.y,sx=side*Math.cos(ry),sz=side*Math.sin(ry);
    for(const s of this.sims){const g=s.g,o=g.o*3,cur=this.caps(g.n),ns=this.snap?60:clamp(Math.ceil(dt*100),1,4),h=this.snap?.012:dt/ns;s.p1.set(pos.subarray(o,o+s.p1.length));if(this.snap){s.reset(pos.subarray(o,o+s.n*3));s.cp=cur;}const cp=new Float32Array(cur.length),sim0=s.sim*s.nc*3;if(dt<=0)continue;
      {const e=this.M[this.i[g.n=='ghutra'?'spine_03':'pelvis']].elements,a=s.d0,b=s.d;for(let k=0;k<a.length;k+=3){b[k]=e[0]*a[k]+e[8]*a[k+2];b[k+1]=e[1]*a[k]+e[9]*a[k+2];b[k+2]=e[2]*a[k]+e[10]*a[k+2];const hl=Math.hypot(b[k],b[k+2]);if(hl>.35){const y=b[k+1]*clamp((.75-hl)/.4,0,1),l=Math.hypot(hl,y);b[k]/=l;b[k+1]=y/l;b[k+2]/=l;}}}
      if(s.wrap)this.target(s);
      if(g.n=='ghutra'){const e=this.M[this.i.head].elements;s.up=[e[4],e[5],e[6]];}
      const wind=(g.n=='ghutra'?.62:.34)*speed,e=[-sx*.35/ns/ns,-clamp(jump,-.12,.12)*.30/ns/ns,-sz*.35/ns/ns];
      for(let q=1;q<=ns;q++){const u=q/ns;for(let i=0;i<cp.length;i++)cp[i]=s.cp[i]+(cur[i]-s.cp[i])*u;if(s.wrap)s.guide(s.g.n=='robe'?.03+.09*clamp(speed/6+Math.abs(this.busy||0),0,1):.02,s.G,sim0,s.n*3);s.step(h,u,cp,wind,e);}s.p0.set(s.p1);s.cp=cur;
      // تنعيم خفيف قبل الرسم
      const{nc,nr,sim}=s,x=s.x;for(let r=sim;r<nr;r++)for(let c2=0;c2<nc;c2++){const i=(r*nc+c2)*3,l=g.cl?(r*nc+(c2+nc-1)%nc)*3:c2?i-3:i,m=g.cl?(r*nc+(c2+1)%nc)*3:c2<nc-1?i+3:i,up=i-nc*3,dn=r<nr-1?i+nc*3:i;for(let k=0;k<3;k++)pos[o+i+k]=x[i+k]*.5+(x[l+k]+x[m+k])*.15+(r<nr-1?(x[up+k]+x[dn+k])*.10:x[i+k]*.2);}}
    this.snap=false;this.normals();}
  normals(){const P=this.pos,N=this.nor;for(const g of this.G){const{nc,nr,cl,o}=g;for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){const i=(o+r*nc+c)*3,a=(o+r*nc+(cl?(c+nc-1)%nc:Math.max(0,c-1)))*3,b=(o+r*nc+(cl?(c+1)%nc:Math.min(nc-1,c+1)))*3,u=(o+Math.max(0,r-1)*nc+c)*3,d=(o+Math.min(nr-1,r+1)*nc+c)*3;
      const ax=P[b]-P[a],ay=P[b+1]-P[a+1],az=P[b+2]-P[a+2],bx=P[d]-P[u],by=P[d+1]-P[u+1],bz=P[d+2]-P[u+2];let x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax;const l=Math.sqrt(x*x+y*y+z*z)||1;N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l;}}
    this.geo.attributes.position.needsUpdate=this.geo.attributes.normal.needsUpdate=true;}
}
