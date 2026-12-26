const db=new (require('node:sqlite').DatabaseSync)(process.env.DB_PATH||'inventory.db'),crypto=require('crypto'),fs=require('fs'),sessions=new Map(),token=()=>crypto.randomBytes(24).toString('hex')
db.exec('CREATE TABLE IF NOT EXISTS store(id INTEGER PRIMARY KEY,content TEXT)')
const check=(v,msg='Action unavailable. Refresh and try again.')=>{if(!v)throw Error(msg)}
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex')
const existing=db.prepare('SELECT content FROM store WHERE id=1').get()
const initial=existing?JSON.parse(existing.content):{users:[],items:[],requests:[],logs:[]}
if(!initial.users.length){
 const verifier=process.env.INIT_ADMIN||fs.readFileSync('.env','utf8').trim().replace('INIT_ADMIN=','')
 const [salt,h]=verifier.split(':')
 check(/^[a-f0-9]{48}$/.test(salt)&&/^[a-f0-9]{64}$/.test(h),'Missing administrator configuration')
 initial.users.push({id:'ADMIN001',name:'USTP Inventory Administrator',role:'Admin',salt,hash:h,reset:true})
}
if(!initial.seeded){
 if(!initial.items.length&&!initial.requests.length){
 const groups=[
 ['Equipment','Computer Lab','Desktop Computer|Laptop|Projector|Printer|Monitor|Keyboard|Mouse|Electric Fan|Air Conditioner|Extension Wire|Speaker|Microphone|AVR|Router|Scanner'],
 ['Furniture','Classroom','Student Chair|Teacher’s Table|Office Chair|Whiteboard|Cabinet'],
 ['Office Supplies','Stockroom','Bond Paper|Ballpen|Whiteboard Marker|Eraser|Stapler|Staple Wire|Printer Ink|Folder|Envelope']]
 for(const [category,location,names] of groups){
 const supply=category==='Office Supplies'
 names.split('|').forEach((name,n)=>initial.items.push({name,category,location,department:'USTP Jasaan',serial:'',supplier:'',date:'',cost:0,min:supply?3:0,code:token().slice(0,16),kind:supply?'Supply':'Equipment',qty:supply?[10,24,12,6,4,10,5,20,25][n]:1,status:'Available',sample:true}))
 }
 }
 initial.seeded=true
 db.prepare('INSERT OR REPLACE INTO store VALUES(1,?)').run(JSON.stringify(initial))
}

require('http').createServer(async(req,res)=>{
const send=x=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x))}
res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY')
try{
if(req.method==='GET'&&['/','/logo.png'].includes(req.url)){let img=req.url!='/';res.setHeader('Content-Type',img?'image/png':'text/html;charset=utf-8');return res.end(fs.readFileSync(img?'logo.png':'index.html'))}
check(req.method==='POST'&&req.url==='/api'&&req.headers.host==='127.0.0.1:3389'&&(!req.headers.origin||req.headers.origin==='http://127.0.0.1:3389')&&req.headers['content-type']==='application/json')
let raw='';req.setEncoding('utf8');for await(const c of req){raw+=c;check(raw.length<500000)}
const f=JSON.parse(raw),{a,id,pw}=f
const state=JSON.parse(db.prepare('SELECT content FROM store WHERE id=1').get()?.content||'{"users":[],"items":[],"requests":[],"logs":[]}')
const {users,items,requests,logs}=state,setup=!users.length,now=new Date().toISOString(),today=new Date(Date.now()+28800000).toISOString().slice(0,10)
let key=req.headers.cookie?.match(/(?:^|; )ustpinv=([a-f0-9]+)/)?.[1],me=users.find(x=>x.id===sessions.get(key))
const field=(k,optional=false)=>{let v=String(f[k]??'').trim();check((optional||v)&&v.length<=250,'Check '+k);return v}
const save=()=>db.prepare('INSERT OR REPLACE INTO store VALUES(1,?)').run(JSON.stringify(state))
const log=(msg,who=me.id,item='')=>logs.unshift({msg,who,item,by:me.id,now})
if(a==='logout'){sessions.delete(key);return send({setup})}
if(me?.reset&&!['password','login','state'].includes(a))return send({error:'Change your temporary password first.'})
function profileFields(){
 const email=field('email',true),phone=field('phone',true)
 check(!email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid work email.')
 check(!phone||(/^[+\d() .-]+$/.test(phone)&&phone.length<=25&&/^\d{7,15}$/.test(phone.replace(/\D/g,''))),'Enter a contact number with 7 to 15 digits.')
 return {department:field('department',true),position:field('position',true),office:field('office',true),email,phone}
}
if(a==='faculty'){
check(me?.role==='Admin')
check(typeof id==='string'&&/^[\w-]{2,32}$/.test(id)&&!users.some(u=>u.id.toLowerCase()===id.toLowerCase()),'Use a unique employee ID.')
check(typeof pw==='string'&&pw.length>=12&&pw.length<=128,'Use 12–128 password characters.')
const salt=token();users.push({id,...profileFields(),name:field('name'),role:setup?'Admin':'Faculty',salt,hash:hash(pw,salt)})
if(!setup)log('Faculty account created',id)
save()
}
if(a==='login'){
me=users.find(u=>u.id===id)
check(me&&typeof pw==='string'&&hash(pw,me.salt)===me.hash,'Incorrect employee ID or password.')
sessions.delete(key);key=token();sessions.set(key,id);res.setHeader('Set-Cookie','ustpinv='+key+'; HttpOnly; SameSite=Strict; Path=/')}
if(!me)return send({setup})
const admin=me.role==='Admin',r=requests.find(x=>x.key===f.ticket),i=items.find(x=>x.code===(r?r.code:f.code))
const num=k=>{let n=Number(f[k]);check(Number.isInteger(n)&&n>=0&&n<=1000000,'Check quantity');return n}
const cost=()=>{check(/^\d{1,9}(\.\d{1,2})?$/.test(f.cost),'Check cost');return Math.round(f.cost*100)}
const image=()=>{check(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.photo)&&f.photo.length<400000,'Invalid photo');return f.photo}
if(me.reset&&a!=='password')return send({me:{reset:true,role:me.role}})
if(a==='profile'){
 Object.assign(me,{name:field('name'),...profileFields()})
 log('Employee profile updated')
}
if(a==='photo')me.photo=image()
if(a==='password'){check(typeof pw==='string'&&pw!==f.old&&hash(f.old,me.salt)===me.hash&&pw.length>=12&&pw.length<=128,'Check current password and new password length.');me.reset=false;me.salt=token();me.hash=hash(pw,me.salt);for(let [k,v] of sessions)if(v===me.id&&k!==key)sessions.delete(k);log('Password changed')}
if(['add','edit'].includes(a)){
check(admin)
const details={name:field('name'),category:field('category'),location:field('location'),department:field('department'),serial:field('serial',true),supplier:field('supplier',true),date:field('date'),cost:cost(),min:num('min')}
if(f.photo)details.photo=image()
if(a==='edit'){check(i);Object.assign(i,details);if(f.verified==='yes')i.sample=false;log('Updated '+i.name,me.id,i.code)}
else{check(['Equipment','Supply'].includes(f.kind));const code=token().slice(0,16)
items.unshift({...details,code,kind:f.kind,qty:f.kind==='Supply'?num('qty'):1,status:'Available'})
log('Added '+details.name,me.id,code)}
}
if(a==='stock'){check(admin&&i?.kind==='Supply');const n=num('qty')*(f.direction==='In'?1:-1);check(n&&i.qty+n>=0,'Insufficient stock or invalid quantity.');i.qty+=n;log(i.name+' '+f.direction+' '+Math.abs(n)+' · '+field('note'),me.id,i.code)}
if(a==='condition'){
check(admin&&i?.kind==='Equipment'&&i.status!=='Borrowed'&&['Available','Damaged','Under repair','Missing','Disposed','Archived'].includes(f.status))
i.status=f.status;log(i.name+' · '+i.status+' · '+field('note')+' · PHP '+cost()/100,me.id,i.code)}
if(a==='request'||a==='damage'){
check(!admin&&i&&!['Archived','Disposed'].includes(i.status))
const type=a==='damage'?'Damage':i.kind
if(type!=='Damage')check(i.status==='Available','Item unavailable')
const qty=type==='Supply'?num('qty'):1
check(type!=='Supply'||qty>0&&qty<=i.qty,'Insufficient stock')
if(type==='Equipment')check(/^\d{4}-\d\d-\d\d$/.test(f.due)&&f.due>=today,'Select today or a later date.')
check(!requests.some(x=>x.who===me.id&&x.code===i.code&&x.type===type&&x.status==='Pending'),'Already requested.')
requests.unshift({key:token(),code:i.code,who:me.id,type,qty,due:type==='Equipment'?f.due:'',note:field('note'),photo:f.photo?image():'',status:'Pending',now})
log(type+' request · '+i.name,me.id,i.code)}
if(a==='decision'){
check(r&&i)
const next=f.next
if(next==='Return requested'){check(!admin&&r.who===me.id&&r.status==='Released'&&r.type==='Equipment')}
else{
check(admin)
if(r.status==='Pending'){
check(next==='Rejected'||next===(r.type==='Damage'?'Reviewed':'Released'))
if(next==='Released'){check(i.status==='Available'&&i.qty>=r.qty,'Item unavailable.');if(r.type==='Supply')i.qty-=r.qty;else i.status='Borrowed'}
if(next==='Reviewed'&&i.status==='Available'&&i.kind==='Equipment')i.status='Damaged'
}else{check(r.status==='Return requested'&&['Returned','Returned damaged'].includes(next));i.status=next==='Returned'?'Available':'Damaged'}
}
r.status=next;r.remark=field('remark',true);log(i.name+' · '+next+' × '+r.qty+' '+r.remark,r.who,i.code)}
if(a!=='state'&&a!=='login')save()
const safe=({name,id,role})=>({name,id,role})
send({me:{...safe(me),photo:me.photo,department:me.department,position:me.position,office:me.office,email:me.email,phone:me.phone},users:admin?users.map(safe):[],items:admin?items:items.map(({cost,supplier,serial,...rest})=>rest),requests:requests.filter(x=>admin||x.who===me.id),logs:logs.filter(x=>admin||x.who===me.id),today})
}catch(e){send({error:e.message})}
}).listen(3389,process.env.BIND_ADDRESS||'127.0.0.1',()=>console.log('Open http://127.0.0.1:3389'))
