(async function(U){
  /* Favorito único de la RFEF: de una sola pasada, sin más pulsaciones ni botones de Guardar.
     1) Actas de DH Grupo 7 (las pendientes de las últimas jornadas y hasta la última jugada) + horarios, árbitros y campos de las siguientes.
     2) Árbitros de 2ª RFEF y de otros grupos de DH.
     3) Fotos de jugadores que aún faltan.
     Todo se guarda solo en administración. El orden vive aquí (no en el favorito), así que puede cambiarse sin volver a arrastrar nada. */
  var B=U.replace('admin.html','');
  var get=async function(f){var r=await fetch(B+f+'?'+Date.now(),{cache:'no-store'});if(!r.ok)throw f+' '+r.status;return r.text()};
  window.__all=1;
  var res=[];
  var step=async function(n,f){try{await (0,eval)((await get(f)).trim())(U);res.push('✔ '+n)}catch(e){console.error(n,e);res.push('⚠ '+n+' (error: '+e+')')}};
  await step('Actas y horarios DH G7','rfef-dh.js');
  await step('Árbitros','fav-nfg.js');
  await step('Fotos','rfef-fotos.js');
  var b=document.createElement('div');b.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647;background:#14532d;color:#fff;padding:12px 18px;border-radius:12px;font:700 14px system-ui;box-shadow:0 8px 30px rgba(0,0,0,.5);text-align:center';
  b.textContent='RFEF terminada: '+res.join(' · ')+'. Guardado solo en administración.';
  var x=document.createElement('button');x.textContent='Cerrar';x.style.cssText='margin-left:12px;padding:4px 10px;border:0;border-radius:8px;font-weight:700;cursor:pointer';x.onclick=function(){b.remove()};b.appendChild(x);
  document.body.appendChild(b);
})
