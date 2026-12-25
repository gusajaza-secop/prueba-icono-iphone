// servidor.cjs CARPETA : sirve la página bajada, con una nube y unos datos inventados. Órdenes en el puerto 7000: /corta /vuelve /estado
const fs=require('fs'),path=require('path'),http=require('http'),R=process.argv[2];
const n=require('./nube.cjs')(()=>R,{equipos:[1],piloto:fs.readFileSync(path.join(__dirname,'piloto.js'),'utf8')});
Object.assign(n.V,JSON.parse(fs.readFileSync(path.join(R,'version.json'),'utf8')));
n.seed('users/uDueno',{name:'Persona Inventada',role:'owner',nivel:'admin',perms:{dias:true,meses:true,fichas:true},active:true});
for(const [e,nom] of [['propietario','Primera Inventada'],['beta','Segunda Inventada']]){n.seed('empresas/'+e,{nombre:nom,activa:true});const E='empresas/'+e+'/';
 n.seed(E+'machines/m1',{nombre:'Retro inventada',estado:'Operativa',tipo:'Retro',updatedAt:new Date()});
 for(const k of ['p1','p2'])n.seed(E+'projects/'+k,{nombre:'Obra inventada '+k,estado:'Activo',machineIds:['m1'],machineId:'m1',modoCobro:'horas',vehModo:'horas',hmin:0,vst:1000,vh:2000,updatedAt:new Date()});
 const h=new Date(),mes=h.toISOString().slice(0,7);
 for(let d=1;d<=24;d++)n.seed(E+'records/uDueno_'+mes+'_'+d+'_p1_m1',{ownerUid:'uDueno',month:mes,day:d,projectId:'p1',machineId:'m1',i:1000+(d-1)*8,f:1000+d*8,t:'Horas Trabajadas',o:'',g:[],a:[],hs:null,tr:null,updatedAt:new Date(Date.now()-864e5*(25-d))})}
http.createServer((q,r)=>{if(q.url==='/corta')n.cortar(1);if(q.url==='/vuelve')n.volver(1);
 const L=[...n.docs.keys()].filter(k=>/records/.test(k)).map(k=>[k,n.get(k)]).filter(([,d])=>d.day===25).map(([k,d])=>k.split('/')[1]+' dia 25: '+d.i+' a '+d.f+(d.off?' (sin unir)':''));r.end('NUBE '+(L.join(' ; ')||'sin dia 25')+' · lecturas '+n.LECT.n+'\n')}).listen(7000,()=>console.log('listo'));
