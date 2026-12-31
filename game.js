/* اللعبة: الجولة والأسئلة والقلوب والشاشات. الشكل في look/look.js، والأسئلة في ملفات questions*.js */
import {createLook} from './look/look.js?v=3';
const $=id=>document.getElementById(id),BANKS=window.BANKS,LET=['أ','ب','ج'],LC=['#1d8a91','#ffc93c','#c94f7c'],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const TIME=30,SLOW=3,HEARTS=3,JUMP=.69,SLIDE=.78,BACK=3; // مدة السؤال، سرعة الجري أثناءه، القلوب، القفزة، الانزلاق، وبعد كم سؤال يرجع الخطأ
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const el=(t,p={},...c)=>{const e=document.createElement(t);for(const k in p)k in e?e[k]=p[k]:e.setAttribute(k,p[k]);e.append(...c);return e;};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,mem=(k,v)=>{try{if(v===undefined)return localStorage[k];localStorage[k]=v;}catch{}};
/* كلام الورقة */
const SAY={near:['قربت منك!','ما ذاكرت هذي؟','سجّلتها عليك','ترجع لك بعد شوي'],last:['باقي لك قلب واحد!','جهّز قلمك'],lose:['نشوفك الدور الثاني','قلت لك ذاكر!','موعدنا الترم الجاي'],win:['غلبتني هالمرة','ذاكرت من وراي؟','طيب، أشوفك بالفاينل']};
/* المادة المختارة: من الرابط (#اسم-البنك)، ثم آخر اختيار، ثم أول مادة. لكل مادة تقدّم محفوظ وحده */
let B,KEY,save;const subject=b=>{B=b;KEY='runquiz:'+B.id;save={ok:{},best:0};try{save=JSON.parse(localStorage[KEY])||save;}catch{}mem('rqBank',B.id);};
{let id=location.hash.slice(1);if(!BANKS.some(b=>b.id==id))id=mem('rqBank');subject(BANKS.find(b=>b.id==id)||BANKS[0]);}
const store=()=>mem(KEY,JSON.stringify(save));

/* ---------- الصوت ---------- */
let AC,mute=mem('rqMute')==1;
const tone=(f,t=.12,v=.1,type='triangle',at=0,to=f)=>{if(mute||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+t);};
const noise=(t,v,f,at=0,q=.8)=>{if(mute||!AC)return;const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*t|0,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2;const F=AC.createBiquadFilter(),g=AC.createGain();F.type='bandpass';F.frequency.value=f;F.Q.value=q;g.gain.value=v;n.buffer=b;n.connect(F).connect(g).connect(AC.destination);n.start(AC.currentTime+at);};
const snd={ok(n=1){[523,659,784].forEach((f,i)=>tone(f*2**(Math.min(n-1,4)/12),.2,.1,'triangle',i*.08));},no(){tone(196,.3,.07,'sawtooth',0,150);tone(147,.35,.07,'sawtooth',.14,110);},coin(n){tone(880*2**((n%6)/12),.08,.05,'sine');},jump(){tone(260,.2,.07,'sine',0,520);},slide(){noise(.3,.25,900);},hit(){tone(150,.25,.16,'square',0,50);noise(.2,.4,500);},paper(){for(let i=0;i<4;i++)noise(.09,.3,2600+i*500,i*.06,1.4);},laugh(){for(let i=0;i<6;i++)tone((i%2?300:360)-i*12,.11,.09,'sawtooth',i*.14,220-i*10);},stamp(){tone(95,.28,.5,'sine',0,38);noise(.16,.9,260);},heart(){[784,988,1318].forEach((f,i)=>tone(f,.25,.08,'sine',i*.09));},win(){[523,659,784,1046,784,1046].forEach((f,i)=>tone(f,.26,.1,'triangle',i*.12));},tick(){tone(880,.07,.05);},step(){noise(.05,.10,300);}};
const wake=()=>{try{AC=AC||new(window.AudioContext||webkitAudioContext)();AC.resume();}catch{}},buzz=n=>{try{navigator.vibrate?.(n);}catch{}};

/* ---------- حالة اللعبة ---------- */
let L,T,mode='load',prev='',topic=-1,focus=mem('rqPace')!='run',who=mem('rqWho')=='f'?'f':'m';
let queue=[],total=0,done=0,first=0,missed=new Map(),seen=new Set(),tstat={},lastLane={};
const G={x:0,z:0,lane:0,y:0,vy:0,air:0,slide:0,sp:0,act:'run',hp:HEARTS,inv:0,combo:0,run:0,next:0,dist:0,score:0,pens:0,items:[],fly:[],over:'',t:0,jeer:0,stepT:0,stop:null};
let cur=null,order=[],gz=0,rush=false,left=0,tick=0,wait=0;
const show=id=>{for(const s of['menu','wide','why','stop','over','load'])$(s).hidden=s!=id;$('hud').hidden=!(id==''||id=='why'||id=='stop');};
const HEART='<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z" stroke="#10333b" stroke-width="1.800" stroke-linejoin="round"/></svg>';
function hud(ev){const h=$('hp');if(!h.children.length)h.innerHTML=HEART.repeat(HEARTS)+'<span id="streak"><i></i><i></i><i></i></span>';[...h.querySelectorAll('svg')].forEach((s,i)=>{s.classList.toggle('on',i<G.hp);s.classList.remove('lost','back');if(ev=='lost'&&i==G.hp||ev=='back'&&i==G.hp-1){void s.getBoundingClientRect();s.classList.add(ev);}});
  h.setAttribute('aria-label',`القلوب ${G.hp} من ${HEARTS}`);$('streak').hidden=G.hp>=HEARTS;[...$('streak').children].forEach((s,i)=>s.className=i<G.combo%3?'on':'');$('prog').lastElementChild.textContent=`${done} من ${total}`;$('prog').firstElementChild.style.width=total?done/total*100+'%':0;$('score').textContent=G.pens;}
function toast(s,sub){const t=$('toast');t.replaceChildren(s,...(sub?[el('small',{textContent:sub})]:[]));t.classList.remove('on');void t.offsetWidth;t.classList.add('on');}
const chips=(id,list,on,f)=>$(id).replaceChildren(...list.map(([v,s])=>el('button',{textContent:s,'aria-pressed':v===on,onclick:()=>{f(v);labels();}})));
function labels(){const all=B.questions.filter(q=>topic<0||q.t==topic).length,ok=B.questions.filter((q,k)=>(topic<0||q.t==topic)&&save.ok[k]).length,n=i=>B.questions.filter((q,k)=>(i<0||q.t==i)&&save.ok[k]).length+'/'+B.questions.filter(q=>i<0||q.t==i).length;
  $('ttl').textContent=topic<0?B.title:B.topics[topic];$('tsub').textContent=ok?`أتقنت ${ok} من ${all}`:`${all} سؤالًا`;
  chips('subj',BANKS.map(b=>[b,b.title]),B,b=>{subject(b);topic=-1;});chips('topics',[-1,...B.topics.keys()].map(i=>[i,`${i<0?'الكل':B.topics[i]} ${n(i)}`]),topic,i=>topic=i);chips('pace',[[true,'أسئلة أكثر'],[false,'جري أكثر']],focus,f=>{focus=f;mem('rqPace',f?'ask':'run');});
  for(const b of $('who').children)b.setAttribute('aria-pressed',b.dataset.w==who);$('mute').textContent=mute?'شغّل الصوت':'اكتم الصوت';$('mute').setAttribute('aria-pressed',mute);}
function menu(){mode='menu';G.over='';L.reset();clear();$('ask').hidden=true;$('stamp').hidden=true;labels();show('menu');}
function clear(){for(const o of G.items)o.free();G.items=[];for(const f of G.fly)f.o.free();G.fly=[];gate.g.visible=false;}
function start(list){queue=shuffle(list||[...B.questions.keys()].filter(i=>topic<0||B.questions[i].t==topic));if(!list)queue.sort((a,b)=>(save.ok[a]||0)-(save.ok[b]||0));total=queue.length;done=first=0;missed=new Map();seen=new Set();tstat={};G.pens=G.score=0;go();}
function go(){clear();L.reset();Object.assign(G,{x:0,z:0,lane:0,y:0,vy:0,air:0,slide:0,sp:5,act:'run',hp:HEARTS,inv:0,combo:0,run:0,next:-34,over:'',jeer:0,stop:null,dist:0});mode='run';$('stamp').hidden=true;$('ask').hidden=true;show('');hud();}

/* ---------- العوائق ---------- */
const put=(k,lane,z,y=0)=>{const o=L.spawn(k);o.x=lane*L.LANE;o.y=y;o.z=z;o.lane=lane;o.dead=o.got=0;o.ry=k=='desk'?rnd(-.12,.12):k=='books'?rnd(-.1,.1):0;G.items.push(o);return o;};
function spawn(){const a=shuffle([-1,0,1]),hard=Math.min(1,G.dist/900),jump=()=>pick(['desk','books','high']);
  const k=[Math.random()<.32?jump():'',Math.random()<.55+hard*.3?pick(['desk','books','high','cart','cart']):'',Math.random()<.45+hard*.2?pick(['cart','desk','high','books']):''];
  k.forEach((n,i)=>{if(n){put(n,a[i],G.next);if(n=='cart'&&Math.random()<.45)put('cart',a[i],G.next-1.6);}});
  const arc=k[0]=='desk'||k[0]=='books';if(!k[0]||arc)for(let i=0;i<4;i++)put('pen',a[0],G.next+2.7-i*1.8,arc?.95+[.25,.75,.75,.25][i]:.95);
  G.next-=Math.max(12,G.sp*1.25+3);}

/* ---------- مسارات الإجابة ---------- */
const gate={};
function buildGate(){const g=gate.g=new T.Group();g.visible=false;L._.S.add(g);const len=TIME*SLOW+14,cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.redraw=()=>{f(c.getContext('2d'),w,h);t.needsUpdate=true;};t.redraw();return t;};
  const fade=cv(8,256,(x,w,h)=>{const a=x.createLinearGradient(0,0,0,h);a.addColorStop(0,'#fff');a.addColorStop(.90,'#ffffffcc');a.addColorStop(1,'#fff0');x.clearRect(0,0,w,h);x.fillStyle=a;x.fillRect(0,0,w,h);}),arrow=cv(128,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=20;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(28,84);x.lineTo(64,44);x.lineTo(100,84);x.stroke();});
  const post=new T.CylinderGeometry(.075,.075,2.55,20),top=new T.BoxGeometry(1.80,.86,.16),base=new T.CylinderGeometry(.16,.18,.07,24),rope=new T.PlaneGeometry(1.5,2.2);
  gate.a=[0,1,2].map(i=>{const p=new T.Group();p.position.x=(1-i)*L.LANE;const m=new T.MeshPhysicalMaterial({color:LC[i],roughness:.42,clearcoat:.4,envMapIntensity:1.2});for(const s of[-1,1]){const a=new T.Mesh(post,m);a.position.set(s*.82,1.28,0);a.castShadow=true;const b=new T.Mesh(base,m);b.position.set(s*.82,.035,0);p.add(a,b);}const t=new T.Mesh(top,m);t.position.set(0,2.62,0);t.castShadow=true;p.add(t);
    const face=cv(256,128,(x,w,h)=>{x.fillStyle='#fffdf8';x.fillRect(0,0,w,h);x.fillStyle='#10333b';x.font='118px Lalezar,Tahoma';x.textAlign='center';x.textBaseline='middle';x.fillText(LET[i],w/2,h/2+8);}),s=new T.Mesh(new T.PlaneGeometry(1.56,.68),new T.MeshBasicMaterial({map:face,toneMapped:false}));s.position.set(0,2.62,.082);p.add(s);
    const v=new T.Mesh(rope,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.22,depthWrite:false,toneMapped:false}));v.position.set(0,1.15,0);p.add(v);
    const f=new T.Mesh(new T.PlaneGeometry(L.LANE-.10,len),new T.MeshBasicMaterial({map:fade,color:LC[i],transparent:true,opacity:.4,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));f.rotation.x=-Math.PI/2;f.position.set(0,.012,len/2);f.renderOrder=3;
    const ar=arrow.clone();ar.needsUpdate=true;ar.wrapT=T.RepeatWrapping;ar.repeat.set(1,len/3);const q=new T.Mesh(new T.PlaneGeometry(.8,len),new T.MeshBasicMaterial({map:ar,transparent:true,opacity:.85,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));q.rotation.x=-Math.PI/2;q.position.set(0,.014,len/2);q.renderOrder=4;p.add(f,q);g.add(p);return{p,m,v,f,q,s,face};});
  /* قصاصات ورق */
  const n=90,c=gate.c=new T.InstancedMesh(new T.PlaneGeometry(.085,.12),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),n);c.frustumCulled=false;c.visible=false;for(let i=0;i<n;i++)c.setColorAt(i,new T.Color(['#fffdf8','#ffc93c','#e8492c','#1d8a91','#8ccbd0'][i%5]));c.p=[...Array(n)].map(()=>({p:new T.Vector3(),v:new T.Vector3(),r:new T.Euler(),w:rnd(4,12)}));c.t=9;L._.S.add(c);}
function burst(x,y,z,n=90,pow=1){if(calm)return;const c=gate.c;c.visible=true;c.t=0;c.count=n;for(const a of c.p){a.p.set(x+rnd(-.3,.3),y,z+rnd(-.2,.2));a.v.set(rnd(-2.6,2.6)*pow,rnd(2,5.2)*pow,rnd(-2,1.6)*pow-(G.over?0:G.sp*.7));a.r.set(rnd(0,6),rnd(0,6),rnd(0,6));}}
const M4={};function confetti(dt){const c=gate.c;if(!c.visible)return;c.t+=dt;if(c.t>3){c.visible=false;return;}M4.m??=new T.Matrix4();M4.q??=new T.Quaternion();M4.s??=new T.Vector3();c.p.forEach((a,i)=>{a.v.y-=6*dt;a.v.multiplyScalar(1-1.3*dt);a.p.addScaledVector(a.v,dt);if(a.p.y<.02){a.p.y=.02;a.v.set(0,0,0);}else{a.r.x+=a.w*dt;a.r.y+=a.w*.7*dt;}const k=clamp((3-c.t)*2,0,1);c.setMatrixAt(i,M4.m.compose(a.p,M4.q.setFromEuler(a.r),M4.s.setScalar(k)));});c.instanceMatrix.needsUpdate=true;}

/* ---------- السؤال ---------- */
function askQ(){cur=queue.shift();const q=B.questions[cur],re=missed.has(cur);do order=q.o.length==2?(Math.random()<.5?[0,null,1]:[1,null,0]):shuffle([0,1,2]);while(re&&order.indexOf(q.a)==lastLane[cur]);lastLane[cur]=order.indexOf(q.a);
  mode='ask';rush=false;gz=G.z-TIME*SLOW-4;left=tick=TIME;G.vy=0;G.slide=0;clock();gate.g.visible=true;gate.g.position.z=gz;
  gate.a.forEach((a,i)=>{const on=order[i]!=null;a.p.visible=on;a.m.color.set(LC[i]);a.v.material.color.set('#fff');a.v.material.opacity=.22;a.f.visible=a.q.visible=on;});
  $('again2').hidden=!re;$('q').textContent=q.q;$('opts').replaceChildren(...order.map((o,i)=>{if(o==null)return el('button',{className:'off',tabIndex:-1});const b=el('button',{onclick:()=>{G.lane=1-i;mark();}},el('b',{textContent:LET[i]}),el('span',{textContent:q.o[o],dir:'auto'}));b.style.setProperty('--c',LC[i]);return b;}));mark();$('ask').hidden=false;$('ask').style.animation='none';void $('ask').offsetWidth;$('ask').style.animation='';}
function mark(){if(mode!='ask')return;[...$('opts').children].forEach((b,i)=>{if(order[i]==null)return;const on=1-i==G.lane;b.classList.toggle('me',on);b.setAttribute('aria-pressed',on);gate.a[i].on=on;});$('rush').disabled=order[1-G.lane]==null;}
function clock(){const n=Math.max(0,Math.ceil(left));$('sec').textContent=n;$('ask').classList.toggle('low',n<=5);$('bar').firstElementChild.style.transform=`scaleX(${Math.max(0,left/TIME)})`;if(n<tick&&n<=5&&n>0&&!rush)snd.tick();tick=n;}
const lock=()=>{if(mode=='ask'&&!rush&&order[1-G.lane]!=null&&left<TIME-.8){rush=true;$('rush').disabled=true;}}; // مهلة قصيرة حتى لا تُحسب قفزة متأخرة إجابةً
function answer(){const i=1-G.lane,q=B.questions[cur],ok=order[i]===q.a,right=order.indexOf(q.a);$('ask').hidden=true;const ts=tstat[q.t]=tstat[q.t]||[0,0],fresh=!seen.has(cur);seen.add(cur);if(fresh)ts[1]++;
  gate.a.forEach((a,k)=>{a.f.visible=a.q.visible=false;if(k==right){a.m.color.set('#0b8a5b');a.v.material.color.set('#0b8a5b');a.v.material.opacity=.35;}else if(k==i)a.m.color.set('#e0432a');});
  G.run=0;G.next=G.z-34;mode='run';
  if(ok){done++;G.combo++;if(fresh){first++;ts[0]++;}save.ok[cur]=1;G.score+=100*Math.min(G.combo,5);snd.ok(G.combo);burst(G.x,1.5,G.z-1.2,60);let sub='';const back=missed.has(cur)&&!fresh;if(G.combo%3==0&&G.hp<HEARTS){G.hp++;sub='رجع لك قلب';snd.heart();hud('back');}else hud();toast(back?'عوّضتها':G.combo>1?`صحيح ×${Math.min(G.combo,5)}`:'صحيح',sub);
    if(!queue.length)G.stop=L.setFinish(G.z,44);}
  else{G.combo=0;missed.set(cur,1);delete save.ok[cur];queue.splice(Math.min(BACK,queue.length),0,cur);lose();if(G.hp>0){mode='jeer';wait=1.15;G.jeer=.001;L.say(pick(G.hp==1?SAY.last:SAY.near));snd.no();setTimeout(()=>snd.laugh(),260);
      $('wh').textContent=G.hp==1?'باقي لك قلب واحد':'الورقة اقتربت منك';$('wq').textContent=q.q;$('wa').textContent=q.o[q.a];$('wy').textContent=q.why||'';const n=Math.min(BACK,queue.length-1);$('wr').textContent=n==0?'يرجع لك هذا السؤال الآن':n==1?'يرجع لك هذا السؤال بعد سؤال واحد':n==2?'يرجع لك هذا السؤال بعد سؤالين':`يرجع لك هذا السؤال بعد ${n} أسئلة`;}}
  store();}
function lose(){G.hp--;G.combo=0;hud('lost');$('flash').classList.remove('on');void $('flash').offsetWidth;$('flash').classList.add('on');buzz(60);if(G.hp<=0)finish('caught');}
function hurt(o){G.inv=1.6;snd.hit();G.act='hit';G.hitT=.4;if(o){G.items.splice(G.items.indexOf(o),1);G.fly.push({o,vx:(o.x-G.x||rnd(-1,1))*1.2+rnd(-1,1),vy:4.2,vz:-G.sp-2.5,w:rnd(-5,5),t:0});}lose();}
function finish(how){G.over=how;G.t=0;G.act=how;mode='over';$('ask').hidden=true;$('toast').classList.remove('on');gate.g.visible=false;for(const o of G.items)o.free();G.items=[];L.say(pick(how=='win'?SAY.win:SAY.lose));if(G.score>save.best)save.best=G.score;store();G.cue=how=='win'?[[.2,()=>snd.win()],[1.66,()=>{L._.paper.mark({t:'ناجح',c:'#0b8a5b'});snd.stamp();burst(G.x+.5,2.2,G.z,90,1.1);}],[2.0,()=>burst(G.x-.3,1.9,G.z,90,1.1)],[4.6,result]]:[[.05,()=>snd.paper()],[.65,()=>snd.tick()],[.85,()=>snd.tick()],[1.05,()=>snd.tick()],[1.83,()=>{$('stamp').hidden=false;snd.stamp();buzz([80]);}],[2.2,()=>snd.laugh()],[3.1,()=>snd.laugh()],[4.3,result]];$('hud').hidden=true;}
function result(){if(!$('over').hidden)return;G.cue=[];const win=G.over=='win',n=seen.size,pc=n?first/n:0;$('stamp').hidden=true;$('over').className='scr'+(win?' win':'');show('over');$('over').scrollTop=0;snd.paper();
  $('grade').children[1].textContent=win?first:done;$('grade').children[2].textContent=total;$('oh').textContent=win?(pc>=.9?'ممتاز':pc>=.8?'جيد جدًا':pc>=.7?'جيد':pc>=.6?'مقبول':'نجحت، وراجع أخطاءك'):'راسب، مؤقتًا';
  $('os').textContent=win?(first==total?'كلها صح من أول محاولة.':`${first} من ${total} صح من أول محاولة.`):done?`أتقنت ${done} من ${total}، وهي محفوظة لك.`:'ولا يهمك، جرّب مرة ثانية.';
  $('of').replaceChildren(...[[G.score,'النقاط'],[save.best,'أفضل نتيجة'],[G.pens,'الأقلام']].map(([a,b])=>el('div',{},el('b',{textContent:a}),b)));
  $('om').hidden=!missed.size;$('om').open=false;$('ox').open=false;$('om').firstElementChild.textContent=`أخطاؤك (${missed.size})`;$('ol').replaceChildren(...[...missed.keys()].map(k=>{const q=B.questions[k];return el('li',{},el('b',{textContent:q.q,dir:'auto'}),el('span',{textContent:q.o[q.a],dir:'auto'}),el('div',{textContent:q.why||'',dir:'auto'}));}));
  const tp=Object.entries(tstat);$('ox').hidden=tp.length<2;$('ot').replaceChildren(...tp.map(([t,[a,m]])=>{const i=el('i');i.style.width=a/m*100+'%';return el('div',{className:'tp'},el('span',{textContent:B.topics[t]}),el('div',{},i),el('span',{textContent:`${a}/${m}`}));}));
  $('again').textContent=win?'العب مرة أخرى':'أعد المحاولة';$('again').onclick=()=>{if(win)start();else{G.score=0;go();}};$('fix').hidden=!missed.size;$('fix').textContent='العب أخطائي';$('fix').onclick=()=>start([...missed.keys()]);}

/* ---------- التحكم ---------- */
const act={l(){if(G.lane>-1)G.lane--;mark();},r(){if(G.lane<1)G.lane++;mark();},u(){if(mode=='ask')return lock();if(!G.air){G.air=1e-4;G.slide=0;G.vy=5.5;snd.jump();}},d(){if(mode=='ask')return;if(G.air)G.vy=-9;if(!G.slide){G.slide=SLIDE;snd.slide();}}};
const live=()=>mode=='run'||mode=='ask',pauseG=()=>{if(live()&&!G.stop){prev=mode;mode='stop';$('ask').hidden=true;labels();show('stop');}},resume=()=>{mode=prev;show('');$('ask').hidden=mode!='ask';};
const skip=()=>{if(mode=='over'&&$('over').hidden&&G.t>(G.over=='win'?2.6:2.5))result();};
addEventListener('keydown',e=>{const d={ArrowRight:'r',ArrowLeft:'l',ArrowUp:'u',ArrowDown:'d',KeyD:'r',KeyA:'l',KeyW:'u',KeyS:'d'}[e.code],btn=e.target.closest?.('button');if(d&&live()){e.preventDefault();if(!e.repeat)act[d]();}else if(e.code=='Space'&&mode=='run'){e.preventDefault();act.u();}else if(e.code=='Enter'&&mode=='ask'&&!btn){e.preventDefault();lock();}else if(e.code=='Escape'||e.code=='KeyP')mode=='stop'?resume():pauseG();else if(e.code=='Enter'||e.code=='Space')skip();});
let sx,sy,sw=false;addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;sw=true;skip();});
addEventListener('pointermove',e=>{if(!sw||!live())return;const a=e.clientX-sx,b=e.clientY-sy;if(Math.max(Math.abs(a),Math.abs(b))<24)return;sw=false;act[Math.abs(a)>Math.abs(b)?(a>0?'r':'l'):(b<0?'u':'d')]();});
for(const k of['pointerup','pointercancel'])addEventListener(k,()=>sw=false);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseG();AC?.suspend();}else AC?.resume();});addEventListener('resize',()=>L?.resize());
$('go').onclick=()=>{wake();start();};$('open').onclick=()=>show('wide');$('close').onclick=()=>show('menu');$('cont').onclick=()=>{mode='run';G.jeer=0;G.next=G.z-34;show('');};
$('res').onclick=()=>{wake();resume();};$('quit').onclick=$('home').onclick=menu;$('pause').onclick=pauseG;$('rush').onclick=lock;$('mute').onclick=()=>{mute=!mute;mem('rqMute',+mute);labels();};
for(const b of $('who').children)b.onclick=async()=>{const w=b.dataset.w,was=b.textContent;if(w==who||b.disabled)return;b.disabled=true;b.textContent='لحظة…';try{await L.select(w);who=w;mem('rqWho',w);}catch{$('go').focus();}b.textContent=was;b.disabled=false;labels();};

/* ---------- الحلقة ---------- */
function step(dt){G.t+=dt;confetti(dt);
  for(const f of G.fly){f.t+=dt;const o=f.o;o.x+=f.vx*dt;o.y+=f.vy*dt;f.vy-=14*dt;o.z+=f.vz*dt;o.ry+=f.w*dt;if(f.t>1.1||o.y<-1){o.free();f.dead=1;}}G.fly=G.fly.filter(f=>!f.dead);
  if(mode=='over'){while(G.cue?.length&&G.t>=G.cue[0][0])G.cue.shift()[1]();G.sp=damp(G.sp,0,6,dt);G.y=Math.max(0,G.y-6*dt);if(G.stop===null)G.z-=G.sp*dt;else G.z=damp(G.z,G.stop,5,dt);G.x=damp(G.x,G.over=='win'?0:G.lane*L.LANE*.6,5,dt);return;}
  if(mode=='jeer'||mode=='why'){G.jeer+=dt;G.sp=damp(G.sp,2.6,3,dt);if(mode=='jeer'&&(wait-=dt)<=0){mode='why';show('why');$('cont').focus({preventScroll:true});}}
  else if(!live())return;
  const top=Math.min(13.5,9+G.dist/220);
  if(mode=='ask'){const d=G.z-gz;G.sp=damp(G.sp,rush?13:clamp(d/Math.max(left,.1),1,6),rush?6:3.5,dt);if(rush&&d>14)gz+=Math.min(60*dt,d-14);if(!rush){left-=dt;clock();}}
  else if(mode=='run')G.sp=damp(G.sp,G.stop!==null?Math.min(top,Math.max(3,(G.z-G.stop)*1.6)):top,G.stop!==null?4:1.8,dt);
  const dz=G.sp*dt;G.z-=dz;G.dist+=mode=='run'?dz:0;G.x=damp(G.x,(G.stop!==null&&G.z-G.stop<12?0:G.lane)*L.LANE,12,dt);G.inv=Math.max(0,G.inv-dt);G.hitT=Math.max(0,(G.hitT||0)-dt);
  if(G.air){G.air+=dt;G.y+=G.vy*dt;G.vy-=(G.vy>0?15:20)*dt;if(G.y<=0){G.y=G.air=G.vy=0;snd.step();}}if(G.slide)G.slide=Math.max(0,G.slide-dt);G.act=G.air?'jump':G.slide?'slide':G.hitT?'hit':'run';
  if(!G.air&&!G.slide){G.stepT+=dt*(.62+Math.max(G.sp,3)*.042)*3.1;if(G.stepT>1){G.stepT%=1;snd.step();}}
  for(const o of G.items){const d=o.z-G.z,near=Math.abs(o.x-G.x);if(o.kind=='pen'){if(!o.got&&Math.abs(d)<.6&&near<.75&&Math.abs(G.y+.95-o.y)<.95){o.got=1;o.dead=1;G.pens++;G.score+=5;snd.coin(G.pens);$('score').textContent=G.pens;}}
    else if(mode=='run'&&!G.inv&&d>-.45&&d<.5&&near<(o.kind=='high'?1.25:1.12)&&!((o.kind=='desk'||o.kind=='books')&&G.y>.42)&&!(o.kind=='high'&&G.slide)){hurt(o);if(mode!='run')return;break;}
    if(d>7)o.dead=1;}
  G.items=G.items.filter(o=>o.dead?(o.free(),o.got=o.dead=0,false):true);
  if(gate.g.visible){gate.g.position.z=gz;gate.a.forEach(a=>{a.f.material.opacity=damp(a.f.material.opacity,a.on?.62:.26,10,dt);a.q.material.opacity=a.on?.9:.25;a.q.material.map.offset.y-=dt*.8;});if(mode!='ask'&&gz-G.z>1.1)gate.g.visible=false;}
  if(mode=='run'){if(G.stop!==null){if(G.z-G.stop<.6){G.z=Math.max(G.z,G.stop);finish('win');}return;}
    G.run+=dt;if(G.run<(focus?3.2:11)){while(G.next>G.z-62)spawn();}else if(queue.length&&!G.items.some(o=>o.kind!='pen'&&o.z<G.z+1)&&!G.air&&!G.slide)askQ();}
  else if(mode=='ask'&&(G.z-gz<=.1||left<=0))answer();}
function draw(dt){if(!live()&&!['over','jeer','why','stop'].includes(mode))return L.frame(dt,{mode:'menu'});
  if(mode=='stop')dt=0;const chase=(HEARTS-Math.max(G.hp,1))/(HEARTS-1);L.frame(dt,{mode:'run',x:G.x,y:G.y,z:G.z,speed:G.sp,act:G.act,u:G.air?clamp(G.air/JUMP,0,1):G.slide?1-G.slide/SLIDE:0,chase,jeer:mode=='jeer'||mode=='why'?G.jeer:0,hide:mode=='ask'&&!rush||G.stop!==null&&!G.over,visible:!(G.inv>0&&!G.over&&(G.inv*12|0)%2)});}
let last=0;const loop=t=>{const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!window.HOLD){step(dt);draw(dt);}requestAnimationFrame(loop);};
createLook($('cv'),{base:'look/',ver:3,who,onProgress:p=>$('pb').style.width=p*94+6+'%'}).then(l=>{L=l;T=l.T;buildGate();document.fonts?.load('60px Lalezar','أبج').then(()=>gate.a.forEach(a=>a.face.redraw())).catch(()=>{});menu();requestAnimationFrame(loop);window.READY=1;window.DBG={step,draw,G,L,act,answer,start,menu,result,lock,finish,gate,get mode(){return mode;},right:()=>1-order.indexOf(B.questions[cur].a),wrong:()=>1-order.findIndex((o,i)=>o!=null&&o!=B.questions[cur].a),set:l=>{G.lane=l;mark();},get left(){return left;},set left(v){left=v;},get queue(){return queue;},get cur(){return cur;},get missed(){return missed;}};}).catch(e=>{console.error(e);$('lerr').textContent='تعذّر تحميل اللعبة. حدّث الصفحة أو جرّب متصفحًا آخر.';});
