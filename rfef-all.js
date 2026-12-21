(async function(U){
  /* Favorito único de la RFEF: primero las actas de DH Grupo 7 y luego los árbitros de 2ª RFEF y otros grupos de DH.
     El orden vive aquí (no en el favorito), así que puede cambiarse sin volver a arrastrar nada. */
  var B=U.replace('admin.html','');
  var get=async function(f){var r=await fetch(B+f+'?'+Date.now(),{cache:'no-store'});if(!r.ok)throw f+' '+r.status;return r.text()};
  window.__all=1;
  try{await (0,eval)((await get('rfef-dh.js')).trim())(U)}catch(e){console.error('DH',e)}
  try{await (0,eval)((await get('fav-nfg.js')).trim())(U)}catch(e){console.error('NFG',e)}
})
