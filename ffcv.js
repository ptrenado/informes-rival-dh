((async function(ADMIN){
  /* Se ejecuta en ffcv.es, en la pestaña del listado de partidos de la jornada que quieras cargar. */
  var CONV=function(m){var n=function(x){return Number(x)};var d=String(m.fecha||'').split('-');var iso=d.length===3?d[2]+'-'+d[1]+'-'+d[0]:'';var arb=(m.arbitros_partido||[]).map(function(a){return a.cod_arbitro+':'+(/Principal/i.test(a.tipo_arbitro)?'P':'A')});var lin=function(a){return (a||[]).map(function(p){return [p.codjugador,p.dorsal,p.titular,p.posicion_jugador_abreviatura||'',p.capitan].join(':')})};var gol=function(a){return (a||[]).map(function(g){return g.minuto+':'+g.codjugador+':'+g.tipo_gol})};var tar=function(a){return (a||[]).map(function(t){return t.minuto+':'+t.codjugador+':'+t.codigo_tipo_amonestacion+':'+t.segunda_amarilla})};var sus=function(a){return (a||[]).map(function(s){return s.minuto+':'+s.codjugador_entra+':'+s.codjugador_sale})};return {L:n(m.codigo_equipo_local),V:n(m.codigo_equipo_visitante),a:arb,c:n(m.codacta),cm:String(m.codigo_campo||''),co0:m.entrenador_local,co1:m.entrenador_visitante,d:iso,e:[m.esquema_local,m.esquema_visitante],g0:gol(m.goles_equipo_local),g1:gol(m.goles_equipo_visitante),gl:n(m.goles_local),gv:n(m.goles_visitante),h:m.hora,j:n(m.jornada),l:[lin(m.jugadores_equipo_local),lin(m.jugadores_equipo_visitante)],ot:(m.otras_tarjetas||[]).length,s0:sus(m.sustituciones_equipo_local),s1:sus(m.sustituciones_equipo_visitante),t0:tar(m.tarjetas_equipo_local),t1:tar(m.tarjetas_equipo_visitante)}};
  var PARSE=function(t){var mm=/__FFCV_BOOTSTRAP_JSON\s*=\s*\{/.exec(t);if(!mm)return null;var i=mm.index+mm[0].length-1;var d=0,s=false,e=false;for(var j=i;j<t.length;j++){var c=t[j];if(s){if(e)e=false;else if(c==='\\')e=true;else if(c==='"')s=false}else if(c==='"')s=true;else if(c==='{')d++;else if(c==='}'){d--;if(d===0)return JSON.parse(t.slice(i,j+1))}}return null};
  var box=document.createElement('div');box.style.cssText='position:fixed;right:12px;top:12px;z-index:2147483647;background:#0b1233;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;max-width:340px;box-shadow:0 8px 30px rgba(0,0,0,.5)';document.body.appendChild(box);
  var say=function(t){box.textContent=t};
  var ids=Array.prototype.map.call(document.querySelectorAll('.match-card'),function(c){return c.getAttribute('data-codacta')}).filter(Boolean);
  if(!ids.length){say('No veo partidos en esta página. Abre el listado de una jornada y vuelve a pulsar.');return}
  var out=[],nombres={},arbitros={},skipped=[],aborted=null,cal=[],MES={enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,octubre:10,noviembre:11,diciembre:12};
  var jorM=/cod_jornada=(\d+)/.exec(location.href),JOR=jorM?Number(jorM[1]):0;
  var cards=Array.prototype.slice.call(document.querySelectorAll('.match-card'));
  var dateOf=function(c){var p=c.parentElement,t=p&&p.previousElementSibling;while(t&&!/fecha-titulo/.test(t.className))t=t.previousElementSibling;var m=t&&/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})/i.exec(t.textContent);if(!m)return '';var mo=MES[m[2].toLowerCase().replace('á','a').replace('é','e').replace('í','i').replace('ó','o').replace('ú','u')];return mo?m[3]+'-'+('0'+mo).slice(-2)+'-'+('0'+m[1]).slice(-2):''};
  var win=null,ready=false;
  var AO=new URL(ADMIN).origin;window.addEventListener('message',function(ev){if(ev.origin===AO&&ev.data&&ev.data.ffcvReady)ready=true});
  try{win=window.open(ADMIN,'ffcv_admin')}catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){try{win.postMessage({ffcvPing:1},AO)}catch(e){}await new Promise(function(r){setTimeout(r,500)})}
  for(var i=0;i<ids.length;i++){
    say('Leyendo acta '+(i+1)+' de '+ids.length+'…');
    var cd=cards[i]; 
    if(cd&&cd.getAttribute('data-jugado')==='0'){
      try{
        var tm=cd.querySelector('.m-time'),row=[dateOf(cd),tm?tm.textContent.trim():'',Number(cd.getAttribute('data-codlocal')),Number(cd.getAttribute('data-codvisit'))];
        var rj=await fetch('api/partidos/ficha_partido_ajax.php?cod_partido='+ids[i],{cache:'no-cache'});
        if(rj.status!==200){aborted='La FFCV respondió '+rj.status+' en el partido '+(i+1)+'. Espera 30 minutos y vuelve a pulsar.';break}
        var jj=await rj.json(),pr='',as=[];
        (jj.arbitros_partido||[]).forEach(function(a){var c=String(a.cod_arbitro);if(/Principal/i.test(a.tipo_arbitro))pr=c;else as.push(c);if(a.nombre_arbitro)arbitros[a.cod_arbitro]=String(a.nombre_arbitro).replace(/\s+,/g,',').replace(/\s+/g,' ').trim()});
        row.push(pr);if(pr)row.push(as[0]||'',as[1]||'');
        cal.push(row);
      }catch(e){aborted='Error en el partido '+(i+1)+': '+e;break}
      if(i<ids.length-1)await new Promise(function(r){setTimeout(r,3500)});
      continue;
    }
    try{
      var r=await fetch('/competiciones/partidos/partido.php?cod_partido='+ids[i],{cache:'no-cache'});
      if(r.status!==200){aborted='La FFCV respondió '+r.status+' en el acta '+(i+1)+'. Espera 30 minutos y vuelve a pulsar.';break}
      var m=PARSE(await r.text());
      if(!m){ /* jornadas ya pasadas: la página no trae el JSON, se lee desde un marco oculto */
        var fr=document.createElement('iframe');fr.style.display='none';fr.src='/competiciones/partidos/partido.php?cod_partido='+ids[i];document.body.appendChild(fr);
        for(var q=0;q<24&&!m;q++){await new Promise(function(r){setTimeout(r,500)});try{var mj=fr.contentWindow.MATCH_JSON;if(mj&&String(mj.codacta)!=='0'&&mj.jornada)m=JSON.parse(JSON.stringify(mj))}catch(e){}}
        fr.remove();
      }
      if(!m||String(m.codacta)==='0'||!m.jornada||!(m.jugadores_equipo_local||[]).length||!(m.jugadores_equipo_visitante||[]).length){skipped.push(ids[i]);}
      else{
        out.push(CONV(m));
        [m.jugadores_equipo_local,m.jugadores_equipo_visitante].forEach(function(a){(a||[]).forEach(function(p){if(p.codjugador&&p.nombre_jugador)nombres[p.codjugador]=p.nombre_jugador})});
        (m.arbitros_partido||[]).forEach(function(a){if(a.cod_arbitro&&a.nombre_arbitro)arbitros[a.cod_arbitro]=String(a.nombre_arbitro).replace(/\s+,/g,',').replace(/\s+/g,' ').trim()});
      }
    }catch(e){aborted='Error leyendo el acta '+(i+1)+': '+e;break}
    if(i<ids.length-1)await new Promise(function(r){setTimeout(r,6500)});
  }
  var sanc=[];
  try{
    var qs=new URLSearchParams(location.search),Q='cod_temporada='+(qs.get('cod_temporada')||'22')+'&cod_competicion='+qs.get('cod_competicion')+'&cod_grupo='+qs.get('cod_grupo');
    if(qs.get('cod_competicion')&&qs.get('cod_grupo')){
      say('Leyendo sanciones del Comité…');
      var fj=await (await fetch('/competiciones/api/filtros/sanciones_fechas_fetch.php?'+Q)).json();
      for(var fi=0;fi<(fj.fechas||[]).length;fi++){
        var sj=await (await fetch('/competiciones/api/sancionesv2/sanciones_comite.php?'+Q+'&fecha_comite='+fj.fechas[fi])).json();
        (sj.data||[]).forEach(function(cm){(cm.grupos||[]).forEach(function(g){[[g.jugadores_sancionados,''],[g.no_jugadores_sancionados,'T']].forEach(function(z){(z[0]||[]).forEach(function(p){sanc.push([fj.fechas[fi],Number(g.jornada),String(p.cod_licencia),String(p.articulo||'').trim(),String(p.partidos_sancion||''),String(p.nombre||''),String(p.equipo||'').trim(),z[1]])})})})});
        await new Promise(function(r){setTimeout(r,400)});
      }
    }
  }catch(e){aborted=(aborted?aborted+' ':'')+'Sanciones no leídas: '+e}
  var ligaRows=[];
  try{
    var toT=function(s){var m=/(\d\d)-(\d\d)-(\d{4})/.exec(s||'');return m?Date.UTC(+m[3],+m[2]-1,+m[1]):0};
    var qs2=new URLSearchParams(location.search),ref=0;
    var jj3=await (await fetch('/competiciones/api/filtros/jornadas_fetch.php?cod_grupo='+qs2.get('cod_grupo'))).json();
    (jj3.jornadas||[]).forEach(function(x){if(Number(x.codjornada)===JOR)ref=toT(x.fecha_jornada)});
    if(ref){
      var LIGAS=[['905431821','905431822','Grup Nord','Lliga Comunitat','Lliga Comunitat Grup Nord'],['905431821','905431823','Grup Sud','Lliga Comunitat','Lliga Comunitat Grup Sud']];
      for(var li=0;li<LIGAS.length&&!aborted;li++){
        var LG=LIGAS[li];say('Lliga Comunitat: '+LG[4]+'…');
        var jl=await (await fetch('/competiciones/api/filtros/jornadas_fetch.php?cod_grupo='+LG[1])).json(),jsel=null,best=1e12;
        (jl.jornadas||[]).forEach(function(x){var tt=toT(x.fecha_jornada);if(tt&&Math.abs(tt-ref)<best&&Math.abs(tt-ref)<=3*864e5){best=Math.abs(tt-ref);jsel=x.codjornada}});
        if(!jsel)continue;
        var lst=await (await fetch('/competiciones/api/partidos/resultados_por_grupo_jornada_data.php?cod_temporada=22&cod_competicion='+LG[0]+'&cod_grupo='+LG[1]+'&cod_jornada='+jsel+'&grupo_nombre='+encodeURIComponent(LG[2])+'&competicion_nombre='+encodeURIComponent(LG[3]))).json();
        var pl=(lst.partidos||[]).filter(function(x){return x.codacta&&x.codacta!=='0'&&/\d\s*-\s*\d/.test(x.resultado||'')});
        for(var pi=0;pi<pl.length;pi++){
          await new Promise(function(r){setTimeout(r,2000)});
          var fr2=await fetch('/competiciones/api/partidos/ficha_partido_ajax.php?cod_partido='+pl[pi].codacta,{cache:'no-cache'});
          if(fr2.status!==200){aborted='La FFCV respondió '+fr2.status+' en la Lliga Comunitat. Espera y vuelve a pulsar.';break}
          var f=await fr2.json(),pr=(f.arbitros_partido||[]).filter(function(a){return /Principal/i.test(a.tipo_arbitro)})[0];
          if(!pr||!pr.nombre_arbitro||String(f.acta_cerrada)!=='1')continue;
          var yy=[],rr=[];
          [0,1].forEach(function(sd){var g={};((sd?f.tarjetas_equipo_visitante:f.tarjetas_equipo_local)||[]).forEach(function(c){(g[c.codjugador]=g[c.codjugador]||[]).push(c)});
            Object.keys(g).forEach(function(k){var ys=g[k].filter(function(c){return c.codigo_tipo_amonestacion==='100'}),rs=g[k].filter(function(c){return c.codigo_tipo_amonestacion==='101'}),dbl=ys.length>=2||g[k].some(function(c){return c.segunda_amarilla==='1'});
              var mn=function(c){return Math.min(90,Number(c.minuto)||0)};
              if(dbl){rr.push([rs.length?mn(rs[0]):mn(ys[ys.length-1]),sd])}
              else{ys.forEach(function(c){yy.push([mn(c),sd])});rs.forEach(function(c){rr.push([mn(c),sd])})}})});
          var dp=String(f.fecha||'').split('-');
          ligaRows.push({acta:String(pl[pi].codacta),date:dp.length===3?dp[2]+'-'+dp[1]+'-'+dp[0]:'',jor:Number(f.jornada),comp:LG[4],local:String(f.equipo_local||'').replace(/\s+/g,' ').trim(),visit:String(f.equipo_visitante||'').replace(/\s+/g,' ').trim(),gl:Number(f.goles_local),gv:Number(f.goles_visitante),ref:String(pr.nombre_arbitro).replace(/\s+,/g,',').replace(/\s+/g,' ').trim(),y:yy.sort(function(a,b){return a[0]-b[0]}),r:rr,flags:[]});
        }
      }
    }
  }catch(e){aborted=(aborted?aborted+' ':'')+'Lliga Comunitat no leída: '+e}
  var pack={ffcvActas:1,jor:JOR,cal:cal,actas:out,sanc:sanc,nombres:nombres,arbitros:arbitros,skipped:skipped,aborted:aborted,at:new Date().toISOString()};
  window.__ffcvPack=pack;var txt=JSON.stringify(pack),sent=false;
  if(win&&ready){try{win.postMessage(pack,AO);sent=true}catch(e){}}
  if(win&&ready&&ligaRows.length){try{win.postMessage({rfefDH:1,pre:'F',src:'FFCV Lliga Comunitat',jor:JOR,rows:ligaRows,aborted:null},AO)}catch(e){}}
  if(!sent){try{await navigator.clipboard.writeText(txt);}catch(e){}}
  say((aborted?aborted+' ':'')+out.length+' actas leídas'+(cal.length?', '+cal.length+' partidos por jugar':'')+(skipped.length?', '+skipped.length+' sin jugar':'')+'. '+(sent?'Enviadas a la página de administración.':'No se pudo enviar: se han copiado al portapapeles; pégalas en la página de administración.'));
  setTimeout(function(){box.remove()},25000);
}))("https://ptrenado.github.io/informes-rival-dh/admin.html");