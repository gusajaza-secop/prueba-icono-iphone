/* Hace solo lo que haría la persona y anota lo que ve. Va dentro de la página que sirve servidor.cjs, nunca en la publicada. */
(function(){const K='piloto',L=()=>JSON.parse(localStorage.getItem(K)||'[]'),caja=()=>{let d=document.getElementById('plt');if(!d){d=document.createElement('div');d.id='plt';d.style.cssText='position:fixed;left:0;right:0;top:54px;z-index:99999;background:#fff;color:#000;font:700 17px/1.35 Arial;padding:10px 14px;pointer-events:none';document.body.appendChild(d)}d.innerText='PILOTO\n'+L().slice(-5).join('\n')};
const di=t=>{localStorage.setItem(K,JSON.stringify([...L(),t]));caja()},pausa=ms=>new Promise(r=>setTimeout(r,ms)),hasta=async(f,s,q)=>{for(let i=0;i<s*5;i++){try{if(f())return true}catch(e){}await pausa(200)}di('NO LLEGO: '+q);return false};
const val=(d,k)=>(document.querySelector('.dia[data-d="'+d+'"] [data-f="'+k+'"]')||{}).value||'nada',txt=()=>JBCOPIA.vista().texto.replace(/[^\wáéíóúñ .,:«»…]/gi,'').trim();
async function dia25(){await pausa(1200);tab('c');await pausa(600);const b=document.querySelector('#pideP button');if(b&&!document.getElementById('pideP').hidden){b.click();await pausa(800)}
 return 'final del 24 '+val(24,'f')+', inicial del 25 '+val(25,'i')+', final del 25 '+val(25,'f')}
async function corre(){if(navigator.standalone===false)return;caja();
 let red=false;try{red=(await fetch('/version.json?x='+Date.now(),{cache:'no-store'})).ok}catch(e){}
 if(red){await hasta(()=>JBCOPIA.estado==='ok',90,'programa guardado');await pausa(3000);
  if(!auth.currentUser)await auth.signInWithEmailAndPassword(window.OWNER_EMAIL,'ClavePrueba12');
  if(!await hasta(()=>window.EID&&JBNET.lista,40,'entrar'))return;const p=JBNET.pend();await hasta(()=>/Listo/.test(txt()),60,'Listo');di('CON RED en '+EID+': '+txt());
  if(p){await hasta(()=>!JBNET.pend()&&!JBNET.off,60,'subir');await pausa(3000);di('SUBIO lo guardado sin red')}
  fetch('/piloto',{method:'POST',body:L().join(' || ')}).catch(()=>{})}
 else{if(!await hasta(()=>window.EID&&JBNET.lista,60,'entrar sin red'))return;
  if(EID!=='beta'){const v=await dia25();di('SIN RED en '+EID+': '+v);const s=document.getElementById('empSel');await hasta(()=>s.options.length>2,10,'lista de empresas');s.value='beta';s.onchange();return}
  const v=await dia25();di('SIN RED cambio a beta: '+(window.lastDocs||[]).length+' dias, '+v);
  if(val(25,'f')==='nada'){for(const [k,x] of [['f','1201'],['t','Horas Trabajadas']]){const e=document.querySelector('.dia[data-d="25"] [data-f="'+k+'"]');e.value=x;e.dispatchEvent(new Event('change',{bubbles:true}))}
   document.querySelector('.dia[data-d="25"] .commit').click();await hasta(()=>document.querySelector('dialog.jbmsg[open] .jbok'),8,'pregunta');document.querySelector('dialog.jbmsg[open] .jbok').click();await pausa(2500);di('GUARDO sin red el 25: '+val(25,'f')+' '+document.querySelector('.dia[data-d="25"] .commit').textContent)}
  else di('SIGUE guardado al volver a abrir')}}
if(document.readyState==='complete')corre().catch(e=>di('FALLO '+e.message));else addEventListener('load',()=>corre().catch(e=>di('FALLO '+e.message)))})();
