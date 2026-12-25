// Nube inventada para la prueba: página + Firestore (WebChannel largo) + ingreso. Datos en memoria, nada real.
const http=require('http'),fs=require('fs'),path=require('path'),url=require('url');
const P='projects/prueba-inventada/databases/(default)/documents/';
const docs=new Map();let tick=Date.now()*1000,log=[];
const ts=()=>{tick=Math.max(tick+1,Date.now()*1000);const ms=Math.floor(tick/1000);return new Date(ms).toISOString().replace('Z',String(tick%1000).padStart(3,'0')+'Z')};
const enc=v=>v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):typeof v==='string'?{stringValue:v}:v instanceof Date?{timestampValue:v.toISOString()}:Array.isArray(v)?{arrayValue:{values:v.map(enc)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,enc(x)]))}};
const dec=v=>{if(!v)return undefined;if('nullValue'in v)return null;if('booleanValue'in v)return v.booleanValue;if('integerValue'in v)return +v.integerValue;if('doubleValue'in v)return +v.doubleValue;if('stringValue'in v)return v.stringValue;if('timestampValue'in v)return new Date(v.timestampValue);if('arrayValue'in v)return (v.arrayValue.values||[]).map(dec);if('mapValue'in v)return decF(v.mapValue.fields);return undefined};
const decF=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,dec(v)]));
const nz=t=>typeof t==='string'?t.replace(/Z$/,'').padEnd(29,'0'):J(t);
const rel=n=>n.slice(P.length),J=JSON.stringify;
const seed=(p,d)=>{const t=ts();docs.set(p,{fields:enc(d).mapValue.fields,createTime:t,updateTime:t})};
const get=p=>docs.has(p)?decF(docs.get(p).fields):null;
const entra=(correo,clave)=>clave==='ClavePrueba12'?['uDueno']:null;// cualquier correo: la nube es inventada
const LECT={n:0,por:{}};
class Err extends Error{constructor(s,m){super(m||s);this.s=s}}
const permite=()=>true,lee=()=>true;
function aplicar(uid,writes){
  const T=ts(),nuevo=new Map(),res=[],cur=p=>nuevo.has(p)?nuevo.get(p):docs.get(p);
  for(const w of writes){const name=w.update?w.update.name:(w.delete||w.verify),p=rel(name),c=cur(p),pre=w.currentDocument;
    if(pre){if(pre.exists===true&&!c)throw new Err('NOT_FOUND');if(pre.exists===false&&c)throw new Err('ABORTED');if(pre.updateTime&&(!c||nz(c.updateTime)!==nz(pre.updateTime)))throw new Err('ABORTED','cambió')}
    if(w.verify){res.push({updateTime:T});continue}
    if(w.delete){if(!permite(uid,p,'delete'))throw new Err('PERMISSION_DENIED');nuevo.set(p,null);res.push({updateTime:T});continue}
    let f;if(w.updateMask){f=JSON.parse(J(c?c.fields:{}));for(const fp of w.updateMask.fieldPaths||[]){const k=fp.replace(/`/g,'').split('.');let a=w.update.fields||{};for(let i=0;i<k.length&&a;i++)a=i<k.length-1?((a[k[i]]||{}).mapValue||{}).fields:a[k[i]];let o=f;for(let i=0;i<k.length-1;i++){o[k[i]]=o[k[i]]&&o[k[i]].mapValue?o[k[i]]:{mapValue:{fields:{}}};o=o[k[i]].mapValue.fields=o[k[i]].mapValue.fields||{}}if(a===undefined)delete o[k[k.length-1]];else o[k[k.length-1]]=a}}
    else f=JSON.parse(J(w.update.fields||{}));
    const tr=[];for(const t of w.updateTransforms||[]){const k=t.fieldPath;if(t.setToServerValue){f[k]={timestampValue:T};tr.push({timestampValue:T})}
      else if(t.appendMissingElements){const v=((f[k]||{}).arrayValue||{}).values||[];for(const x of t.appendMissingElements.values||[])if(!v.some(y=>J(y)===J(x)))v.push(x);f[k]={arrayValue:{values:v}};tr.push({nullValue:null})}else throw new Err('UNIMPLEMENTED')}
    if((global.NIEGA&&global.NIEGA.test(p))||!permite(uid,p,c?'update':'create',decF(f)))throw new Err('PERMISSION_DENIED');
    nuevo.set(p,{fields:f,createTime:c?c.createTime:T,updateTime:T});res.push({updateTime:T,...(tr.length?{transformResults:tr}:{})})}
  for(const [p,d] of nuevo){if(d)docs.set(p,d);else docs.delete(p);log.push({t:Date.now(),uid,p,del:!d,d:d&&decF(d.fields)})}
  for(const s of ses.values())if(s.tipo==='Listen')s.cambio([...nuevo.keys()]);
  return {writeResults:res,commitTime:T}}
const doc=p=>({name:P+p,...docs.get(p)});
function cumple(q,p){const i=q.parent.length>P.length?rel(q.parent)+'/':'';const sq=q.structuredQuery,c=sq.from[0].collectionId;const seg=p.slice(0,p.lastIndexOf('/')+1);if(seg!==i+c+'/')return false;
  const d=get(p),v=(f)=>f.fieldPath.split('.').reduce((a,k)=>a&&a[k],d);
  const ok=w=>!w?true:w.compositeFilter?w.compositeFilter.filters.every(ok):w.fieldFilter?(w.fieldFilter.op==='EQUAL'?J(v(w.fieldFilter.field))===J(dec(w.fieldFilter.value)):w.fieldFilter.op==='GREATER_THAN_OR_EQUAL'?v(w.fieldFilter.field)!==undefined&&v(w.fieldFilter.field)>=dec(w.fieldFilter.value):(()=>{throw Error('filtro '+w.fieldFilter.op)})()):true;
  return ok(sq.where)&&(sq.orderBy||[]).every(o=>o.field.fieldPath==='__name__'||v(o.field)!==undefined)}
function consulta(q){let L=[...docs.keys()].filter(p=>cumple(q,p));const o=(q.structuredQuery.orderBy||[])[0];if(o&&o.field.fieldPath!=='__name__')L.sort((a,b)=>{const x=get(a)[o.field.fieldPath],y=get(b)[o.field.fieldPath];return (x<y?-1:x>y?1:0)*(o.direction==='DESCENDING'?-1:1)});const l=q.structuredQuery.limit;const n=l&&(l.value||l);return n?L.slice(0,n):L}
const ses=new Map();let sid=0;
class Ses{constructor(tipo,uid,dev){this.id='s'+(++sid);this.tipo=tipo;this.uid=uid;this.dev=dev;this.cola=[];this.n=0;this.espera=null;this.T=new Map();this.map=-1;ses.set(this.id,this)}
  env(o){this.cola.push([++this.n,[o]]);clearTimeout(this.tt);this.tt=setTimeout(()=>this.fluir(),5)}
  fluir(){if(this.espera&&this.cola.length){const r=this.espera;this.espera=null;const b=J(this.cola);r.end(b.length+'\n'+b)}}
  tok(){return Buffer.from(String(tick)).toString('base64')}
  recibe(m){
    if(this.tipo==='Listen'){
      if(m.addTarget){const t=m.addTarget,id=t.targetId;this.env({targetChange:{targetChangeType:'ADD',targetIds:[id]}});if(t.resumeToken||t.readTime)this.env({targetChange:{targetChangeType:'RESET',targetIds:[id]}});
        const q0=t.query?rel(t.query.parent+'/')+t.query.structuredQuery.from[0].collectionId:rel(t.documents.documents[0]);if(!lee(this.uid,q0)){LECT.negadas=(LECT.negadas||[]).concat(q0);this.env({targetChange:{targetChangeType:'REMOVE',targetIds:[id],cause:{code:7,message:'permiso'}}});return}
        const L=t.query?consulta(t.query):t.documents.documents.map(rel);LECT.n+=Math.max(1,L.length);{const k=q0+(t.query&&t.query.structuredQuery.where?' (cambios)':'');LECT.por[k]=(LECT.por[k]||0)+Math.max(1,L.length)}const v=new Set();this.T.set(id,{t,v});
        for(const p of L){if(docs.has(p)){v.add(p);this.env({documentChange:{document:doc(p),targetIds:[id]}})}else this.env({documentDelete:{document:P+p,readTime:ts(),removedTargetIds:[id]}})}
        this.env({targetChange:{targetChangeType:'CURRENT',targetIds:[id],resumeToken:this.tok(),readTime:ts()}});this.fin()}
      else if(m.removeTarget){this.T.delete(m.removeTarget);this.env({targetChange:{targetChangeType:'REMOVE',targetIds:[m.removeTarget]}})}}
    else{if(!m.writes){this.env({streamId:this.id,streamToken:this.tok()});return}
      try{const r=aplicar(this.uid,m.writes);this.env({streamToken:this.tok(),...r})}catch(e){if(!e.s)console.error(e);this.env({error:{code:e.s==='PERMISSION_DENIED'?403:e.s==='NOT_FOUND'?404:409,status:e.s||'INTERNAL',message:e.message}})}}}
  fin(){this.env({targetChange:{targetChangeType:'NO_CHANGE',targetIds:[],resumeToken:this.tok(),readTime:ts()}})}
  cambio(ps){let h=false;for(const [id,{t,v}] of this.T){const L=t.query?consulta(t.query):t.documents.documents.map(rel);
      for(const p of ps){const esta=docs.has(p)&&L.includes(p);if(esta){v.add(p);h=true;this.env({documentChange:{document:doc(p),targetIds:[id]}})}else if(v.has(p)||(!t.query&&L.includes(p))){v.delete(p);h=true;this.env(docs.has(p)?{documentRemove:{document:P+p,readTime:ts(),removedTargetIds:[id]}}:{documentDelete:{document:P+p,readTime:ts(),removedTargetIds:[id]}})}}}
    if(h)this.fin()}}
const uidDe=h=>{const m=/Bearer ([^\s]+)/.exec(h||'');if(!m)return '';try{return JSON.parse(Buffer.from(m[1].split('.')[1],'base64url')).user_id}catch(e){return ''}};
const cuerpo=r=>new Promise(ok=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>ok(b))});
const cors=(q,r)=>{r.setHeader('Access-Control-Allow-Origin',q.headers.origin||'*');r.setHeader('Access-Control-Allow-Headers',q.headers['access-control-request-headers']||'*');r.setHeader('Access-Control-Expose-Headers','X-HTTP-Session-Id');r.setHeader('Access-Control-Allow-Credentials','true');r.setHeader('Access-Control-Allow-Private-Network','true')};
async function fire(q,r,dev){cors(q,r);if(q.method==='OPTIONS')return r.end();
  const u=url.parse(q.url,true),b=q.method==='POST'?await cuerpo(q):'';
  if(u.pathname.includes('/channel')){const tipo=u.pathname.includes('/Listen/')?'Listen':'Write',Q=u.query;
    if(q.method==='POST'&&!Q.SID){const f=new URLSearchParams(b),s=new Ses(tipo,uidDe(f.get('headers')||Q['$httpHeaders']||q.headers.authorization),dev);r.setHeader('X-HTTP-Session-Id',s.id);const x=J([[0,['c',s.id,'',8,14,30000]]]);r.end(x.length+'\n'+x);mapas(s,f);return}
    const s=ses.get(Q.SID);if(!s){r.statusCode=400;return r.end('Unknown SID')}
    if(Q.TYPE==='terminate'){ses.delete(s.id);return r.end()}
    if(q.method==='POST'){const f=new URLSearchParams(b);mapas(s,f);const x=J([1,s.n,0]);return r.end(x.length+'\n'+x)}
    const aid=+Q.AID;s.cola=s.cola.filter(a=>a[0]>aid);if(s.espera){try{s.espera.end()}catch(e){}}s.espera=r;r.on('close',()=>{if(s.espera===r)s.espera=null});if(s.cola.length)s.fluir();else setTimeout(()=>{if(s.espera===r){s.cola.push([++s.n,['noop']]);s.fluir()}},20000);return}
  const uid=uidDe(q.headers.authorization),o=b?JSON.parse(b):{};r.setHeader('Content-Type','application/json');
  if(u.pathname.endsWith(':batchGet'))return r.end(J(o.documents.map(n=>docs.has(rel(n))?{found:doc(rel(n)),readTime:ts()}:{missing:n,readTime:ts()})));
  if(u.pathname.endsWith(':commit')){try{return r.end(J(aplicar(uid,o.writes||[])))}catch(e){r.statusCode=e.s==='PERMISSION_DENIED'?403:409;return r.end(J({error:{code:r.statusCode,status:e.s,message:e.message}}))}}
  console.error('sin implementar',q.method,q.url);r.statusCode=501;r.end('{}')}
function mapas(s,f){const n=+f.get('count')||0,ofs=+f.get('ofs')||0;for(let i=0;i<n;i++){if(ofs+i<=s.map)continue;s.map=ofs+i;const d=f.get('req'+i+'___data__');if(d)s.recibe(JSON.parse(d))}}
const jwt=(uid,email)=>{const e=o=>Buffer.from(J(o)).toString('base64url'),n=Math.floor(Date.now()/1000);return e({alg:'none',typ:'JWT'})+'.'+e({user_id:uid,sub:uid,email,iat:n,exp:n+3600,auth_time:n,iss:'https://securetoken.google.com/prueba-inventada',aud:'prueba-inventada'})+'.'};
async function ingreso(q,r){cors(q,r);if(q.method==='OPTIONS')return r.end();const b=await cuerpo(q);r.setHeader('Content-Type','application/json');
  if(q.url.includes('signInWithPassword')){const o=JSON.parse(b),u=entra(o.email,o.password);if(!u){r.statusCode=400;return r.end(J({error:{code:400,message:'INVALID_LOGIN_CREDENTIALS'}}))}return r.end(J({localId:u[0],email:o.email,idToken:jwt(u[0],o.email),refreshToken:u[0]+'|'+o.email,expiresIn:'3600',registered:true}))}
  if(q.url.includes('accounts:lookup')){const p=JSON.parse(Buffer.from(JSON.parse(b).idToken.split('.')[1],'base64url'));return r.end(J({users:[{localId:p.user_id,email:p.email,emailVerified:false,providerUserInfo:[],lastLoginAt:'1',createdAt:'1'}]}))}
  if(q.url.includes('/token')){const [uid,email]=new URLSearchParams(b).get('refresh_token').split('|');return r.end(J({access_token:jwt(uid,email),id_token:jwt(uid,email),refresh_token:uid+'|'+email,expires_in:'3600',user_id:uid}))}
  r.end('{}')}
const MIME={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json',webmanifest:'application/manifest+json',png:'image/png'};
// config de prueba: apunta a esta nube inventada, nunca a la real
const CFG=n=>`window.FIREBASE_CONFIG={apiKey:'prueba',authDomain:'localhost',projectId:'prueba-inventada',appId:'1:1:web:1'};
(function(){const f=firebase.initializeApp;firebase.initializeApp=function(c,n){const a=n?f.call(firebase,c,n):f.call(firebase,c);a.auth().useEmulator('http://localhost:${9100+n}',{disableWarnings:true});a.firestore().settings({host:'localhost:${8100+n}',ssl:false,experimentalForceLongPolling:true,experimentalAutoDetectLongPolling:false,merge:true});return a};
firebase.appCheck=Object.assign(()=>({activate(){window.__ac=(window.__ac||0)+1}}),{ReCaptchaEnterpriseProvider:function(){}})})();`;
module.exports=function(sitio,opt={}){
  const vivas=new Map();const corte={},V={b:'m1',v:'263'},SS={};
  const gate=(n,h)=>(q,r)=>{const c=corte[n];if(c==='muerta'){q.socket.destroy();return}if(c==='colgada')return;const k=Symbol();vivas.set(k,n+' '+q.method+' '+q.url.slice(0,60));r.on('close',()=>vivas.delete(k));h(q,r)};
  const pag=n=>(q,r)=>{let p=decodeURIComponent(url.parse(q.url).pathname);if(p==='/piloto')return cuerpo(q).then(b=>{console.log('PILOTO '+b);r.end('ok')});if(p==='/version.json'){r.setHeader('Content-Type','application/json');return r.end(J(V))}if(p==='/firebase-config.js'){r.setHeader('Content-Type',MIME.js);return r.end(CFG(n))}
    if(p.endsWith('/'))p+='index.html';const f=path.join(sitio(),p);if(!fs.existsSync(f)){r.statusCode=404;return r.end('no')}const e=path.extname(f).slice(1);r.setHeader('Content-Type',MIME[e]||'application/octet-stream');r.setHeader('Cache-Control','no-cache');let b=fs.readFileSync(f);if(e==='html')b=Buffer.from(b.toString('utf8').replace(/<\/body>(?![\s\S]*<\/body>)/,()=>'<script>'+(opt.piloto||'')+'</script></body>'));r.end(b)};
  for(const n of opt.equipos||[1,2,3]){SS[n]=[http.createServer(gate(n,pag(n))).listen(5100+n),http.createServer(gate(n,(q,r)=>fire(q,r,n).catch(e=>{console.error(e);r.statusCode=500;r.end()}))).listen(8100+n),http.createServer(gate(n,ingreso)).listen(9100+n)]}
  return {LECT,vivas,docs,get,seed,log,V,cortar:(n,modo='muerta')=>{corte[n]=modo;for(const s of ses.values())if(s.dev===n){if(s.espera)try{s.espera.destroy()}catch(e){}ses.delete(s.id)}SS[n].forEach(s=>s.closeAllConnections())},volver:n=>{delete corte[n];SS[n].forEach(s=>s.closeAllConnections())},cerrar:()=>Object.values(SS).flat().forEach(s=>{s.closeAllConnections();s.close()})}};
