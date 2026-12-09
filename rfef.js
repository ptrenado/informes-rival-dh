((async function(ADMIN){
  /* Se ejecuta en marcadores.rfef.es, en el listado de una jornada de División de Honor Juvenil Gr.7 (o de 2ª RFEF).
     Lee también las jornadas de 2ª RFEF (5 grupos) de esas mismas fechas y solo descarga las actas de árbitros del Grupo 6. */
  var box=document.createElement('div');box.style.cssText='position:fixed;right:12px;top:12px;z-index:2147483647;background:#0b1233;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;max-width:340px;box-shadow:0 8px 30px rgba(0,0,0,.5)';document.body.appendChild(box);
  var say=function(t){box.textContent=t};
  var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var q=new URLSearchParams(location.search);
  var COMPS=[{cc:'33836116',cg:'33836123',n:'Div. de Honor Gr. 7 Juvenil'}];
  ['33836092','33836093','33836094','33836095','33836096'].forEach(function(g,i){COMPS.push({cc:'33836091',cg:g,n:'2ª Federación Gr. '+(i+1)})});
  var dec=async function(r){return new TextDecoder('iso-8859-1').decode(await r.arrayBuffer())};
  var dom=function(h){var d=new DOMParser().parseFromString(h,'text/html');d.querySelectorAll('script,style').forEach(function(e){e.remove()});return d};
  var toD=function(s){var m=/(\d\d)-(\d\d)-(\d{4})/.exec(s||'');return m?Date.UTC(+m[3],+m[2]-1,+m[1]):0};
  var base='/pnfg/NPcd/NFG_CmpJornada?cod_primaria=1000120&CodTemporada='+(q.get('CodTemporada')||'22');
  /* fecha de referencia = la de la jornada abierta */
  var sel=document.querySelector('#jornada'),ref=0,cur=q.get('CodJornada');
  if(sel){Array.prototype.forEach.call(sel.options,function(o){if(o.value===cur)ref=toD(o.text)})}
  if(!ref){say('No sé qué jornada es. Abre el listado de una jornada concreta.');setTimeout(function(){box.remove()},10000);return}
  var AO=new URL(ADMIN).origin,ready=false,win=null,want=null;
  window.addEventListener('message',function(ev){if(ev.origin!==AO)return;if(ev.data&&ev.data.ffcvReady)ready=true;if(ev.data&&ev.data.rfefWant)want=ev.data.rfefWant});
  try{win=window.open(ADMIN,'ffcv_admin')}catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){try{win.postMessage({ffcvPing:1},AO)}catch(e){}await sleep(500)}
  var list=[],aborted=null;
  for(var c=0;c<COMPS.length&&!aborted;c++){
    var cp=COMPS[c];say('Mirando '+cp.n+'…');
    try{
      var jor=null;
      if(cp.cg===q.get('CodGrupo')&&cur){jor=cur}
      else{
        var r0=await fetch(base+'&CodCompeticion='+cp.cc+'&CodGrupo='+cp.cg);if(r0.status!==200){aborted='La RFEF respondió '+r0.status;break}
        var d0=dom(await dec(r0)),s0=d0.querySelector('#jornada'),best=1e12;
        if(s0)Array.prototype.forEach.call(s0.options,function(o){var t=toD(o.text);if(t&&Math.abs(t-ref)<best&&Math.abs(t-ref)<=3*864e5){best=Math.abs(t-ref);jor=o.value}});
        await sleep(1500);
      }
      if(!jor)continue;
      var r1=await fetch(base+'&CodCompeticion='+cp.cc+'&CodGrupo='+cp.cg+'&CodJornada='+jor);if(r1.status!==200){aborted='La RFEF respondió '+r1.status;break}
      var d1=dom(await dec(r1));
      Array.prototype.forEach.call(d1.querySelectorAll('table'),function(t){
        if(t.querySelectorAll('a[href*="NFG_CmpPartido"]').length!==1||t.querySelectorAll('table').length||t.querySelectorAll('td').length<3)return;
        var td=t.querySelectorAll('td'),a=t.querySelector('a[href*="NFG_CmpPartido"]'),id=(/CodActa=(\d+)/.exec(a.getAttribute('href'))||[])[1];
        var rt=td[td.length-1].textContent.replace(/\s+/g,' '),ar=/rbitro:\s*(.+?)\s*$/.exec(rt),dm=/(\d\d)-(\d\d)-(\d{4})/.exec(td[1]?td[1].textContent:'');
        if(id)list.push({id:id,comp:cp.n,jor:Number(jor),local:td[0].textContent.replace(/\s+/g,' ').trim(),visit:td[2].textContent.replace(/\s+/g,' ').trim(),ref:ar?ar[1].trim():'',date:dm?dm[3]+'-'+dm[2]+'-'+dm[1]:''})});
      await sleep(1500);
    }catch(e){aborted='Error: '+e;break}
  }
  /* la página de administración dice qué actas interesan (árbitros del Grupo 6) */
  var ids=null;
  if(win&&ready){try{win.postMessage({rfefList:1,list:list.map(function(m){return {id:m.id,ref:m.ref}})},AO)}catch(e){}
    for(var w2=0;w2<60&&!want;w2++)await sleep(500)}
  var todo=want?list.filter(function(m){return want.indexOf(m.id)>=0}):list;
  var out=[],skipped=[];
  for(var i=0;i<todo.length&&!aborted;i++){
    var m=todo[i];say('Leyendo acta '+(i+1)+' de '+todo.length+'…');
    try{
      var r=await fetch('/pnfg/NPcd/NFG_CmpPartido?cod_primaria=1000120&CodActa='+m.id+'&cod_acta='+m.id,{cache:'no-cache'});
      if(r.status!==200){aborted='La RFEF respondió '+r.status+' en el acta '+(i+1)+'. Espera y vuelve a pulsar.';break}
      var tx=dom(await dec(r)).body.textContent.replace(/\s+/g,' ');
      var p1=tx.indexOf(m.local+' Titulares'),p2=tx.indexOf(m.visit+' Titulares',p1+1);
      if(p1<0||p2<0||tx.indexOf('Tarjetas')<0&&tx.indexOf('INCIDENCIAS JUGADORES')<0){skipped.push(m.id);continue}
      var L0=tx.slice(p1,p2),L1=tx.slice(p2),c0=L0.indexOf(' Cuerpo T'),c1=L1.indexOf(' Cuerpo T');if(c0>0)L0=L0.slice(0,c0);if(c1>0)L1=L1.slice(0,c1);
      var side=function(name){return L0.indexOf(' '+name)>=0?0:(L1.indexOf(' '+name)>=0?1:-1)};
      var gi=tx.indexOf(' Goles '),ge=tx.indexOf(' Estadio:'),gs=gi>=0&&ge>gi?tx.slice(gi,ge):'',gl=[0,0],flags=[],re=/\((\d+)'(?:\+\d+)?\)\s+([^()]+?)(?=\s+\(\d+'(?:\+\d+)?\)|\s+Gol\s+G\.|\s*$)/g,g;
      while((g=re.exec(gs))){var gn=g[2].replace(/(\s+(\d+|-))+\s*$/,'').trim(),s=side(gn);if(s<0){flags.push('Goleador sin equipo: '+gn);continue}gl[s]++}
      var ii=tx.indexOf('INCIDENCIAS JUGADORES'),ie=tx.indexOf('DIRIGENTES y T'),seg=ii>=0?tx.slice(ii,ie>ii?ie:undefined):'';
      var evs=[],er=/([^:]{2,80}?) : En el minuto (\d+)(?:\+\d+)? el jugador \((\d+)\) (.+?) fue (amonestado|expulsado)(.*?)(?= - [^:]{2,80}? : En el minuto|\s+EXPULSIONES|\s+OTRAS INCIDENCIAS|$)/g,e;
      while((e=er.exec(seg))){var tn=e[1].trim(),sd=tn.slice(-m.local.length)===m.local?0:(tn.slice(-m.visit.length)===m.visit?1:-1);evs.push({s:sd,min:Math.min(90,Number(e[2])),n:e[4].trim(),t:e[5],why:e[6]})}
      var ys=evs.filter(function(x){return x.t==='amonestado'}),rs=evs.filter(function(x){return x.t==='expulsado'});
      rs.forEach(function(x){if(/segunda|doble|dos amonest/i.test(x.why)){var k=0;ys=ys.filter(function(y){if(k<2&&y.n===x.n&&y.s===x.s){k++;return false}return true});flags.push('Doble amarilla de '+x.n+' (cuenta solo como roja)')}});
      if(evs.some(function(x){return x.s<0}))flags.push('Tarjeta sin equipo claro');
      if(/penalti/i.test(tx.slice(tx.indexOf('Estadio:')-1,tx.indexOf('Estadio:')))){}
      out.push({acta:m.id,date:m.date,jor:m.jor,comp:m.comp,local:m.local,visit:m.visit,gl:gl[0],gv:gl[1],ref:m.ref,y:ys.map(function(x){return [x.min,x.s]}).sort(function(a,b){return a[0]-b[0]}),r:rs.map(function(x){return [x.min,x.s]}),flags:flags});
    }catch(e){aborted='Error en el acta '+(i+1)+': '+e;break}
    if(i<todo.length-1)await sleep(3500);
  }
  var pack={rfefDH:1,jor:cur,rows:out,skipped:skipped,aborted:aborted,total:list.length,at:new Date().toISOString()};
  window.__rfefPack=pack;var sent=false;
  if(win&&ready){try{win.postMessage(pack,AO);sent=true}catch(e){}}
  if(!sent){try{await navigator.clipboard.writeText(JSON.stringify(pack))}catch(e){}}
  say((aborted?aborted+' ':'')+list.length+' partidos vistos, '+out.length+' actas leídas'+(skipped.length?', '+skipped.length+' sin acta cerrada':'')+'. '+(sent?'Enviadas a la página de administración.':'No se pudo enviar: copiadas al portapapeles; pégalas en la página de administración.'));
  setTimeout(function(){box.remove()},25000);
}))("https://ptrenado.github.io/informes-rival-dh/admin.html");