(async function(ADMIN){
  /* Favorito de árbitros para las webs NFG: marcadores.rfef.es (2ª RFEF y DH Juvenil de otros grupos), ffrm.es (3ª RFEF Gr. 13 Murcia) y ffib.es (3ª RFEF Gr. 11 Baleares).
     Mira solo las jornadas recientes, pregunta a administración qué árbitros interesan y qué actas ya están guardadas, lee solo las que faltan y las envía. */
  var H=location.hostname.replace(/^www\./,'');
  var T='22',DAYS=24;
  var CFG=null;
  if(H==='marcadores.rfef.es'){
    CFG={nombre:'RFEF',pre:'R',base:'/pnfg/NPcd/',cp:'1000120',tipo:'rfef',pausa:[3000,2500],comps:[]};
    [['33836092',1],['33836093',2],['33836094',3],['33836095',4],['33836096',5]].forEach(function(g){CFG.comps.push({cc:'33836091',cg:g[0],lab:'2ª Federación Gr. '+g[1]})});
    [['33836117',1],['33836118',2],['33836119',3],['33836120',4],['33836121',5],['33836122',6]].forEach(function(g){CFG.comps.push({cc:'33836116',cg:g[0],lab:'Div. de Honor Gr. '+g[1]+' Juvenil'})});
  }else if(H==='ffrm.es'){
    CFG={nombre:'Murcia',pre:'M',base:'/pnfg/NPcd/',cp:'1000120',tipo:'fed',pausa:[8000,3000],comps:[{cc:'24032697',cg:'24032698',lab:'3ª Federación Gr. 13'}]};
  }else if(H==='ffib.es'){
    CFG={nombre:'Baleares',pre:'B',base:'/Fed/NPcd/',cp:'1000110',tipo:'fed',pausa:[8000,3000],comps:[{cc:'23348363',cg:'23348364',lab:'3ª Federación Gr. 11'}]};
  }
  var box=document.createElement('div');box.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483647;background:#0b1233;color:#fff;padding:14px 18px;border-radius:12px;font:600 15px system-ui;max-width:520px;box-shadow:0 8px 30px rgba(0,0,0,.6);border:3px solid #ffd84d;text-align:center';document.body.appendChild(box);
  var say=function(t){box.textContent='🔎 Árbitros · '+t+(window.__arbFin?'':' — no cierres esta pestaña')};
  if(!CFG){say('Este favorito es para marcadores.rfef.es, ffrm.es (Murcia) o ffib.es (Baleares).');setTimeout(function(){box.remove()},9000);return}
  var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var pausa=function(){return sleep(CFG.pausa[0]+Math.random()*CFG.pausa[1])};
  var flat=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()};
  var dec=async function(r){return new TextDecoder('iso-8859-1').decode(await r.arrayBuffer())};
  var dom=function(h){var d=new DOMParser().parseFromString(h,'text/html');d.querySelectorAll('script,style').forEach(function(e){e.remove()});return d};
  var toD=function(s){var m=/(\d\d)-(\d\d)-(\d{4})/.exec(s||'');return m?Date.UTC(+m[3],+m[2]-1,+m[1]):0};
  var TODAY=Date.now();

  /* ---------- listado de una jornada ---------- */
  function parseListing(d,comp,jor){
    var out=[];
    Array.prototype.forEach.call(d.querySelectorAll('table.table-bordered > tbody > tr > td, table.table-bordered > tr > td'),function(td){
      var a=td.querySelector('a[href*="CodActa="]');if(!a)return;
      var id=(/CodActa=(\d+)/.exec(a.getAttribute('href'))||[])[1];
      var h=td.querySelectorAll('h4');if(h.length<2)return;
      var txt=td.textContent.replace(/\s+/g,' '),m=/rbitro:\s*(.*?)\s*$/.exec(txt),dm=/(\d\d)-(\d\d)-(\d{4})/.exec(txt);
      out.push({id:id,comp:comp.lab,jor:jor,local:h[0].textContent.replace(/\s+/g,' ').trim(),visit:h[h.length-1].textContent.replace(/\s+/g,' ').trim(),ref:m?m[1].trim():'',date:dm?dm[3]+'-'+dm[2]+'-'+dm[1]:'',t:dm?Date.UTC(+dm[3],+dm[2]-1,+dm[1]):0});
    });
    return out;
  }

  /* ---------- acta ---------- */
  function squads(d,it){
    var bl=[];
    Array.prototype.forEach.call(d.querySelectorAll('.dashboard-stat'),function(b){var t=b.textContent.replace(/\s+/g,' ').trim(),i=t.indexOf(' Titulares');if(i>0&&/^\S/.test(t))bl.push({el:b,name:t.slice(0,i).trim(),txt:' '+flat(t)+' '})});
    if(bl.length<2)return null;
    bl=bl.slice(0,2);
    var L=flat(it.local),V=flat(it.visit),a=flat(bl[0].name),b=flat(bl[1].name);
    var ok=function(x,y){return x===y||x.indexOf(y)>=0||y.indexOf(x)>=0};
    if(!(ok(a,L)||ok(b,V))&&(ok(a,V)||ok(b,L)))bl.reverse();
    return bl;
  }
  function goals(d,bl){
    var g=[0,0],pen=[0,0],n=0,unk=0,flags=[];
    Array.prototype.forEach.call(d.querySelectorAll('tr'),function(tr){
      if(tr.querySelector('tr'))return;
      var a=tr.querySelector('a[title]');if(!a||!/^gol/i.test(a.getAttribute('title')))return;
      var m=/\((\d+)'(?:\+\d+)?\)\s*(.+)$/.exec(tr.textContent.replace(/\s+/g,' ').trim());if(!m)return;
      n++;var nm=' '+flat(m[2])+' ',s0=bl[0].txt.indexOf(nm)>=0,s1=bl[1].txt.indexOf(nm)>=0;
      if(s0===s1){unk++;flags.push('Goleador sin equipo claro: '+m[2].trim());return}
      var own=/propia/i.test(a.getAttribute('title')),pn=/penalti/i.test(a.getAttribute('title')),side=s0?0:1;
      var gs=own?1-side:side;g[gs]++;if(pn&&!own)pen[gs]++;
    });
    return {g:g,pen:pen,n:n,unk:unk,flags:flags};
  }
  function cardsFed(bl){
    var y=[],r=[],flags=[];
    bl.forEach(function(b,side){
      var ys=[],rs=[];
      Array.prototype.forEach.call(b.el.querySelectorAll('img[src*="tarj"]'),function(im){
        var tr=im.closest('tr'),m=/\((\d+)'(?:\+\d+)?\)\s*(.+)$/.exec((tr?tr.textContent:'').replace(/\s+/g,' ').trim());
        var mi=m?Math.min(90,+m[1]):0,who=m?flat(m[2]):'';
        if(/roja/i.test(im.getAttribute('src')))rs.push({mi:mi,who:who});else ys.push({mi:mi,who:who});
      });
      ys.forEach(function(c){y.push([c.mi,side])});rs.forEach(function(c){r.push([c.mi,side])});
    });
    y.sort(function(p,q){return p[0]-q[0]});
    return {y:y,r:r,flags:flags};
  }
  function cardsRfef(d,bl,it){
    var t=d.body.textContent.replace(/[ \t\r]+/g,' ').replace(/\n\s*\n+/g,'\n');
    var iP=t.indexOf('INCIDENCIAS JUGADORES'),iD=t.indexOf('DIRIGENTES');
    var sec=iP>=0?t.slice(iP,iD>iP?iD:undefined):'',stf=iD>=0?t.slice(iD):'';
    var L=flat(bl[0].name),ev=[];
    sec.replace(/\n/g,' ').replace(/\s+-\s+(?=[^:]{2,70}\s:\s+En )/g,'\n- ').split('\n').forEach(function(line){
      var q=/^-\s+([^:]+?)\s*:\s*En\s+(?:el minuto\s+(\d+)(?:\+\d+)?|[^]*?)\s+el\s+\S+\s+(?:\(\d+\)\s*)?(.+?)\s+fue\s+(amonestado|expulsado)\s+por el siguiente motivo:\s*(.*)$/.exec(line);
      if(!q)return;ev.push({team:q[1],min:q[2]?Math.min(90,parseInt(q[2],10)):45,who:q[3].trim(),k:q[4],mot:q[5]});
    });
    var side=function(e){var x=flat(e.team);return x===L||x.indexOf(L)>=0||L.indexOf(x)>=0?0:1};
    var dbl={};ev.forEach(function(e){if(e.k==='expulsado'&&/doble amarilla/i.test(e.mot))dbl[flat(e.team)+'|'+flat(e.who)]=1});
    var y=ev.filter(function(e){return e.k==='amonestado'&&!dbl[flat(e.team)+'|'+flat(e.who)]}).map(function(e){return [e.min,side(e)]}).sort(function(p,q){return p[0]-q[0]});
    var r=ev.filter(function(e){return e.k==='expulsado'}).map(function(e){return [e.min,side(e)]});
    var flags=ev.filter(function(e){return e.k==='expulsado'&&/doble amarilla/i.test(e.mot)}).map(function(e){return 'Doble amarilla de '+e.who});
    var nS=function(rx){return (stf.match(rx)||[]).length};
    return {y:y,r:r,flags:flags,sy:iD>=0?nS(/fue amonestado/g):null,sr:iD>=0?nS(/fue expulsado/g):null};
  }
  function parseActa(d,it){
    var bl=squads(d,it);if(!bl)return null;
    var gg=goals(d,bl),c=CFG.tipo==='rfef'?cardsRfef(d,bl,it):cardsFed(bl);
    var flags=(c.flags||[]).concat(gg.flags);
    var ok=gg.unk===0;
    if(!ok)flags.push('Resultado no verificado: hay goles sin equipo claro');
    return {acta:it.id,date:it.date,jor:it.jor,comp:it.comp,local:it.local,visit:it.visit,gl:ok?gg.g[0]:null,gv:ok?gg.g[1]:null,ref:it.ref,y:c.y,r:c.r,sy:c.sy==null?null:c.sy,sr:c.sr==null?null:c.sr,sraw:'',pen:gg.pen,flags:flags};
  }

  if(window.__FAV_TEST){window.__FAVNFG={parseActa:parseActa,CFG:CFG,parseListing:parseListing,dom:dom,dec:dec};box.remove();return}
  /* ---------- administración ---------- */
  var AO=new URL(ADMIN).origin,ready=false,win=null,want=null;
  window.addEventListener('message',function(ev){if(ev.origin!==AO)return;if(ev.data&&ev.data.ffcvReady)ready=true;if(ev.data&&ev.data.rfefWant)want=ev.data.rfefWant});
  try{win=(window.__all&&window.__dhWin&&!window.__dhWin.closed)?window.__dhWin:window.open(ADMIN,'dh_admin')}catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){try{win.postMessage({ffcvPing:1},AO)}catch(e){}await sleep(500)}
  if(!ready){say('No he podido hablar con la página de administración. Ábrela, entra con tu email y vuelve a pulsar el favorito.');return}

  /* ---------- jornadas recientes ---------- */
  var list=[],aborted=null;
  for(var c=0;c<CFG.comps.length&&!aborted;c++){
    var cp=CFG.comps[c];say(CFG.nombre+': mirando '+cp.lab+' ('+(c+1)+'/'+CFG.comps.length+')…');
    try{
      var url=CFG.base+'NFG_CmpJornada?cod_primaria='+CFG.cp+'&CodTemporada='+T+'&CodCompeticion='+cp.cc+'&CodGrupo='+cp.cg;
      var r0=await fetch(url);if(r0.status!==200){aborted='La web respondió '+r0.status;break}
      var d0=dom(await dec(r0)),s0=d0.querySelector('#jornada'),js=[];
      if(!s0||!s0.options.length){aborted='La web no devolvió las jornadas (¿límite de peticiones?). Espera 30 minutos y vuelve a pulsar.';break}
      Array.prototype.forEach.call(s0.options,function(o){var t=toD(o.text);if(t&&t<=TODAY+864e5&&t>=TODAY-DAYS*864e5)js.push(o.value)});
      for(var k=0;k<js.length&&!aborted;k++){
        await pausa();
        var r1=await fetch(url+'&CodJornada='+js[k]);if(r1.status!==200){aborted='La web respondió '+r1.status;break}
        var l1=parseListing(dom(await dec(r1)),cp,Number(js[k]));
        if(!l1.length&&CFG.tipo==='fed'){aborted='La web devolvió un listado vacío (límite de peticiones). Espera 30 minutos y vuelve a pulsar.';break}
        l1.forEach(function(m){if(m.t<=TODAY&&m.ref)list.push(m)});
      }
      await pausa();
    }catch(e){aborted='Error: '+e;break}
  }
  say(CFG.nombre+': '+list.length+' partidos recientes. Preguntando a administración cuáles faltan…');
  if(!aborted){try{win.postMessage({rfefList:1,pre:CFG.pre,list:list.map(function(m){return {id:m.id,ref:m.ref}})},AO)}catch(e){}
    for(var w2=0;w2<80&&!want;w2++)await sleep(500)}
  var todo=want?list.filter(function(m){return want.indexOf(m.id)>=0}):[];
  /* ---------- actas que faltan ---------- */
  var out=[],skipped=[];
  for(var i=0;i<todo.length&&!aborted;i++){
    var m=todo[i];say(CFG.nombre+': leyendo acta '+(i+1)+' de '+todo.length+'… ('+m.local+' – '+m.visit+')');
    try{
      var r=await fetch(CFG.base+'NFG_CmpPartido?cod_primaria='+CFG.cp+'&CodActa='+m.id+'&cod_acta='+m.id,{cache:'no-cache'});
      if(r.status!==200){aborted='La web respondió '+r.status+' en el acta '+(i+1)+'. Espera y vuelve a pulsar.';break}
      var row=parseActa(dom(await dec(r)),m);
      if(!row){await sleep(4000);skipped.push(m.id);if(CFG.tipo==='fed'&&skipped.length>=3){aborted='La web devuelve actas vacías (límite de peticiones). Espera 30 minutos y vuelve a pulsar: lo ya leído se envía igualmente.';break}continue}
      out.push(row);
    }catch(e){aborted='Error en el acta '+(i+1)+': '+e;break}
    if(i<todo.length-1)await pausa();
  }
  var pack={auto:window.__all?1:0,rfefDH:1,pre:CFG.pre,src:CFG.nombre+' (árbitros)',jor:0,rows:out,skipped:skipped,aborted:aborted,total:list.length,admit:[],at:new Date().toISOString()};
  window.__rfefPack=pack;var sent=false;
  try{win.postMessage(pack,AO);sent=true}catch(e){}
  if(!sent){try{await navigator.clipboard.writeText(JSON.stringify(pack))}catch(e){}}
  say((aborted?'⚠ '+aborted+' ':'')+list.length+' partidos vistos, '+out.length+' actas leídas'+(skipped.length?', '+skipped.length+' sin acta cerrada':'')+'. '+(sent?'✔ Enviadas a la página de administración: vuelve a esa pestaña y pulsa Guardar.':'No se pudo enviar: copiadas al portapapeles.'));
  window.__arbFin=1;say((aborted?'⚠ '+aborted+' ':'')+list.length+' partidos vistos, '+out.length+' actas nuevas leídas. '+(sent?'✔ Enviado.':'No se pudo enviar.'));
  var gb=document.createElement('button');gb.textContent='➡ Ir a administración y pulsar Guardar';gb.style.cssText='display:block;margin:10px auto 0;padding:8px 14px;border:0;border-radius:8px;background:#ffd84d;color:#0b1233;font:700 14px system-ui;cursor:pointer';gb.onclick=function(){try{win.focus()}catch(e){}};box.appendChild(gb);
  window.__FAVNFG={parseActa:parseActa,list:list,out:out};
})
