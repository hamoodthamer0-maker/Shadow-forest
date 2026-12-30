const http=require('http'),fs=require('fs'),crypto=require('crypto'),W=require('./world.js');
const rooms={},id=n=>crypto.randomBytes(n).toString('hex');
const DB=process.env.DB||__dirname+'/users.json',users=Object.assign(Object.create(null),fs.existsSync(DB)?JSON.parse(fs.readFileSync(DB)):{}),save=()=>fs.writeFileSync(DB,JSON.stringify(users)),PRICE=[0,0,0,0,0,0,100,250,600];
const byAuth=a=>a&&Object.values(users).find(u=>u.auth===a),pub=u=>({name:u.name,orbs:u.orbs,own:u.own,skin:u.skin}),hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
function api(path,d){const key=String(d.name||'').toLowerCase(),pass=String(d.pass||'');let u;
 if(path==='register'){if(!/^[\p{L}\p{N}_]{3,16}$/u.test(d.name||'')||pass.length<6)return{e:'اسم من 3 إلى 16 حرفاً وكلمة مرور من 6 على الأقل'};if(users[key])return{e:'الاسم مستخدم'};const salt=id(16);u=users[key]={name:d.name,salt,hash:hash(pass,salt),orbs:0,own:[0,1,2,3,4,5],skin:0}}
 else if(path==='login'){u=users[key];if(!u||u.hash!==hash(pass,u.salt))return{e:'الاسم أو كلمة المرور خطأ'}}
 else{u=byAuth(d.auth);if(!u)return{e:'سجّل الدخول'};if(path==='buy'){const i=d.i;if(!Number.isInteger(i)||!(i in PRICE))return{e:'؟'};if(!u.own.includes(i)){if(u.orbs<PRICE[i])return{e:'رصيدك لا يكفي'};u.orbs-=PRICE[i];u.own.push(i)}u.skin=i;save()}return{user:pub(u)}}
 u.auth=id(24);save();return{auth:u.auth,user:pub(u)}}
const srv=http.createServer((q,s)=>{if(q.method==='POST'){let b='';q.on('data',x=>{b+=x;if(b.length>2000)q.destroy()});q.on('end',()=>{let r;try{r=api(q.url.slice(5),JSON.parse(b))}catch(e){r={e:'طلب غير صالح'}}s.writeHead(200,{'content-type':'application/json'});s.end(JSON.stringify(r))});return}const f={'/':'index.html','/world.js':'world.js','/sounds.js':'sounds.js'}[q.url.split('?')[0]];if(!f){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':(f.endsWith('js')?'text/javascript':'text/html')+';charset=utf-8'});s.end(fs.readFileSync(__dirname+'/'+f))});
function send(p,o){if(!p.sock)return;const b=Buffer.from(JSON.stringify(o)),n=b.length;p.sock.write(Buffer.concat([Buffer.from(n<126?[129,n]:[129,126,n>>8,n&255]),b]))}
const lobby=r=>r.players.forEach(p=>send(p,{t:'room',code:r.code,id:p.id,token:p.token,host:p===r.players[0],n:r.players.length,names:r.players.map(x=>x.name),on:r.on}));
const SOL=[...W.TREES.map(([x,z])=>({x,z,r:.75})),...W.GEN.map(([x,z])=>({x,z,r:1}))];
function start(r,ai){r.on=true;r.over=null;r.paid=false;r.gens=[0,0,0,0,0];const m=ai?-1:Math.random()*r.players.length|0;r.bot=ai?{id:'ai',name:'الظل',m:true,alive:true,x:0,z:-38,yaw:0,skin:0,cool:6,mv:false,tick:0}:null;r.players.forEach((p,i)=>Object.assign(p,{m:i===m,alive:true,out:false,x:i===m?0:i-4,z:i===m?-38:30,stam:1,k:{},cool:3}));lobby(r)}
function handle(c,d){let r=c.r,p=c.p;
 if(!p){const u=byAuth(d.auth);if(!u)return send(c,{t:'err',e:'سجّل الدخول أولاً'});if(d.t==='create'){let code;do code=id(2).toUpperCase();while(rooms[code]);r=rooms[code]={code,players:[],on:false}}else r=rooms[String(d.code).toUpperCase()];
  if(!r)return send(c,{t:'err',e:'رمز الغرفة غير صحيح'});
  p=r.players.find(x=>x.name===u.name);
  if(!p){if(r.on||r.players.length>=8)return send(c,{t:'err',e:'الغرفة ممتلئة أو بدأت'});p={id:id(3),token:id(12),k:{},name:u.name,skin:u.skin};r.players.push(p)}
  p.sock=c.sock;p.gone=0;c.r=r;c.p=p;return lobby(r)}
 if(d.t==='start'&&p===r.players[0]&&(d.ai||r.players.length>1)&&(!r.on||r.over))start(r,!!d.ai);
 if(d.t==='in')p.k={f:Math.sign(d.f)||0,s:Math.sign(d.s)||0,run:!!d.run,duck:!!d.duck,e:!!d.e,yaw:+d.yaw||0}}
srv.on('upgrade',(q,sock)=>{const a=crypto.createHash('sha1').update(q.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
 sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+a+'\r\n\r\n');
 const c={sock};let buf=Buffer.alloc(0);
 sock.on('data',x=>{buf=Buffer.concat([buf,x]);while(buf.length>=6){let n=buf[1]&127,o=2;if(n===126){n=buf.readUInt16BE(2);o=4}if(n>2000||(buf[0]&15)===8)return sock.destroy();if(buf.length<o+4+n)return;
  const k=buf.subarray(o,o+4),m=Buffer.from(buf.subarray(o+4,o+4+n)).map((v,i)=>v^k[i%4]);buf=buf.subarray(o+4+n);try{handle(c,JSON.parse(m.toString()))}catch(e){}}});
 sock.on('error',()=>{});sock.on('close',()=>{if(c.p&&c.p.sock===sock){c.p.sock=null;c.p.gone=Date.now()}})});
setInterval(()=>{const dt=.05;for(const r of Object.values(rooms)){
 if(r.players.every(p=>!p.sock&&Date.now()-p.gone>60000)){delete rooms[r.code];continue}
 if(!r.on){const n=r.players.length;r.players=r.players.filter(p=>p.sock);if(n!==r.players.length)lobby(r);continue}
 const open=r.gens.every(g=>g>=1);
 if(!r.over){for(const p of r.players){if(!p.alive||p.out)continue;if(!p.sock){if(Date.now()-p.gone>60000)p.alive=false;p.k={};}
   const k=p.k,f=k.f||0,s=k.s||0,y=k.yaw||0,run=k.run&&!k.duck&&p.stam>.05&&(f||s);p.stam=Math.max(0,Math.min(1,p.stam+(run?-.25:.15)*dt));
   const v=(p.m?(run?6:4.6):k.duck?2:run?6.5:4)*dt/(Math.hypot(f,s)||1);W.walk(p,(-Math.sin(y)*f+Math.cos(y)*s)*v,(-Math.cos(y)*f-Math.sin(y)*s)*v);
   p.yaw=y;p.mv=!!(f||s);p.duck=!!k.duck;
   if(!p.m){W.GEN.forEach(([x,z],i)=>{if(k.e&&Math.hypot(p.x-x,p.z-z)<2.4)r.gens[i]=Math.min(1,r.gens[i]+dt/6)});if(open&&p.z<-41.5&&Math.abs(p.x)<2.5)p.out=true}}
  const h=r.bot||r.players.find(p=>p.m);h.cool-=dt;
  if(r.bot){const t=r.players.filter(p=>p.alive&&!p.out).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];h.mv=!!t&&h.cool<0;
   if(h.mv){if(h.tick--<=0){h.tick=5;h.way=Math.hypot(t.x-h.x,t.z-h.z)>1.5&&W.nav(h,t,SOL)||t}
    const dx=h.way.x-h.x,dz=h.way.z-h.z,l=Math.hypot(dx,dz)||1,v=(3.6+r.gens.filter(g=>g>=1).length*.3)*dt;W.walk(h,dx/l*v,dz/l*v);h.yaw=Math.atan2(-dx,-dz)}}for(const p of r.players)if(!p.m&&p.alive&&!p.out&&h.alive&&h.cool<0&&Math.hypot(p.x-h.x,p.z-h.z)<1.3){p.alive=false;h.cool=2}
  if(!r.players.some(p=>!p.m&&p.alive&&!p.out))r.over=r.players.some(p=>p.out)?'survivors':'monster';
  else if(!h.alive)r.over='survivors'}
 if(r.over&&!r.paid){r.paid=true;for(const p of r.players){const u=users[p.name.toLowerCase()];if(u&&(p.m?r.over==='monster':p.out))u.orbs+=50}save()}
 const list=[...r.players,...(r.bot?[r.bot]:[])].map(({id,x,z,yaw,m,alive,out,mv,duck,stam,name,skin})=>({id,x,z,yaw,m,alive,out,mv,duck,stam,name,skin}));
 r.players.forEach(p=>send(p,{t:'s',players:list,gens:r.gens,over:r.over,host:p===r.players[0]}))}},50);
srv.listen(process.env.PORT||8080,()=>console.log('http://localhost:'+(process.env.PORT||8080)));
