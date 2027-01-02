(async function(ADMIN){
  /* Favorito «Cargar fotos RFEF». Se ejecuta en marcadores.rfef.es (cualquier página).
     Las actas de la RFEF llevan la foto de cada jugador convocado. La página de administración le dice qué actas
     hay que leer (las mínimas que cubren a todos los jugadores que aún no tienen foto) y este favorito las lee despacio,
     saca la foto de cada jugador por su código RFEF y se las envía a administración para guardarlas. */
  var PAUSA=5000;
  var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var clean=function(s){return String(s==null?'':s).replace(/ /g,' ').replace(/\s+/g,' ').trim()};
  var hash=function(s){var x=5381;for(var i=0;i<s.length;i++)x=((x*33)^s.charCodeAt(i))>>>0;return x.toString(16)};
  var dec=async function(r){var b=await r.arrayBuffer();try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){return new TextDecoder('iso-8859-1').decode(b)}};
  /* devuelve {cod: dataURL} de una acta */
  var parseFotos=function(html){
    var d=new DOMParser().parseFromString(html,'text/html'), out={};
    Array.prototype.forEach.call(d.querySelectorAll('tr[onclick*="jugador="]'),function(tr){
      var cod=(/jugador=(\d+)/.exec(tr.getAttribute('onclick'))||[])[1], im=tr.querySelector('img'), src=im?im.getAttribute('src'):'';
      if(cod&&/^data:image\//.test(src)&&src.length>1500) out[cod]=src;
    });
    return out;
  };
  if(window.__FOTOS_TEST) return {parseFotos:parseFotos};

  var box=document.createElement('div');
  box.style.cssText='position:fixed;right:12px;top:12px;z-index:2147483647;background:#0b1233;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;max-width:380px;box-shadow:0 8px 30px rgba(0,0,0,.5)';
  document.body.appendChild(box);
  var say=function(t){box.textContent=t};
  var AO=new URL(ADMIN).origin, ready=false, win=null, want=null;
  window.addEventListener('message',function(ev){ if(ev.origin!==AO) return; var d=ev.data||{}; if(d.ffcvReady) ready=true; if(d.fotosWant) want=d.fotosWant });
  try{ win=window.open(ADMIN,'dh_admin') }catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){ try{win.postMessage({ffcvPing:1},AO)}catch(e){} await sleep(500) }
  if(!(win&&ready)){ say('No se pudo hablar con la página de administración. Ábrela, entra como administrador y vuelve a pulsar el favorito.'); return }
  say('Preguntando a administración qué actas hay que leer…');
  try{ win.postMessage({fotosList:1},AO) }catch(e){}
  for(var w2=0;w2<100&&!want;w2++) await sleep(300);
  if(!want){ say('Administración no ha contestado. Comprueba que has entrado como administrador y vuelve a pulsar.'); return }
  if(!want.length||want[0]==='ninguna'){ say('✔ No falta ninguna foto: todos los jugadores de las actas ya tienen la suya.'); return }

  var fotos={}, fallos=[], n=0;
  for(var i=0;i<want.length;i++){
    say('Leyendo acta '+(i+1)+' de '+want.length+' · fotos: '+Object.keys(fotos).length+' (puedes dejarlo trabajando)');
    var url='/pnfg/NPcd/NFG_CmpPartido?cod_primaria=1000120&CodActa='+want[i]+'&cod_acta='+want[i], html='';
    for(var t=0;t<3&&!html;t++){
      try{ var r=await fetch(url,{cache:'no-cache'}); if(r.status===200){ var h=await dec(r); if(h.length>3000) html=h } }catch(e){}
      if(!html&&t<2){ for(var k=20;k>0;k--){ say('La RFEF frena un poco. Reintento en '+k+' s… (acta '+(i+1)+' de '+want.length+')'); await sleep(1000) } }
    }
    if(!html){ fallos.push(want[i]); continue }
    var f=parseFotos(html); Object.keys(f).forEach(function(c){ if(!fotos[c]) fotos[c]=f[c] }); n++;
    await sleep(PAUSA);
  }
  /* una imagen que se repite en varios jugadores es el dibujo genérico «sin foto»: se descarta */
  var cnt={}; Object.keys(fotos).forEach(function(c){var k=hash(fotos[c]);cnt[k]=(cnt[k]||0)+1});
  Object.keys(fotos).forEach(function(c){ if(cnt[hash(fotos[c])]>=3) delete fotos[c] });
  var pack={auto:window.__all?1:0,rfefFotos:1,fotos:fotos,leidas:n,fallos:fallos,at:new Date().toISOString()};
  window.__fotosPack=pack;
  say('Enviando '+Object.keys(fotos).length+' fotos a administración…');
  var send=async function(){
    ready=false;
    try{ win=window.open(ADMIN,'dh_admin') }catch(e){}
    for(var w3=0;w3<40&&!ready&&win;w3++){ try{win.postMessage({ffcvPing:1},AO)}catch(e){} await sleep(500) }
    if(win&&ready){ try{win.postMessage(pack,AO);return true}catch(e){} }
    return false;
  };
  var sent=await send();
  box.textContent='';
  var h2=document.createElement('div'); h2.textContent=(sent?'✔ Enviado. ':'No se pudo enviar. ')+Object.keys(fotos).length+' fotos de '+n+' actas'+(fallos.length?' · '+fallos.length+' actas sin leer (vuelve a pulsar el favorito: solo pedirá lo que falte)':'')+'.'; box.appendChild(h2);
  var b=document.createElement('button'); b.textContent='Cerrar'; b.style.cssText='margin:8px 8px 0 0;padding:6px 10px;border-radius:8px;border:0;font-weight:700'; b.onclick=function(){box.remove()}; box.appendChild(b);
  if(!sent){ var b2=document.createElement('button'); b2.textContent='Reintentar envío'; b2.style.cssText='margin-top:8px;padding:6px 10px;border-radius:8px;border:0;font-weight:700'; b2.onclick=async function(){ h2.textContent=(await send())?'✔ Enviado.':'Sigue sin llegar: abre la administración y vuelve a intentarlo.' }; box.appendChild(b2) }
})
